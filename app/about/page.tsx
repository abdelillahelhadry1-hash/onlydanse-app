import Link from "next/link";
import LegalPage, { LegalSection } from "@/app/components/LegalPage";

export const metadata = {
  title: "About · OnlyDanse",
};

export default function AboutPage() {
  return (
    <LegalPage eyebrow="About" title="Every dance floor, in one place.">
      <LegalSection title="What OnlyDanse is">
        <p>
          OnlyDanse is a discovery platform for partner-dance and social-dance events. We bring
          classes, socials, workshops, bootcamps and festivals into one searchable place, so you
          can find what is happening in your city without hopping between Facebook groups, stories
          and scattered ticketing pages.
        </p>
        <p>
          Salsa, bachata, kizomba, zouk, tango, swing, west coast swing and more: if people gather
          to dance it, we want it listed.
        </p>
      </LegalSection>

      <LegalSection title="How listings get here">
        <p>
          Events on OnlyDanse come from public event listings that our system collects and
          organizes automatically, and from organizers who list with us directly. Each event links
          back to its original source or ticketing page, where the organizer handles sign-ups and
          payments.
        </p>
        <p>
          OnlyDanse does not organize or sell the events listed: the organizer named on each
          listing is responsible for the event itself, including any changes or cancellations.
        </p>
      </LegalSection>

      <LegalSection title="Who it is for">
        <p>
          Dancers use OnlyDanse to find their next class or social and to keep track of what is on
          in their city. Instructors, studios and organizers use it to get their events in front of
          the dancers looking for them.
        </p>
        <p>
          We are a young platform, growing city by city. If your scene is not covered yet, it soon
          could be.
        </p>
      </LegalSection>

      <div className="mt-10 rounded-2xl border border-white/10 bg-[#14141F] p-8 text-center">
        <h2 className="text-xl font-bold text-white">Teach, organize, or run a studio?</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          Get your classes and events in front of dancers in your city.
        </p>
        <Link
          href="/contact"
          className="mt-5 inline-block rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
        >
          Get in touch
        </Link>
      </div>
    </LegalPage>
  );
}
