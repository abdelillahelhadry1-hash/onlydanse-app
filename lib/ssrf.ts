// SSRF-hardened fetch for every server-side outbound request (crawler and
// organizer import). Blocks requests whose target resolves to a private,
// loopback, link-local (incl. cloud metadata 169.254.0.0/16), CGNAT,
// multicast or reserved address — checked on the initial connection and on
// every redirect hop. http/https only, standard ports only, short timeout,
// response size cap, redirect limit.

import { lookup } from "dns/promises";
import { isIP } from "net";

const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 10_000;
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB: event pages and feeds, not files

export class SsrfBlock extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "SsrfBlock";
  }
}

function isPublicIpv4(ip: string): boolean {
  const parts = ip.split(".").map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return false;
  }
  const [a, b] = parts;
  if (a === 0) return false; // "this host" / 0.0.0.0/8
  if (a === 10) return false; // RFC1918
  if (a === 127) return false; // loopback
  if (a === 169 && b === 254) return false; // link-local + cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return false; // RFC1918
  if (a === 192 && b === 168) return false; // RFC1918
  if (a === 100 && b >= 64 && b <= 127) return false; // CGNAT
  if (a === 192 && b === 0) return false; // IETF protocol assignments
  if (a === 192 && b === 0 && parts[2] === 2) return false; // TEST-NET-1
  if (a === 198 && (b === 18 || b === 19)) return false; // benchmarking
  if (a === 198 && b === 51) return false; // TEST-NET-2
  if (a === 203 && b === 0) return false; // TEST-NET-3
  if (a >= 224) return false; // multicast, reserved, broadcast
  return true;
}

// Expand an IPv6 address into its eight 16-bit groups. Handles "::"
// compression and embedded dotted IPv4 in either hex or decimal form
// (Node's URL parser rewrites [::ffff:127.0.0.1] to [::ffff:7f00:1], so
// string matching on the dotted form is not enough).
function parseIpv6Groups(ip: string): number[] | null {
  let s = ip.toLowerCase();
  const v4Tail = s.match(/(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  let tailGroups: number[] = [];
  if (v4Tail) {
    const octets = v4Tail.slice(1).map(Number);
    if (octets.some((o) => o > 255)) return null;
    tailGroups = [(octets[0] << 8) | octets[1], (octets[2] << 8) | octets[3]];
    s = s.slice(0, s.length - v4Tail[0].length).replace(/:$/, "");
    if (s.endsWith(":")) s = s.slice(0, -1); // keep the "::" structure clean
  }
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const parseSide = (side: string) =>
    side === "" ? [] : side.split(":").map((h) => parseInt(h, 16));
  const left = parseSide(halves[0]);
  const right = halves.length === 2 ? parseSide(halves[1]) : [];
  if ([...left, ...right].some((g) => Number.isNaN(g) || g < 0 || g > 0xffff)) return null;
  const groups =
    halves.length === 2
      ? [...left, ...Array(8 - left.length - right.length - tailGroups.length).fill(0), ...right]
      : left;
  const full = [...groups, ...tailGroups];
  return full.length === 8 ? full : null;
}

function isPublicIpv6(ip: string): boolean {
  const g = parseIpv6Groups(ip);
  if (!g) return false;
  const allZero = g.every((x) => x === 0);
  if (allZero) return false; // :: (unspecified)
  // IPv4-mapped ::ffff:a.b.c.d and deprecated IPv4-compatible ::a.b.c.d
  if (g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0 &&
      (g[5] === 0xffff || g[5] === 0)) {
    const v4 = `${(g[6] >> 8) & 0xff}.${g[6] & 0xff}.${(g[7] >> 8) & 0xff}.${g[7] & 0xff}`;
    return isPublicIpv4(v4);
  }
  if (g[0] >= 0xfe80 && g[0] <= 0xfebf) return false; // fe80::/10 link-local
  if ((g[0] & 0xfe00) === 0xfc00) return false; // fc00::/7 unique local
  if ((g[0] & 0xff00) === 0xff00) return false; // ff00::/8 multicast
  if (g[0] === 0x2001 && g[1] === 0x0db8) return false; // documentation range
  return true;
}

export function assertPublicIp(ip: string): void {
  const family = isIP(ip);
  if (family === 4 && !isPublicIpv4(ip)) throw new SsrfBlock(`blocked ip ${ip}`);
  if (family === 6 && !isPublicIpv6(ip)) throw new SsrfBlock(`blocked ip ${ip}`);
  if (family === 0) throw new SsrfBlock(`not an ip: ${ip}`);
}

// Resolve a hostname and require every returned address to be public. A
// hostname literal (an IP as the host) skips DNS but is validated the same.
export async function assertPublicHost(hostname: string): Promise<void> {
  const clean = hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!clean) throw new SsrfBlock("empty host");
  if (isIP(clean)) {
    assertPublicIp(clean);
    return;
  }
  // Odd literal forms browsers/fetch accept ("2130706433", "0x7f000001",
  // "127.1") bypass string checks — reject anything that isn't a normal name.
  if (!/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(clean) || clean.includes("..")) {
    throw new SsrfBlock(`suspicious host: ${clean}`);
  }
  let addrs;
  try {
    addrs = await lookup(clean, { all: true, verbatim: true });
  } catch {
    throw new SsrfBlock(`dns lookup failed: ${clean}`);
  }
  if (!addrs.length) throw new SsrfBlock(`no addresses: ${clean}`);
  for (const a of addrs) assertPublicIp(a.address);
}

function assertHttpUrl(url: URL): void {
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new SsrfBlock(`blocked scheme ${url.protocol}`);
  }
  const port = url.port ? Number(url.port) : url.protocol === "https:" ? 443 : 80;
  if (port !== 80 && port !== 443) throw new SsrfBlock(`blocked port ${port}`);
  if (url.username || url.password) throw new SsrfBlock("credentials in url");
}

async function readBodyCapped(res: Response): Promise<string> {
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES) throw new SsrfBlock(`response too large (${len} bytes)`);
  if (!res.body) return res.text();
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel().catch(() => {});
      throw new SsrfBlock("response too large (stream)");
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(
    chunks.length === 1 ? chunks[0] : Buffer.concat(chunks.map((c) => Buffer.from(c)))
  );
}

// Fetch a text resource (HTML page, iCal feed, robots.txt) with SSRF
// defenses. Redirects are followed manually so each hop is re-validated.
// Returns the body text, or null on ordinary HTTP/network failure. Throws
// SsrfBlock when the target itself is disallowed.
export async function safeFetchText(
  input: string,
  headers: Record<string, string> = {}
): Promise<string | null> {
  let current = new URL(input);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    assertHttpUrl(current);
    await assertPublicHost(current.hostname);

    let res: Response;
    try {
      res = await fetch(current.toString(), {
        headers,
        signal: AbortSignal.timeout(TIMEOUT_MS),
        redirect: "manual",
      });
    } catch (e) {
      if (e instanceof SsrfBlock) throw e;
      return null; // timeout, connection refused, TLS error: ordinary failure
    }

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) return null;
      await res.arrayBuffer().catch(() => {}); // drain
      current = new URL(location, current);
      continue;
    }
    if (!res.ok) return null;
    return await readBodyCapped(res);
  }
  return null; // too many redirects
}
