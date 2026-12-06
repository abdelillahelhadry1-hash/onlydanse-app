"use client";

import { useEffect, useState } from "react";
import { useLang } from "../components/LangProvider";

// Canonical English values are sent to the API (they land in the email subject);
// only the display label is translated.
const TOPICS: [string, string][] = [
  ["General", "ct_topic_general"],
  ["List an event", "ct_topic_event"],
  ["I'm an instructor", "ct_topic_instructor"],
  ["I'm a studio", "ct_topic_studio"],
  ["I'm an organizer", "ct_topic_organizer"],
  ["Fix a listing", "ct_topic_fix"],
  ["Delete my account", "ct_topic_delete"],
  ["School listing", "ct_topic_school"],
  ["Something else", "ct_topic_other"],
];

export default function ContactPage() {
  const { t } = useLang();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState(TOPICS[0][0]);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorText, setErrorText] = useState("");

  // Prefill from links such as /contact?topic=Delete%20my%20account
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const want = p.get("topic");
    if (want && TOPICS.some(([v]) => v === want)) setTopic(want);
    const about = p.get("about");
    if (about) setMessage((m) => m || about.slice(0, 200) + "\n");
  }, []);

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
        setErrorText(data?.error ?? t("ct_err"));
        setStatus("error");
        return;
      }
      setStatus("sent");
    } catch {
      setErrorText(t("ct_err_net"));
      setStatus("error");
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-fuchsia-400/60";

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-20 pt-12">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-400">{t("ct_eyebrow")}</p>
      <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">{t("ct_title")}</h1>
      <p className="mt-3 text-sm leading-relaxed text-zinc-400">
        {t("ct_intro")}
      </p>
      <p className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4 text-xs leading-relaxed text-zinc-500">
        {t("ct_note")}
      </p>

      {status === "sent" ? (
        <div className="mt-10 rounded-2xl border border-white/10 bg-[#14141F] p-10 text-center">
          <h2 className="text-xl font-bold text-white">{t("ct_sent_t")}</h2>
          <p className="mt-2 text-sm text-zinc-400">
            {t("ct_sent_p", { email })}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder={t("ct_name")}
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <input
              type="email"
              required
              placeholder={t("ct_email")}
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
            {TOPICS.map(([value, key]) => (
              <option key={key} value={value} className="bg-[#14141F]">
                {t(key)}
              </option>
            ))}
          </select>

          <textarea
            required
            rows={6}
            placeholder={t("ct_message")}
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
            {status === "sending" ? t("ct_sending") : t("ct_send")}
          </button>
        </form>
      )}
    </div>
  );
}
