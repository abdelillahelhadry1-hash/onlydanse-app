import { NOINDEX } from "@/lib/seo";
export const metadata = NOINDEX;

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="max-w-xl mx-auto px-4 py-10">
      {children}
    </div>
  );
}
