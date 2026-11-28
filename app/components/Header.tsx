"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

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
            <Link href="/events" className="hover:text-white transition-colors">Events</Link>
            <Link href="/classes" className="hover:text-white transition-colors">Classes</Link>
            <Link href="/festivals" className="hover:text-white transition-colors">Festivals</Link>
            <Link href="/studios" className="hover:text-white transition-colors">Studios</Link>
            {loggedIn && (
              <Link href="/dashboard" className="hover:text-white transition-colors">Dashboard</Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => document.dispatchEvent(new Event("openSearchModal"))}
            aria-label="Search"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-zinc-300 hover:bg-white/10 transition"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <span className="hidden sm:inline">Search</span>
          </button>

          {loggedIn && primaryRole && (
            <div className="relative">
              <button
                onClick={() => setOpen(!open)}
                className="rounded-full border border-white/15 bg-white/5 px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-white/10"
              >
                As {primaryRole} ▾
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
                      {r.role.charAt(0).toUpperCase() + r.role.slice(1)}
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
              Log out
            </button>
          ) : (
            <>
              <Link href="/auth" className="hidden sm:inline text-sm font-medium text-zinc-300 hover:text-white transition-colors">
                Log in
              </Link>
              <Link
                href="/auth"
                className="rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-4 py-2 text-sm font-semibold text-white hover:opacity-90 transition"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
