export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Contact form. Every message is stored in the contact_messages table so
// nothing is lost. Inserts use the anon key: the table has an insert-only
// public policy (nobody can read rows through the API), so this route needs
// no secrets to accept messages. When CONTACT_EMAIL (one env var, set in
// Vercel project settings) and RESEND_API_KEY are configured, each message
// is also emailed to that address via Resend.

export async function POST(req: Request) {

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const name = String(body?.name ?? "").trim().slice(0, 120);
  const email = String(body?.email ?? "").trim().slice(0, 200);
  const topic = String(body?.topic ?? "General").trim().slice(0, 80);
  const message = String(body?.message ?? "").trim().slice(0, 4000);
  const honey = String(body?.website ?? ""); // honeypot: real users never fill this

  if (honey) {
    return NextResponse.json({ success: true }); // pretend it worked for bots
  }
  if (!name || !email || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please fill in your name, a valid email and a message." },
      { status: 400 }
    );
  }

  // store first: no message is ever lost
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  );
  const { error: dbError } = await supabase
    .from("contact_messages")
    .insert({ name, email, topic, message });
  if (dbError) {
    return NextResponse.json(
      { error: "Could not send your message right now. Please try again later." },
      { status: 500 }
    );
  }

  // optional email delivery, activated by setting CONTACT_EMAIL
  const to = process.env.CONTACT_EMAIL;
  const apiKey = process.env.RESEND_API_KEY;
  if (!to || !apiKey) {
    return NextResponse.json({ success: true, delivered: "stored" });
  }

  const escape = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const sendWith = (from: string) =>
    fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to,
        reply_to: email,
        subject: `[OnlyDanse contact] ${topic} — ${name}`,
        html: `
          <div style="font-family: sans-serif; padding: 24px;">
            <p><strong>From:</strong> ${escape(name)} &lt;${escape(email)}&gt;</p>
            <p><strong>Topic:</strong> ${escape(topic)}</p>
            <p style="white-space: pre-wrap;">${escape(message)}</p>
          </div>
        `,
      }),
    });

  // Preferred sender is our own domain. Until it finishes verifying in Resend,
  // fall back to Resend's onboarding sender (delivers to the account owner).
  let res = await sendWith("OnlyDanse <no-reply@onlydanse.com>");
  if (!res.ok) {
    res = await sendWith("OnlyDanse <onboarding@resend.dev>");
  }

  if (!res.ok) {
    return NextResponse.json(
      { error: "Could not send your message right now. Please try again later." },
      { status: 502 }
    );
  }

  return NextResponse.json({ success: true });
}
