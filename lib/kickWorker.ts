import { waitUntil } from "@vercel/functions";
import { SITE_URL } from "./site";

// Ask the demand worker to run now instead of waiting for the hourly
// schedule. waitUntil keeps this invocation alive until the POST is
// delivered; a bare fire-and-forget fetch dies when the lambda freezes
// after the response. The worker itself runs in its own invocation with
// its own budget, and it keeps going even if this caller later times out.
// Safe under concurrency: the queue claim uses FOR UPDATE SKIP LOCKED and
// per-city leases, and enqueue_city_demand only re-queues a city after its
// cooldown, so searches cannot stampede the worker.
export function kickWorker(origin?: string) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return;
  const base = origin ?? SITE_URL;
  waitUntil(
    fetch(`${base}/api/worker`, {
      method: "POST",
      headers: { authorization: `Bearer ${secret}` },
    }).catch(() => {
      // best effort: the hourly schedule is the fallback
    })
  );
}
