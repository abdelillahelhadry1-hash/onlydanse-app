export const dynamic = "force-dynamic";

import TypeEventsPage from "../components/TypeEventsPage";

export default async function FestivalsPage({
  searchParams,
}: {
  searchParams: { query?: string; style_id?: string; city?: string; date?: string; from?: string; to?: string };
}) {
  return (
    <TypeEventsPage
      typeSlug="festival"
      title="Festivals"
      subtitle="Dance festivals and congresses around the world."
      emptyTitle="No festivals listed"
      emptyCta={<>We add new festivals as we find them.</>}
      searchParams={searchParams}
    />
  );
}
