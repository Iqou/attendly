"use client";

import QRCode from "react-qr-code";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

interface ClassRecord {
  id: string;
  course_code: string;
  title: string;
}

interface SessionResponse {
  session: { id: string; qr_version: number; token_expires_at: string };
  qrPayload: { sessionId: string; token: string; expiresAt: string; qrVersion: number };
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString();
}

export default function TeacherQRCodePage() {
  const router = useRouter();
  const [classes, setClasses] = useState<ClassRecord[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [latestQr, setLatestQr] = useState<SessionResponse["qrPayload"] | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const qrValue = useMemo(() => (latestQr ? JSON.stringify(latestQr) : ""), [latestQr]);
  const qrExpiresAt = latestQr ? formatDateTime(latestQr.expiresAt) : "";

  useEffect(() => {
    async function bootstrap() {
      const meRes = await fetch("/api/auth/me", { cache: "no-store" });
      const meJson = await meRes.json();

      if (!meRes.ok || !meJson?.ok || meJson?.data?.role !== "teacher") {
        router.push("/teacher/dashboard");
        return;
      }

      const classRes = await fetch("/api/teacher/classes", { cache: "no-store" });
      const classJson = await classRes.json();

      if (classRes.ok && classJson?.ok) {
        setClasses(classJson.data as ClassRecord[]);
      }

      setIsLoading(false);
    }

    void bootstrap();
  }, [router]);

  async function onCreateSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const response = await fetch("/api/teacher/sessions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        classId: String(formData.get("classId") ?? ""),
        sessionDurationMinutes: Number(formData.get("sessionDurationMinutes") ?? 90),
        tokenTtlSeconds: Number(formData.get("tokenTtlSeconds") ?? 45),
      }),
    });

    const result = await response.json();

    if (!response.ok || !result?.ok) {
      setError(result?.error?.message ?? "Unable to create attendance session.");
      return;
    }

    setLatestQr(result.data.qrPayload);
    setMessage("Attendance session created.");
    form.reset();
  }

  async function onRotateSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const sessionId = String(formData.get("sessionId") ?? "");

    const response = await fetch(`/api/teacher/sessions/${sessionId}/rotate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        tokenTtlSeconds: Number(formData.get("tokenTtlSeconds") ?? 45),
      }),
    });

    const result = await response.json();

    if (!response.ok || !result?.ok) {
      setError(result?.error?.message ?? "Unable to rotate session token.");
      return;
    }

    setLatestQr(result.data.qrPayload);
    setMessage("QR token rotated successfully.");
    form.reset();
  }

  if (isLoading) {
    return (
      <div className="flex w-full min-h-[400px] items-center justify-center rounded-3xl border border-slate-200 bg-white shadow-sm p-8">
        <p className="text-sm text-slate-500">Loading QR generator...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 text-slate-900">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Live QR Session</h2>
        <p className="text-sm font-medium text-slate-500">Generate a live attendance QR code for your class session.</p>
      </div>

      {error ? <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      {message ? <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p> : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:items-start">
        <div className="space-y-6">
          <section id="attendance-sessions" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Attendance sessions</h3>
                <p className="mt-1 text-sm text-slate-600">Generate the QR and rotate tokens when needed.</p>
              </div>
              <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">Live</span>
            </div>

            <div className="mt-5 grid gap-4">
              <form onSubmit={onCreateSession} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h4 className="text-base font-semibold text-slate-900">Create attendance session</h4>
                <p className="mt-1 text-xs text-slate-500">This starts a session and creates the first QR token.</p>
                <div className="mt-4 space-y-3">
                  <select name="classId" required className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                    <option value="">Select class</option>
                    {classes.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.course_code} - {item.title}
                      </option>
                    ))}
                  </select>
                  <div className="grid gap-3 md:grid-cols-2">
                    <div>
                      <label className="text-xs text-slate-500 mb-1 block">Session duration (mins)</label>
                      <input name="sessionDurationMinutes" type="number" min={5} max={240} defaultValue={90} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" />
                    </div>
                    <div>
                      <label className="text-xs text-slate-500 mb-1 block">Token refresh rate (secs)</label>
                      <input name="tokenTtlSeconds" type="number" min={15} max={180} defaultValue={45} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" />
                    </div>
                  </div>
                  <button className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800">Generate QR session</button>
                </div>
              </form>

              <form onSubmit={onRotateSession} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h4 className="text-base font-semibold text-slate-900">Rotate active QR token</h4>
                <p className="mt-1 text-xs text-slate-500">Use the session ID from the current QR payload to refresh the token.</p>
                <div className="mt-4 grid gap-3 md:grid-cols-[1fr_160px]">
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">Session UUID</label>
                    <input name="sessionId" value={latestQr?.sessionId || ""} readOnly placeholder="Session UUID" required className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 w-full" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">Token TTL (secs)</label>
                    <input name="tokenTtlSeconds" type="number" min={15} max={180} defaultValue={45} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" />
                  </div>
                  <button className="md:col-span-2 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900">Rotate token</button>
                </div>
              </form>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900">How rotation works</h3>
            <p className="mt-2 text-sm text-slate-600">Rotation keeps the session alive but issues a fresh QR token.</p>
            <div className="mt-4 grid gap-3 text-sm text-slate-700">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">1. Generate session</p>
                <p className="mt-2">Pick a class and duration to create the first QR token.</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">2. Rotate when needed</p>
                <p className="mt-2">Press rotate using the active session ID to invalidate the old code.</p>
              </div>
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h3 className="text-lg font-semibold text-slate-900">Active QR code</h3>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${latestQr ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                {latestQr ? "Live" : "Waiting"}
              </span>
            </div>

            {latestQr ? (
              <div className="mt-5 space-y-4">
                <div className="flex items-center justify-center rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <QRCode value={qrValue} size={280} bgColor="#ffffff" fgColor="#0f172a" />
                </div>
                <div className="grid gap-3 text-sm text-slate-700">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-[0.65rem] uppercase tracking-[0.2em] text-slate-500">Session ID</p>
                    <p className="mt-1 break-all text-sm text-slate-900">{latestQr.sessionId}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <p className="text-[0.65rem] uppercase tracking-[0.2em] text-slate-500">Expires</p>
                      <p className="mt-1 text-sm text-slate-900">{qrExpiresAt}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <p className="text-[0.65rem] uppercase tracking-[0.2em] text-slate-500">QR version</p>
                      <p className="mt-1 text-sm text-slate-900">{latestQr.qrVersion}</p>
                    </div>
                  </div>
                  <details className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                    <summary className="cursor-pointer text-sm font-semibold text-slate-800">View raw payload</summary>
                    <pre className="mt-3 overflow-x-auto rounded-lg bg-white p-4 text-xs text-slate-800">{JSON.stringify(latestQr, null, 2)}</pre>
                  </details>
                </div>
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
                Generate an attendance session to display the QR code here.
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}