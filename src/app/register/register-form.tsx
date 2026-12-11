"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

const inputClass = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none ring-sky-500 transition focus:ring-2";

export default function RegisterForm() {
  const [status, setStatus] = useState<"idle" | "saving" | "sent">("idle");
  const [error, setError] = useState("");

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setStatus("saving");
    const fields = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fullName: fields.get("fullName"),
          email: fields.get("email"),
          password: fields.get("password"),
        }),
      });
      if (!response.ok) {
        const result = await response.json();
        setError(result.error?.message ?? "Registration could not be completed.");
        setStatus("idle");
        return;
      }
      setStatus("sent");
    } catch {
      setError("The request could not be completed. Try again.");
      setStatus("idle");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-16">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-semibold text-slate-900">Create a student account</h1>
        {status === "sent" ? (
          <p role="status" className="mt-4 rounded-lg bg-sky-50 p-4 text-sm text-sky-900">
            Check your inbox for a confirmation email. You can sign in after verifying your address.
          </p>
        ) : (
          <>
            <p className="mt-3 text-sm text-slate-600">Use an email address you can verify. A project administrator assigns teacher access.</p>
            <form className="mt-6 space-y-4" onSubmit={register}>
              <label className="block text-sm font-medium text-slate-700">
                Full name
                <input className={inputClass} name="fullName" autoComplete="name" minLength={2} maxLength={100} required />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Email
                <input className={inputClass} name="email" autoComplete="email" type="email" maxLength={254} required />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Password
                <input className={inputClass} name="password" autoComplete="new-password" type="password" minLength={12} maxLength={72} required />
                <span className="mt-1 block text-xs text-slate-500">Use at least 12 characters.</span>
              </label>
              {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
              <button type="submit" disabled={status === "saving"} className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                {status === "saving" ? "Creating account…" : "Create account"}
              </button>
            </form>
          </>
        )}
        <Link href="/login" className="mt-6 inline-block text-sm font-semibold text-sky-700">Sign in</Link>
      </div>
    </main>
  );
}
