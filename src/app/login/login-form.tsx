"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginForm({ confirmation }: { confirmation: "success" | "failed" | undefined }) {
  const router = useRouter();

  const [role, setRole] = useState<"student" | "teacher">("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const roleLabel = role === "student" ? "Student" : "Teacher";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
          role,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result?.ok) {
        setError(result?.error?.message ?? "Unable to login. Please verify your credentials.");
        return;
      }

      const resolvedRole = result?.data?.user?.role;

      if (resolvedRole === "teacher") {
        router.push("/teacher/dashboard");
        return;
      }

      router.push("/student/dashboard");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-16">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-500">Authentication</p>

        <div className="mt-5 grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setRole("student")}
            className={`rounded-md px-3 py-2 text-sm font-semibold transition ${
              role === "student" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Student
          </button>
          <button
            type="button"
            onClick={() => setRole("teacher")}
            className={`rounded-md px-3 py-2 text-sm font-semibold transition ${
              role === "teacher" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Teacher
          </button>
        </div>

        <h1 className="mt-4 text-3xl font-semibold text-slate-900">{roleLabel} Login</h1>
        <p className="mt-3 text-sm text-slate-600">
          Continue as {role}. Enter your verified account to access attendance features.
        </p>

        {confirmation && (
          <p role="status" className="mt-4 rounded-lg bg-sky-50 p-3 text-sm text-sky-900">
            {confirmation === "success" ? "Email confirmed. You can sign in now." : "This confirmation link is invalid or has expired."}
          </p>
        )}

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={`your-${role}@example.com`}
              required
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none ring-sky-500 transition focus:border-sky-500 focus:ring-2"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none ring-sky-500 transition focus:border-sky-500 focus:ring-2"
            />
          </div>

          {error ? <p className="text-sm font-medium text-rose-600">{error}</p> : null}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {isLoading ? "Logging in..." : `Login as ${roleLabel}`}
          </button>
        </form>

        <div className="mt-8 flex items-center justify-between">
          <Link href="/" className="text-sm font-semibold text-sky-700 hover:text-sky-600">
            Back to landing page
          </Link>
          <Link href="/register" className="text-sm font-semibold text-slate-700 hover:text-slate-900">
            Create account
          </Link>
        </div>
      </div>
    </main>
  );
}
