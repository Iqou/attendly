import { landingContent } from "@/content/landing";

export default function WorkflowSection() {
  return (
    <section id="flow" className="mx-auto w-full max-w-6xl px-6 py-16">
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-500">How It Works</p>
        <h2 className="mt-2 text-3xl font-semibold text-slate-950">Attendance in three predictable steps</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {landingContent.workflow.map((step, index) => (
          <article key={step.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">
              {index + 1}
            </span>
            <h3 className="mt-4 text-lg font-semibold text-slate-900">{step.title}</h3>
            <p className="mt-3 text-sm leading-6 text-slate-600">{step.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
