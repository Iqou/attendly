import { landingContent } from "@/content/landing";

export default function SecuritySection() {
  return (
    <section id="security" className="mx-auto w-full max-w-6xl px-6 py-16">
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-500">Security</p>
        <h2 className="mt-2 text-3xl font-semibold text-slate-950">Designed to prevent attendance fraud</h2>

        <div className="mt-8 grid gap-3 md:grid-cols-2">
          {landingContent.security.map((item) => (
            <div key={item} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
              {item}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
