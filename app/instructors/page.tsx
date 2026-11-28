export const dynamic = "force-dynamic";

import { supabaseRead } from "@/lib/supabaseRead";

export default async function InstructorsPage() {
  const { data: instructors } = await supabaseRead()
    .from("instructors")
    .select("user_id, bio, experience, profiles:user_id(name, avatar_url)")
    .limit(48);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Instructors</h1>
      <p className="mt-2 text-sm text-zinc-500">Meet the teachers behind the classes.</p>

      {!instructors || instructors.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-white/10 bg-[#14141F] p-10 text-center">
          <p className="text-lg font-semibold text-white">No instructors listed yet</p>
          <p className="mt-2 text-sm text-zinc-500">
            Teach dance?{" "}
            <a href="/auth" className="text-fuchsia-400 hover:text-fuchsia-300">Create your profile</a>.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {instructors.map((i: any) => (
            <div key={i.user_id} className="rounded-2xl border border-white/10 bg-[#14141F] p-5">
              <div className="h-11 w-11 rounded-full bg-gradient-to-br from-rose-500 to-amber-400 flex items-center justify-center font-bold text-white text-lg">
                {i.profiles?.name?.[0]?.toUpperCase() ?? "D"}
              </div>
              <h3 className="mt-3 font-semibold text-white">{i.profiles?.name ?? "Instructor"}</h3>
              {i.experience && <p className="mt-1 text-xs text-fuchsia-400">{i.experience}</p>}
              {i.bio && <p className="mt-2 text-sm text-zinc-400 line-clamp-3">{i.bio}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
