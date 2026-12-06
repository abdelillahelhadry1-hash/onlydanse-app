"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

import CityContext from "@/app/components/CityContext";
import Header from "@/app/components/Header";
import SearchBar from "@/app/components/SearchBar";
import CategoryNav from "@/app/components/CategoryNav";
import Footer from "@/app/components/Footer";
import SupportTeaser from "@/app/components/SupportTeaser";
import BlogNudge from "@/app/components/BlogNudge";
import PwaInstall from "@/app/components/PwaInstall";
import LangProvider from "@/app/components/LangProvider";
import type { Lang } from "@/lib/i18n";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL as string,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string
);

export default function LayoutClient({
  children,
  initialLang,
}: {
  children: React.ReactNode;
  initialLang: Lang;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isHome = pathname === "/";
  const isAuth = pathname.startsWith("/auth") || pathname.startsWith("/onboarding");

  useEffect(() => {
    async function checkProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      if (pathname.startsWith("/onboarding")) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (!profile) {
        await supabase.from("profiles").insert({
          user_id: user.id,
          language: "en", // English default; changed at onboarding or in settings
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          currency: "EUR",
        });
        router.push("/onboarding/step1-city");
      }
    }
    checkProfile();
  }, [pathname, router]);

  return (
    <LangProvider initialLang={initialLang}>
      <Suspense fallback={null}><CityContext /></Suspense>
      <Header />

      {!isHome && !isAuth && <SearchBar />}
      {!isAuth && (
        <Suspense fallback={null}>
          <CategoryNav />
        </Suspense>
      )}

      <main className="min-h-[60vh]">{children}</main>

      <Footer />
      <PwaInstall />
      <Suspense fallback={null}><BlogNudge /></Suspense>
      <SupportTeaser />
    </LangProvider>
  );
}
