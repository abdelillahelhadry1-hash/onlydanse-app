"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import TabLink from "./TabLink";
import LanguagePicker from "./LanguagePicker";
import { useLang } from "./LangProvider";

type UserRole = {
  role: string;
  is_primary: boolean;
};

export default function Header() {
  const router = useRouter();
  const [roles, setRoles] = useState<UserRole[]>([]);
  const [primaryRole, setPrimaryRole] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const { t } = useLang();

  useEffect(() => {
    const supabase = supabaseBrowserClient();
    let mounted = true;

    async function loadRoles() {
      try {
        const res = await fetch("/api/get-roles", { credentials: "include" });
        const data = await res.json();

        if (data.roles && data.roles.length > 0) {
          setRoles(data.roles);
          const primary = data.roles.find((r: UserRole) => r.is_primary) ?? data.roles[0];
          setPrimaryRole(primary.role);
        }
      } catch {
        // roles unavailable; the role switcher just stays hidden
      }
    }

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!mounted) return;
      setLoggedIn(!!user);
      if (user) loadRoles();
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setLoggedIn(!!session?.user);
      if (session?.user) {
        loadRoles();
      } else {
        setRoles([]);
        setPrimaryRole(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogout() {
    const supabase = supabaseBrowserClient();
    await supabase.auth.signOut();
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  async function switchRole(role: string) {
    await fetch("/api/switch-role", {
      method: "POST",
      body: JSON.stringify({ role }),
      credentials: "include",
    });
    window.location.reload();
  }

  return (
    <header className="w-full border-b border-white/10 bg-[#0A0A12]/90 backdrop-blur sticky top-0 z-40">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="text-lg font-extrabold tracking-tight text-white">
            Only<span className="bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 bg-clip-text text-transparent">Danse</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400">
            <TabLink href="/events" className="hover:text-white transition-colors">{t("nav_events")}</TabLink>
            <TabLink href="/classes" className="hover:text-white transition-colors">{t("nav_classes")}</TabLink>
            <TabLink href="/festivals" className="hover:text-white transition-colors">{t("nav_festivals")}</TabLink>
            <TabLink href="/studios" className="hover:text-white transition-colors">{t("nav_studios")}</TabLink>
            <Link href="/blog" className="hover:text-white transition-colors">{t("nav_blog")}</Link>
            {loggedIn && (
              <Link href="/dashboard" className="hover:text-white transition-colors">{t("nav_dashboard")}</Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <LanguagePicker />

          {loggedIn && primaryRole && (
            <div className="relative">
              <button
                onClick={() => setOpen(!open)}
                className="rounded-full border border-white/15 bg-white/5 px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-white/10"
              >
                {t("hdr_as_role", { role: t("db_role_" + primaryRole) })}
              </button>

              {open && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl border border-white/10 bg-[#14141F] shadow-xl shadow-black/50 z-50 overflow-hidden">
                  {roles.map((r: UserRole) => (
                    <button
                      key={r.role}
                      onClick={() => switchRole(r.role)}
                      className="block w-full text-left px-4 py-2.5 text-sm text-zinc-300 hover:bg-white/10"
                    >
                      {r.role === primaryRole ? "✓ " : ""}
                      {t("db_role_" + r.role)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {loggedIn ? (
            <button
              onClick={handleLogout}
              className="rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-zinc-300 hover:border-fuchsia-400/50 hover:text-white transition"
            >
              {t("auth_logout")}
            </button>
          ) : (
            <>
              <Link href="/auth" className="hidden sm:inline text-sm font-medium text-zinc-300 hover:text-white transition-colors">
                {t("auth_login")}
              </Link>
              <Link
                href="/auth"
                className="rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-4 py-2 text-sm font-semibold text-white hover:opacity-90 transition"
              >
                {t("auth_signup")}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
