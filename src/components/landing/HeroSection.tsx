import Link from "next/link";
import { landingContent } from "@/content/landing";

const qrCells = Array.from({ length: 81 }, (_, index) =>
  index % 2 === 0 || index % 5 === 0 || index % 11 === 0
);

export default function HeroSection({ demoMode }: { demoMode: boolean }) {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_12%_16%,rgba(14,165,233,0.16),transparent_35%),radial-gradient(circle_at_84%_24%,rgba(251,191,36,0.18),transparent_36%),linear-gradient(180deg,#f8fafc_0%,#ffffff_70%)]" />

      <div className="mx-auto grid w-full max-w-6xl gap-12 px-6 pb-20 pt-16 md:grid-cols-2 md:items-center">
        <div>
          <p className="inline-flex rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-sky-700">
            {landingContent.hero.badge}
          </p>

          <h1 className="mt-5 text-4xl font-semibold leading-tight text-slate-950 md:text-5xl">
            {landingContent.hero.title}
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600">
            {landingContent.hero.description}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href={demoMode ? "/login" : landingContent.hero.primaryCta.href}
              className="rounded-lg bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-500"
            >
              {demoMode ? "Try the demo" : landingContent.hero.primaryCta.label}
            </Link>
            {!demoMode && <Link
              href={landingContent.hero.secondaryCta.href}
              className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
            >
              {landingContent.hero.secondaryCta.label}
            </Link>}
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            {landingContent.hero.statItems.map((stat) => (
              <div key={stat.label} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{stat.label}</p>
                <p className="mt-1 text-lg font-semibold text-slate-900">{stat.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-lg shadow-slate-300/30">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <p className="text-sm font-semibold text-slate-900">Sample session</p>
              <p className="mt-1 text-xs text-slate-500">Example class / Room 101</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Active
            </span>
          </div>

          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="grid grid-cols-9 gap-1">
              {qrCells.map((isDark, index) => (
                <span
                  key={index}
                  className={isDark ? "h-3 w-3 rounded-sm bg-slate-900" : "h-3 w-3 rounded-sm bg-slate-200"}
                />
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-slate-600">
            <span>Illustration of the teacher QR view</span>
          </div>
        </div>
      </div>
    </section>
  );
}
