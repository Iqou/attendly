"use client";

import Link from "next/link";
import { landingContent } from "@/content/landing";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function Navbar({ demoMode }: { demoMode: boolean }) {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<string | null>(null);

  useEffect(() => {
    async function checkLoginStatus() {
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" });
        const result = await response.json();
        if (response.ok && result?.ok) {
          setDashboard(result.data.role === "teacher" ? "/teacher/dashboard" : "/student/dashboard");
        }
      } catch {
        // ignore, user is not logged in
      }
    }
    void checkLoginStatus();
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setDashboard(null);
    router.push("/");
  }

  const handleSectionClick = (href: string) => {
    const sectionId = href.replace("#", "");
    const section = document.getElementById(sectionId);

    if (!section) {
      return;
    }

    section.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
        <Link href="/" className="text-lg font-semibold tracking-tight text-slate-900">
          {landingContent.brand}
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {landingContent.navItems.map((item) => (
            <a
              key={item.label}
              href={item.href}
              onClick={(event) => {
                event.preventDefault();
                handleSectionClick(item.href);
              }}
              className="text-sm font-medium text-slate-600 transition hover:text-slate-900"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {dashboard ? (
            <>
              <Link
                href={dashboard}
                className="hidden text-sm font-medium text-slate-700 transition hover:text-slate-950 sm:inline"
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
              >
                Logout
              </button>
            </>
          ) : demoMode ? (
            <Link href="/login" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700">
              Try demo
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden text-sm font-medium text-slate-700 transition hover:text-slate-950 sm:inline"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
