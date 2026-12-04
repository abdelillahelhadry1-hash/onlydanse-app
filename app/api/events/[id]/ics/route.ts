export const dynamic = "force-dynamic";
import { getEventById } from "@/lib/events";
import { icsFile } from "@/lib/calendar";
import { SITE_URL } from "@/lib/site";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const ev: any = await getEventById(params.id);
  if (!ev) return new Response("Not found", { status: 404 });
  const where = ev.is_online ? ["Online", ev.external_url].filter(Boolean).join(": ") : [ev.venues?.name, ev.venues?.address, ev.cities?.formatted_name].filter(Boolean).join(", ");
  return new Response(icsFile(ev, `${SITE_URL}/events/${ev.id}`, where), {
    headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": `attachment; filename="onlydanse-event.ics"` },
  });
}
