export const dynamic = "force-dynamic";

import TypeEventsPage from "../components/TypeEventsPage";

export default async function ClassesPage({
  searchParams,
}: {
  searchParams: { query?: string; style_id?: string; city?: string; date?: string; from?: string; to?: string };
}) {
  return (
    <TypeEventsPage
      typeSlug="class"
      title="Dance classes"
      subtitle="Weekly classes and courses near you."
      emptyTitle="No classes listed"
      emptyCta={
        <>
          We add new classes as we find them. Teach?{" "}
          <a href="/auth" className="text-fuchsia-400 hover:text-fuchsia-300">
            List your class
          </a>
          .
        </>
      }
      searchParams={searchParams}
    />
  );
}
