"use client";

import { useState } from "react";

const TOPICS = ["General", "List an event", "I'm an instructor", "I'm a studio", "I'm an organizer", "Fix a listing", "Something else"];

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorText, setErrorText] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setErrorText("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, topic, message }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorText(data?.error ?? "Something went wrong. Please try again.");
        setStatus("error");
        return;
      }
      setStatus("sent");
    } catch {
      setErrorText("Network error. Please try again.");
      setStatus("error");
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-fuchsia-400/60";

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-20 pt-12">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-400">Contact</p>
      <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">Talk to us</h1>
      <p className="mt-3 text-sm leading-relaxed text-zinc-400">
        Want your event, class or studio listed? Spotted a listing that needs fixing? Questions
        about the platform? Send us a message. We read every one and reply to the email address
        you leave.
      </p>
      <p className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4 text-xs leading-relaxed text-zinc-500">
        A direct email address is coming soon. For now, this form is the way to reach us.
      </p>

      {status === "sent" ? (
        <div className="mt-10 rounded-2xl border border-white/10 bg-[#14141F] p-10 text-center">
          <h2 className="text-xl font-bold text-white">Message sent</h2>
          <p className="mt-2 text-sm text-zinc-400">
            Thanks for reaching out. We will reply to <span className="text-zinc-200">{email}</span>{" "}
            as soon as we can.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Your name"
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <input
              type="email"
              required
              placeholder="Your email"
              className={inputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <select
            className={`${inputClass} appearance-none`}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          >
            {TOPICS.map((t) => (
              <option key={t} value={t} className="bg-[#14141F]">
                {t}
              </option>
            ))}
          </select>

          <textarea
            required
            rows={6}
            placeholder="Your message"
            className={`${inputClass} resize-y`}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />

          {/* honeypot: hidden from humans, catches bots */}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
            aria-hidden="true"
          />

          {status === "error" && <p className="text-sm text-rose-400">{errorText}</p>}

          <button
            type="submit"
            disabled={status === "sending"}
            className="rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {status === "sending" ? "Sending…" : "Send message"}
          </button>
        </form>
      )}
    </div>
  );
}
