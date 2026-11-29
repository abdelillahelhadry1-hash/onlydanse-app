import LegalPage, { LegalSection } from "@/app/components/LegalPage";

export const metadata = {
  title: "Privacy Policy · OnlyDanse",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy Policy"
      updated="28 November 2026"
      draft
    >
      <LegalSection title="1. Who we are">
        <p>
          OnlyDanse operates an event-discovery website for dance classes, socials, workshops and
          festivals, from Portugal (European Union). For any privacy question or request, reach us
          through the Contact page.
        </p>
      </LegalSection>

      <LegalSection title="2. What we collect">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <span className="text-zinc-300">Account data:</span> email address and, if you provide
            it, your name, city, preferred language/currency and dance roles (dancer, instructor,
            organizer, studio).
          </li>
          <li>
            <span className="text-zinc-300">Approximate location:</span> when you visit, we read an
            approximate city-level location from your IP address to suggest events near you. We do
            not collect or store precise GPS location.
          </li>
          <li>
            <span className="text-zinc-300">Technical data:</span> standard server and hosting logs
            (IP address, browser type, pages visited) needed to run and secure the site.
          </li>
          <li>
            <span className="text-zinc-300">Content you submit:</span> for example event or listing
            information you send us as an instructor, studio or organizer.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. How we use it">
        <ul className="list-disc space-y-1 pl-5">
          <li>to provide the site: show events, remember your city and preferences;</li>
          <li>to create and secure your account and sign you in;</li>
          <li>to send essential service emails (such as account confirmation);</li>
          <li>
            to send occasional updates about new events, classes and features, only if you
            opted in (for example by ticking the updates checkbox at signup);
          </li>
          <li>to understand in aggregate how the site is used and to improve it;</li>
          <li>to comply with legal obligations.</li>
        </ul>
        <p>We do not sell your personal data and we do not use it for third-party advertising.</p>
        <p>
          Marketing updates are sent only with your consent. We record when and where you gave
          it, and every update email includes an unsubscribe link. You can also unsubscribe at
          any time at <a href="/unsubscribe" className="text-fuchsia-400 hover:text-fuchsia-300">onlydanse.com/unsubscribe</a>;
          unsubscribed addresses are kept on a suppression list so we do not email them again.
        </p>
      </LegalSection>

      <LegalSection title="4. Legal bases (GDPR)">
        <p>
          We process account and preference data to perform our contract with you (providing the
          service); approximate location and technical logs under our legitimate interest in
          showing relevant content and keeping the site secure; and anything beyond that only with
          your consent, which you can withdraw at any time.
        </p>
      </LegalSection>

      <LegalSection title="5. Who processes data for us">
        <p>
          We use a small number of service providers to run the site: Supabase (database and
          authentication), Vercel (hosting), Resend (transactional email) and, where enabled,
          Google Maps/Places (location search). Event listings link to third-party ticketing and
          organizer pages (such as Eventbrite); their own privacy policies apply once you leave
          OnlyDanse.
        </p>
        <p>
          Some providers process data outside the EU/EEA. Where they do, transfers rely on
          appropriate safeguards such as standard contractual clauses.
        </p>
      </LegalSection>

      <LegalSection title="6. Retention">
        <p>
          We keep account data while your account exists. You can ask us to delete your account at
          any time via the Contact page, and we will delete or anonymize your personal data, except
          where the law requires us to keep it. Technical logs are kept for a limited period for
          security purposes.
        </p>
      </LegalSection>

      <LegalSection title="7. Your rights">
        <p>
          Under the GDPR you have the right to access, correct, delete, restrict or object to the
          processing of your personal data, and the right to data portability. Contact us to
          exercise any of them. You also have the right to lodge a complaint with the Portuguese
          supervisory authority, the CNPD (Comissão Nacional de Proteção de Dados), or with your
          local EU data protection authority.
        </p>
      </LegalSection>

      <LegalSection title="8. Cookies">
        <p>
          Our use of cookies and similar storage is described in the Cookie Policy.
        </p>
      </LegalSection>

      <LegalSection title="9. Changes">
        <p>
          We may update this policy as the service evolves. The current version is always published
          on this page with its date; material changes will be flagged on the site.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
