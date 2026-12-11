import { landingContent } from "@/content/landing";

export default function FeaturesSection() {
  return (
    <section id="features" className="mx-auto w-full max-w-6xl px-6 py-16">
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-500">Features</p>
        <h2 className="mt-2 text-3xl font-semibold text-slate-950">Built for daily classroom operations</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {landingContent.features.map((feature) => (
          <article
            key={feature.title}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <h3 className="text-lg font-semibold text-slate-900">{feature.title}</h3>
            <p className="mt-3 text-sm leading-6 text-slate-600">{feature.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
