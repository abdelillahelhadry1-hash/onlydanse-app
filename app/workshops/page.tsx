export const dynamic = "force-dynamic";

import TypeEventsPage from "../components/TypeEventsPage";

export default async function WorkshopsPage({
  searchParams,
}: {
  searchParams: { query?: string; style_id?: string; city?: string; date?: string; from?: string; to?: string };
}) {
  return (
    <TypeEventsPage
      typeSlug="workshop"
      title="Workshops"
      subtitle="Intensives, bootcamps and masterclasses."
      emptyTitle="No workshops listed"
      emptyCta={
        <>
          We add new workshops as we find them. Run one?{" "}
          <a href="/auth" className="text-fuchsia-400 hover:text-fuchsia-300">
            List your workshop
          </a>
          .
        </>
      }
      searchParams={searchParams}
    />
  );
}
