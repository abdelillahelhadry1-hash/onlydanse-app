import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Weekly dance events email | OnlyDanse", description: "One free email a week with dance events in your city, matched to your styles. Confirm by email, unsubscribe anytime.", path: "/subscribe" });

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
