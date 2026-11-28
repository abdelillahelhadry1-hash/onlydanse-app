import LegalPage, { LegalSection } from "@/app/components/LegalPage";

export const metadata = {
  title: "Cookie Policy · OnlyDanse",
};

export default function CookiesPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Cookie Policy"
      updated="28 November 2026"
      draft
    >
      <LegalSection title="1. What we use">
        <p>
          OnlyDanse uses a small number of cookies and browser storage entries, all of them needed
          for the site to work:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <span className="text-zinc-300">Authentication cookies</span> (set by our sign-in
            system, Supabase): keep you logged in between pages and visits. Without them you cannot
            use an account.
          </li>
          <li>
            <span className="text-zinc-300">Preference storage</span> (your browser&apos;s local
            storage): remembers choices such as your active role on the dashboard.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="2. What we do not use">
        <p>
          We do not use advertising cookies, cross-site tracking cookies or third-party analytics
          cookies. We do not build advertising profiles and we do not share cookie data with
          advertisers.
        </p>
      </LegalSection>

      <LegalSection title="3. Third-party pages">
        <p>
          Event listings link out to organizer and ticketing sites (for example Eventbrite). Those
          sites have their own cookies and policies once you leave OnlyDanse. If we embed maps
          (Google Maps) on some pages, Google may set cookies when you interact with those
          embeds; Google&apos;s own policy applies to them.
        </p>
      </LegalSection>

      <LegalSection title="4. Your choices">
        <p>
          Because the cookies we use are strictly necessary for the service, they do not require
          consent under EU rules. You can still block or delete cookies in your browser settings at
          any time; signing in and staying signed in will not work without the authentication
          cookies. Clearing local storage resets your on-site preferences.
        </p>
      </LegalSection>

      <LegalSection title="5. Changes">
        <p>
          If we ever introduce non-essential cookies (for example analytics), we will update this
          policy and ask for your consent before setting them.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
