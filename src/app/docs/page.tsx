import Link from "next/link";
import { buildOpenApiSpec } from "@/lib/swagger/openapi";

export default function ApiDocsPage() {
  const routes = Object.entries(buildOpenApiSpec().paths);

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-12">
      <div className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <h1 className="text-3xl font-semibold text-slate-900">Attendance API</h1>
        <p className="text-sm text-slate-700">Protected routes require a signed-in browser session. Requests that change data must come from the application origin.</p>
        <p className="flex gap-4 text-sm font-semibold text-sky-700">
          <a href="/api/docs">OpenAPI JSON</a>
          <Link href="/">Home</Link>
        </p>
        <ul className="divide-y divide-slate-100">
          {routes.map(([path, methods]) => (
            <li key={path} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-3 text-sm">
              <span className="font-semibold text-slate-600">{Object.keys(methods).join(", ").toUpperCase()}</span>
              <code className="break-all text-slate-900">{path}</code>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
