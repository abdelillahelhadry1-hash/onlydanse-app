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
  const [menu, setMenu] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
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

  useEffect(() => {
    if (!loggedIn) return;
    const supabase = supabaseBrowserClient();
    supabase
      .from("saved_events")
      .select("event_id", { count: "exact", head: true })
      .then(({ count }) => setSavedCount(count ?? 0));
    const onChange = () => supabase.from("saved_events").select("event_id", { count: "exact", head: true }).then(({ count }) => setSavedCount(count ?? 0));
    window.addEventListener("od-saved-changed", onChange);
    return () => window.removeEventListener("od-saved-changed", onChange);
  }, [loggedIn]);

  const ALL_ROLES = ["dancer", "instructor", "studio", "organizer"];
  const missingRoles = ALL_ROLES.filter((r) => !roles.some((x) => x.role === r));

  // Add a new profile (instructor, studio, organizer or dancer) to this
  // account, then make it the active role and open its dashboard.
  async function addRole(role: string) {
    const supabase = supabaseBrowserClient();
    const { data: u } = await supabase.auth.getUser();
    const uid = u.user?.id;
    if (!uid) return;
    const { data: prof } = await supabase.from("profiles").select("name").eq("user_id", uid).maybeSingle();
    const name = (prof as any)?.name || "My profile";
    const { error } = await supabase.from("user_roles").insert({ user_id: uid, role });
    if (error && !/duplicate/i.test(error.message)) return;
    if (role === "instructor") await supabase.from("instructors").insert({ user_id: uid });
    if (role === "studio") await supabase.from("studios").insert({ user_id: uid, studio_name: name });
    if (role === "organizer") {
      const slug = (name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "organizer") + "-" + uid.slice(0, 6);
      await supabase.from("organizers").insert({ user_id: uid, name, slug, organization_name: name });
    }
    await fetch("/api/switch-role", { method: "POST", body: JSON.stringify({ role }), credentials: "include" });
    window.location.href = "/dashboard";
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
        <div className="flex items-center gap-8 min-w-0 shrink-0">
          <Link href="/" className="text-base sm:text-lg font-extrabold tracking-tight text-white">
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
            {loggedIn && (
              <Link href="/dashboard#saved" className="hover:text-white transition-colors">♥ {t("nav_saved")}{savedCount > 0 ? ` (${savedCount})` : ""}</Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3">
          <Link href="/support" aria-label={t("sp_title")} className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 px-2.5 sm:px-3 py-1.5 text-sm font-medium text-rose-200 hover:border-rose-300 hover:text-white transition-colors"><span aria-hidden>♥</span><span className="hidden sm:inline">{t("sp_btn")}</span></Link>
          <LanguagePicker />

          {loggedIn && primaryRole && (
            <div className="relative hidden md:block">
              <button
                onClick={() => setOpen(!open)}
                className="rounded-full border border-white/15 bg-white/5 px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-white/10"
              >
                {t("hdr_as_role", { role: t("db_role_" + primaryRole) })}
              </button>

              {open && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-white/10 bg-[#14141F] shadow-xl shadow-black/50 z-50 overflow-hidden">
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
                  {missingRoles.length > 0 && <div className="border-t border-white/10" />}
                  {missingRoles.map((r) => (
                    <button
                      key={r}
                      onClick={() => addRole(r)}
                      className="block w-full text-left px-4 py-2.5 text-sm text-fuchsia-300 hover:bg-white/10"
                    >
                      + {t("hdr_add_role", { role: t("db_role_" + r) })}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {loggedIn ? (
            <button
              onClick={handleLogout}
              className="hidden md:block rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-zinc-300 hover:border-fuchsia-400/50 hover:text-white transition"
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
                className="whitespace-nowrap rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-2.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:opacity-90 transition"
              >
                {t("auth_signup")}
              </Link>
            </>
          )}
          <button
            type="button"
            aria-label={t("hdr_menu")}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
            className="md:hidden rounded-full border border-white/15 p-2 text-zinc-200"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {menu ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {menu && (
        <nav className="md:hidden border-t border-white/10 bg-[#0A0A12] px-4 py-3 text-sm text-zinc-300" onClick={() => setMenu(false)}>
          {loggedIn && (
            <>
              <Link href="/dashboard" className="block rounded-lg bg-white/5 px-3 py-3 font-semibold text-white">{t("nav_dashboard")}</Link>
              <Link href="/dashboard#saved" className="mt-1 block rounded-lg px-3 py-3 font-semibold text-fuchsia-300">♥ {t("nav_saved")}{savedCount > 0 ? ` (${savedCount})` : ""}</Link>
              <div className="my-2 border-t border-white/10" />
            </>
          )}
          <Link href="/events" className="block px-3 py-3">{t("nav_events")}</Link>
          <Link href="/classes" className="block px-3 py-3">{t("nav_classes")}</Link>
          <Link href="/festivals" className="block px-3 py-3">{t("nav_festivals")}</Link>
          <Link href="/studios" className="block px-3 py-3">{t("nav_studios")}</Link>
          <Link href="/blog" className="block px-3 py-3">{t("nav_blog")}</Link>
          <Link href="/support" className="block px-3 py-3 text-rose-200">♥ {t("sp_btn")}</Link>
          {loggedIn && primaryRole && (
            <>
              <div className="my-2 border-t border-white/10" />
              {roles.map((r: UserRole) => (
                <button key={r.role} onClick={(e) => { e.stopPropagation(); switchRole(r.role); }} className="block w-full px-3 py-3 text-left">
                  {r.role === primaryRole ? "✓ " : ""}
                  {t("db_role_" + r.role)}
                </button>
              ))}
              {missingRoles.map((r) => (
                <button key={r} onClick={(e) => { e.stopPropagation(); addRole(r); }} className="block w-full px-3 py-3 text-left text-fuchsia-300">
                  + {t("hdr_add_role", { role: t("db_role_" + r) })}
                </button>
              ))}
            </>
          )}
          {loggedIn ? (
            <button onClick={handleLogout} className="mt-2 block w-full rounded-lg border border-white/15 px-3 py-3 text-left">{t("auth_logout")}</button>
          ) : (
            <Link href="/auth" className="mt-2 block rounded-lg border border-white/15 px-3 py-3">{t("auth_login")}</Link>
          )}
        </nav>
      )}
    </header>
  );
}
