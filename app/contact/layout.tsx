import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Contact OnlyDanse", description: "Get in touch with the OnlyDanse team: questions, listing fixes and feedback.", path: "/contact" });

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
