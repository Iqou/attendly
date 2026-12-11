"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

interface ClassRecord {
  id: string;
  course_code: string;
  title: string;
}

type AttendanceLogStudent = {
  id: string;
  full_name: string;
  email: string;
};

type AttendanceLogRecord = {
  id: string;
  session_id: string;
  student_id: string;
  checked_in_at: string;
  student: AttendanceLogStudent | null;
};

type SessionLogResponse = {
  session: {
    id: string;
    class_id: string;
    opened_by: string;
    opens_at: string;
    closes_at: string;
    qr_version: number;
    active_token_hash: string;
    token_expires_at: string;
    status: "active" | "closed";
    created_at: string;
  };
  logs: AttendanceLogRecord[];
};

type ClassLogResponse = {
  classId: string;
  sessions: Array<{
    session: SessionLogResponse["session"];
    logs: AttendanceLogRecord[];
  }>;
};

type AttendanceLogView =
  | { kind: "session"; data: SessionLogResponse }
  | { kind: "class"; data: ClassLogResponse }
  | null;

function formatDateTime(value: string) {
  return new Date(value).toLocaleString();
}

export default function TeacherDashboard({ demoMode }: { demoMode: boolean }) {
  const router = useRouter();
  const [classes, setClasses] = useState<ClassRecord[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [attendanceLogView, setAttendanceLogView] = useState<AttendanceLogView>(null);
  const [logError, setLogError] = useState<string | null>(null);
  const [logLoading, setLogLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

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

  async function refreshClasses() {
    const classRes = await fetch("/api/teacher/classes", { cache: "no-store" });
    const classJson = await classRes.json();

    if (classRes.ok && classJson?.ok) {
      setClasses(classJson.data as ClassRecord[]);
    }
  }

  async function onCreateClass(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const response = await fetch("/api/teacher/classes", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        courseCode: String(formData.get("courseCode") ?? ""),
        title: String(formData.get("title") ?? ""),
      }),
    });

    const result = await response.json();

    if (!response.ok || !result?.ok) {
      setError(result?.error?.message ?? "Unable to create class.");
      return;
    }

    setMessage("Class created.");
    form.reset();
    await refreshClasses();
  }

  async function onCreateSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const response = await fetch("/api/teacher/schedules", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        classId: String(formData.get("classId") ?? ""),
        startsAt: new Date(String(formData.get("startsAt") ?? "")).toISOString(),
        endsAt: new Date(String(formData.get("endsAt") ?? "")).toISOString(),
        location: String(formData.get("location") ?? ""),
      }),
    });

    const result = await response.json();

    if (!response.ok || !result?.ok) {
      setError(result?.error?.message ?? "Unable to create schedule.");
      return;
    }

    setMessage("Schedule created.");
    form.reset();
  }

  async function onEnrollStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const classId = String(formData.get("classId") ?? "");
    const studentEmail = String(formData.get("studentEmail") ?? "");

    const response = await fetch(`/api/teacher/classes/${classId}/enroll`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ studentEmail }),
    });

    const result = await response.json();

    if (!response.ok || !result?.ok) {
      setError(result?.error?.message ?? "Unable to enroll student.");
      return;
    }

    setMessage("Student enrolled.");
    form.reset();
  }

  async function loadSessionLogs(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLogError(null);
    setMessage(null);
    setLogLoading(true);
    setAttendanceLogView(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const sessionId = String(formData.get("sessionId") ?? "");

    try {
      const response = await fetch(`/api/teacher/sessions/${sessionId}/logs`, { cache: "no-store" });
      const result = await response.json();

      if (!response.ok || !result?.ok) {
        setLogError(result?.error?.message ?? "Unable to load session logs.");
        return;
      }

      setAttendanceLogView({ kind: "session", data: result.data as SessionLogResponse });
      form.reset();
    } catch {
      setLogError("Network error while loading session logs.");
    } finally {
      setLogLoading(false);
    }
  }

  async function loadClassLogs(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLogError(null);
    setMessage(null);
    setLogLoading(true);
    setAttendanceLogView(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const classId = String(formData.get("classId") ?? "");

    try {
      const response = await fetch(`/api/teacher/classes/${classId}/logs`, { cache: "no-store" });
      const result = await response.json();

      if (!response.ok || !result?.ok) {
        setLogError(result?.error?.message ?? "Unable to load class logs.");
        return;
      }

      setAttendanceLogView({ kind: "class", data: result.data as ClassLogResponse });
      form.reset();
    } catch {
      setLogError("Network error while loading class logs.");
    } finally {
      setLogLoading(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex w-full min-h-[400px] items-center justify-center rounded-3xl border border-slate-200 bg-white shadow-sm p-8">
        <p className="text-sm text-slate-500">Loading teacher dashboard...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 text-slate-900">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Dashboard</h2>
        <p className="text-sm font-medium text-slate-500">{demoMode ? "Open a QR session for the sample class and review check-ins." : "Manage your classes, enroll students, and view past attendance logs."}</p>
      </div>

      {error ? <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      {message ? <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p> : null}

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="space-y-6">
          {demoMode ? (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900">Sample class</h3>
              <ul className="mt-4 space-y-2 text-sm text-slate-700">
                {classes.map((item) => <li key={item.id}>{item.course_code} · {item.title}</li>)}
              </ul>
              <p className="mt-4 text-sm text-slate-600">The demo class comes with an enrolled student. Open QR Code to start a session.</p>
            </section>
          ) : (<section id="class-setup" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Class setup</h3>
                <p className="mt-1 text-sm text-slate-600">Register new classes, schedules, and enroll students.</p>
              </div>
              <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">Setup</span>
            </div>

            <div className="mt-5 space-y-4">
              <form onSubmit={onCreateClass} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h4 className="text-base font-semibold text-slate-900">1. Create a class</h4>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <input name="courseCode" placeholder="Code (e.g. CS101)" required className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400" />
                  <input name="title" placeholder="Title (e.g. Algorithms)" required className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400" />
                  <button className="sm:col-span-2 w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800">Save class</button>
                </div>
              </form>

              <form onSubmit={onCreateSchedule} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h4 className="text-base font-semibold text-slate-900">2. Add a schedule</h4>
                <div className="mt-4 space-y-3">
                  <select name="classId" required className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                    <option value="">Select class</option>
                    {classes.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.course_code} - {item.title}
                      </option>
                    ))}
                  </select>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input name="startsAt" type="datetime-local" required className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" />
                    <input name="endsAt" type="datetime-local" required className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" />
                  </div>
                  <input name="location" placeholder="Location (e.g. Room 402)" required className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400" />
                  <button className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800">Save schedule</button>
                </div>
              </form>

              <form onSubmit={onEnrollStudent} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h4 className="text-base font-semibold text-slate-900">3. Enroll a student</h4>
                <div className="mt-4 space-y-3">
                  <select name="classId" required className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                    <option value="">Select class</option>
                    {classes.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.course_code} - {item.title}
                      </option>
                    ))}
                  </select>
                  <input name="studentEmail" type="email" placeholder="student@example.com" required className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400" />
                  <button className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900">Enroll student</button>
                </div>
              </form>
            </div>
          </section>)}
        </div>

        <div className="space-y-6">
          <section id="attendance-logs" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Attendance logs</h3>
                <p className="mt-1 text-sm text-slate-600">Check who scanned the QR and when they checked in.</p>
              </div>
              <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">History</span>
            </div>

            <div className="mt-5 grid gap-4">
              <form onSubmit={loadSessionLogs} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h4 className="text-base font-semibold text-slate-900">Look up one session</h4>
                <p className="mt-1 text-xs text-slate-500">Paste the session UUID from the QR payload.</p>
                <div className="mt-4 flex gap-3">
                  <input name="sessionId" placeholder="Session UUID" required className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400" />
                  <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800">Load</button>
                </div>
              </form>

              <form onSubmit={loadClassLogs} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h4 className="text-base font-semibold text-slate-900">Browse a class</h4>
                <p className="mt-1 text-xs text-slate-500">See all sessions and check-ins for one class.</p>
                <div className="mt-4 flex gap-3">
                  <select name="classId" required className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
                    <option value="">Select class</option>
                    {classes.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.course_code} - {item.title}
                      </option>
                    ))}
                  </select>
                  <button className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900">Load</button>
                </div>
              </form>
            </div>

            {logError ? <p className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{logError}</p> : null}
            {logLoading ? <p className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">Loading logs...</p> : null}

            {attendanceLogView ? (
              <div className="mt-5 space-y-4">
                {attendanceLogView.kind === "session" ? (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Single session</p>
                        <h4 className="mt-1 text-base font-semibold text-slate-900">{attendanceLogView.data.session.id}</h4>
                      </div>
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600">{attendanceLogView.data.logs.length} check-ins</span>
                    </div>

                    <div className="mt-4 space-y-3">
                      {attendanceLogView.data.logs.length ? (
                        attendanceLogView.data.logs.map((log) => (
                          <article key={log.id} className="rounded-xl border border-slate-200 bg-white p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="font-semibold text-slate-900">{log.student?.full_name ?? "Unknown student"}</p>
                                <p className="text-sm text-slate-600">{log.student?.email ?? "No email available"}</p>
                              </div>
                              <p className="text-xs text-slate-500">{formatDateTime(log.checked_in_at)}</p>
                            </div>
                          </article>
                        ))
                      ) : (
                        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">No students have checked in for this session yet.</p>
                      )}
                    </div>
                  </div>
                ) : (
                  attendanceLogView.data.sessions.map((group) => (
                    <div key={group.session.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Session</p>
                          <h4 className="mt-1 text-base font-semibold text-slate-900">{group.session.id}</h4>
                        </div>
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600">{group.logs.length} check-ins</span>
                      </div>
                      <div className="mt-4 space-y-3">
                        {group.logs.length ? (
                          group.logs.map((log) => (
                            <article key={log.id} className="rounded-xl border border-slate-200 bg-white p-4">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <p className="font-semibold text-slate-900">{log.student?.full_name ?? "Unknown student"}</p>
                                  <p className="text-sm text-slate-600">{log.student?.email ?? "No email available"}</p>
                                </div>
                                <p className="text-xs text-slate-500">{formatDateTime(log.checked_in_at)}</p>
                              </div>
                            </article>
                          ))
                        ) : (
                          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">No students have checked in for this session yet.</p>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}
