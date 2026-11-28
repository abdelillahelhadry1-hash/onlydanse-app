export default function CheckEmailPage() {
  return (
    <div className="mx-auto max-w-md px-6 py-20 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-400">
        OnlyDanse
      </p>
      <h1 className="mb-4 mt-2 text-3xl font-black text-white">Check your email</h1>

      <p className="mb-8 text-sm text-zinc-400">
        We&apos;ve sent you a confirmation link. Open your inbox and click the button to activate
        your account.
      </p>

      <div className="rounded-2xl border border-white/10 bg-[#14141F] p-5">
        <p className="text-sm text-zinc-400">
          Didn&apos;t receive anything? Check your spam folder or try signing up again.
        </p>
      </div>
    </div>
  );
}
