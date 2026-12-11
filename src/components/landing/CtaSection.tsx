import Link from "next/link";

export default function CtaSection({ demoMode }: { demoMode: boolean }) {
  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-16">
      <div className="rounded-2xl bg-slate-900 px-8 py-12 text-white">
        <h2 className="text-3xl font-semibold">{demoMode ? "Try a QR check-in" : "Ready to launch QR attendance on campus?"}</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
          {demoMode ? "Open the sample class as a teacher or student." : "Create a student account or sign in to your attendance dashboard."}
        </p>

        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            href={demoMode ? "/login" : "/register"}
            className="rounded-lg bg-sky-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-400"
          >
            {demoMode ? "Open demo" : "Create account"}
          </Link>
          {!demoMode && <Link
            href="/login"
            className="rounded-lg border border-slate-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Sign in
          </Link>}
        </div>
      </div>
    </section>
  );
}
