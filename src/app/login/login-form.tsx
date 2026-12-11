"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import type { Role } from "@/lib/types";

export default function LoginForm({ confirmation, demoMode }: { confirmation?: "success" | "failed"; demoMode: boolean }) {
  const router = useRouter();

  const [role, setRole] = useState<Role>("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pendingRole, setPendingRole] = useState<Role | null>(null);
  const [error, setError] = useState<string | null>(null);

  const roleLabel = role === "student" ? "Student" : "Teacher";

  async function signIn(selectedRole: Role) {
    setError(null);
    setPendingRole(selectedRole);

    try {
      const response = await fetch(demoMode ? "/api/auth/demo" : "/api/auth/login", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify(demoMode ? { role: selectedRole } : { email, password, role: selectedRole }),
      });

      const result = await response.json();

      if (!response.ok || !result?.ok) {
        setError(result?.error?.message ?? "Unable to login. Please verify your credentials.");
        return;
      }

      const resolvedRole = demoMode ? result.data.role : result.data.user.role;

      if (resolvedRole === "teacher") {
        router.push("/teacher/dashboard");
        return;
      }

      router.push("/student/dashboard");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPendingRole(null);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void signIn(role);
  }

  if (demoMode) {
    const demoRoles = [
      { role: "teacher" as const, label: "Teacher", description: "Open a QR session and review attendance." },
      { role: "student" as const, label: "Student", description: "See your class, scan a code, and check your history." },
    ];
    return (
      <main className="min-h-screen bg-slate-50 px-6 py-16">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-3xl font-semibold text-slate-900">Try Attendly</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">Choose a role to explore a shared sample class. No signup required.</p>
          <div className="mt-6 space-y-3">
            {demoRoles.map(({ role, label, description }) => (
              <button key={role} type="button" disabled={pendingRole !== null} onClick={() => void signIn(role)}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-left transition hover:border-sky-400 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-sky-600 disabled:opacity-60">
                <span className="block text-sm font-semibold text-slate-900">{pendingRole === role ? "Opening…" : label + " demo"}</span>
                <span className="mt-1 block text-sm text-slate-600">{description}</span>
              </button>
            ))}
          </div>
          {error && <p role="alert" className="mt-4 text-sm font-medium text-rose-600">{error}</p>}
          <p className="mt-5 text-xs leading-5 text-slate-500">To try a check-in, open Teacher and Student in separate browser sessions.</p>
          <Link href="/" className="mt-5 inline-block text-sm font-semibold text-sky-700 hover:text-sky-600">Back to landing page</Link>
        </div>
      </main>
    );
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
            disabled={pendingRole !== null}
            className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {pendingRole !== null ? "Logging in..." : `Login as ${roleLabel}`}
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
