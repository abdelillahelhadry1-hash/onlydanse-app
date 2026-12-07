"use client";

import Link from "next/link";
import { useLang } from "./LangProvider";
import TabLink from "./TabLink";

export default function Footer() {
  const { t } = useLang();

  return (
    <footer className="w-full border-t border-white/10 mt-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        <div className="col-span-2 md:col-span-1">
          <p className="text-base font-extrabold tracking-tight text-white">
            Only<span className="bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 bg-clip-text text-transparent">Danse</span>
          </p>
          <p className="mt-3 text-zinc-500">{t("footer_tagline")}</p>
          <Link href="/support" className="mt-4 inline-flex items-center gap-1 rounded-full border border-rose-400/40 px-4 py-2 text-sm font-medium text-rose-200 hover:border-rose-300 hover:text-white transition-colors"><span aria-hidden>♥</span>{t("sp_title")}</Link>
        </div>

        <div>
          <h3 className="font-semibold text-zinc-200 mb-3">{t("footer_explore")}</h3>
          <ul className="space-y-2 text-zinc-500">
            <li><TabLink href="/events" className="hover:text-white transition-colors">{t("nav_events")}</TabLink></li>
            <li><TabLink href="/classes" className="hover:text-white transition-colors">{t("nav_classes")}</TabLink></li>
            <li><TabLink href="/workshops" className="hover:text-white transition-colors">{t("nav_workshops")}</TabLink></li>
            <li><Link href="/blog" className="hover:text-white transition-colors">{t("nav_blog")}</Link></li>
            <li><TabLink href="/festivals" className="hover:text-white transition-colors">{t("nav_festivals")}</TabLink></li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-zinc-200 mb-3">{t("footer_company")}</h3>
          <ul className="space-y-2 text-zinc-500">
            <li><Link href="/about" className="hover:text-white transition-colors">{t("footer_about")}</Link></li>
            <li><Link href="/contact" className="hover:text-white transition-colors">{t("footer_contact")}</Link></li>
            <li><Link href="/dashboard" className="hover:text-white transition-colors">{t("pub_cta_short")}</Link></li>
            <li><Link href="/subscribe" className="hover:text-white transition-colors">{t("sub_footer")}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-zinc-200 mb-3">{t("footer_legal")}</h3>
          <ul className="space-y-2 text-zinc-500">
            <li><Link href="/terms" className="hover:text-white transition-colors">{t("footer_terms")}</Link></li>
            <li><Link href="/privacy" className="hover:text-white transition-colors">{t("footer_privacy")}</Link></li>
            <li><Link href="/delete-account" className="hover:text-white transition-colors">{t("ct_topic_delete")}</Link></li>
            <li><Link href="/cookies" className="hover:text-white transition-colors">{t("footer_cookies")}</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 text-center text-xs text-zinc-600">
        © {new Date().getFullYear()} OnlyDanse. {t("footer_rights")}
      </div>
    </footer>
  );
}
