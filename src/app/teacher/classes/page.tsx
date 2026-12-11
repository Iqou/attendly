"use client";

import { useState, useEffect } from "react";
import { format } from "date-fns";
import { Users, BookOpen } from "lucide-react";
import type { ClassRecord } from "@/lib/types";

export default function TeacherClassesPage() {
  const [classes, setClasses] = useState<ClassRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadClasses() {
      try {
        setLoading(true);
        const res = await fetch("/api/teacher/classes");
        if (res.ok) {
          const { data } = await res.json();
          setClasses(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadClasses();
  }, []);

  return (
    <div className="p-8">
      <div className="flex items-center gap-3 mb-6">
        <Users className="h-8 w-8 text-indigo-600" />
        <h1 className="text-3xl font-bold text-slate-800">My Classes</h1>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-slate-800">Managed Classes</h2>
          <span className="bg-indigo-50 text-indigo-700 text-xs font-medium px-2.5 py-1 rounded-full">
            {classes.length} Total
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-slate-600">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-medium">Course Code</th>
                <th className="px-6 py-4 font-medium">Title</th>
                <th className="px-6 py-4 font-medium">Class ID</th>
                <th className="px-6 py-4 font-medium">Created On</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                    Loading classes...
                  </td>
                </tr>
              ) : classes.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-slate-500 flex flex-col items-center">
                    <BookOpen className="h-8 w-8 text-slate-300 mb-2" />
                    <p>No classes found.</p>
                  </td>
                </tr>
              ) : (
                classes.map((c) => (
                  <tr key={c.id} className="bg-white border-b border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-slate-800">{c.course_code}</td>
                    <td className="px-6 py-4 text-slate-700">{c.title}</td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-500">{c.id}</td>
                    <td className="px-6 py-4 text-slate-500">
                      {format(new Date(c.created_at), "MMM d, yyyy")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
