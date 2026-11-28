import LegalPage, { LegalSection } from "@/app/components/LegalPage";

export const metadata = {
  title: "Terms of Service · OnlyDanse",
};

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Terms of Service"
      updated="28 November 2026"
      draft
    >
      <LegalSection title="1. The service">
        <p>
          OnlyDanse (&quot;OnlyDanse&quot;, &quot;we&quot;, &quot;us&quot;) operates a website that
          helps people discover dance classes, socials, workshops, festivals and related events,
          and that lets instructors, studios and organizers present their activities. By using the
          site you agree to these terms. If you do not agree, please do not use the site.
        </p>
      </LegalSection>

      <LegalSection title="2. Events are run by third parties">
        <p>
          Listings on OnlyDanse describe events organized by independent third parties, collected
          from public listings or submitted by organizers. Unless explicitly stated, OnlyDanse is
          not the organizer, promoter or ticket seller of any listed event, and is not a party to
          any transaction between you and an organizer or ticketing provider.
        </p>
        <p>
          Dates, times, prices, venues and availability can change. Always confirm the details on
          the organizer&apos;s own page (linked from each listing) before travelling or paying.
          Bookings, payments, cancellations and refunds are governed by the organizer&apos;s or
          ticketing provider&apos;s own terms.
        </p>
      </LegalSection>

      <LegalSection title="3. Accounts">
        <p>
          Some features require an account. You are responsible for keeping your login credentials
          confidential and for activity under your account. You must provide accurate information
          and be at least 16 years old to create an account. We may suspend or remove accounts that
          breach these terms.
        </p>
      </LegalSection>

      <LegalSection title="4. Acceptable use">
        <p>You agree not to:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>post or submit false, misleading, unlawful or harmful content;</li>
          <li>scrape, copy or bulk-download the site or its data without our written permission;</li>
          <li>interfere with the site&apos;s operation or security, or attempt to access data that is not yours;</li>
          <li>use the site to spam, harass or mislead other users or organizers;</li>
          <li>misrepresent your identity or your affiliation with an event, instructor or studio.</li>
        </ul>
      </LegalSection>

      <LegalSection title="5. Content and intellectual property">
        <p>
          The OnlyDanse name, logo, design and software belong to us. Event names, descriptions and
          images belong to their respective organizers or rights holders and are shown for the
          purpose of promoting the listed events. If you are a rights holder and want a listing
          corrected or removed, contact us via the Contact page and we will act on it.
        </p>
      </LegalSection>

      <LegalSection title="6. Disclaimers">
        <p>
          The site is provided &quot;as is&quot; and &quot;as available&quot;. We do our best to keep
          listings accurate and current, but we do not warrant that information is complete,
          correct or up to date, or that the site will be uninterrupted or error-free. Nothing on
          the site constitutes professional advice of any kind.
        </p>
      </LegalSection>

      <LegalSection title="7. Liability">
        <p>
          To the maximum extent permitted by applicable law, OnlyDanse is not liable for indirect
          or consequential losses, or for the acts, omissions, events, services or refunds of any
          organizer, venue or ticketing provider. Nothing in these terms excludes liability that
          cannot be excluded under mandatory law, including under Portuguese and EU consumer
          protection rules.
        </p>
      </LegalSection>

      <LegalSection title="8. Governing law">
        <p>
          These terms are governed by the laws of Portugal. Mandatory consumer protections of your
          country of residence within the EU remain unaffected. Disputes are subject to the courts
          of Portugal, unless mandatory law provides otherwise.
        </p>
      </LegalSection>

      <LegalSection title="9. Changes">
        <p>
          We may update these terms as the service evolves. The current version is always published
          on this page with its date. Continued use of the site after a change means you accept the
          updated terms.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
