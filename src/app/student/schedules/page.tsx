"use client";

import { useState, useEffect } from "react";
import { format } from "date-fns";
import { Calendar, Clock, MapPin } from "lucide-react";
import type { ClassScheduleRecord, ClassRecord } from "@/lib/types";

// Extended type for UI binding
type ScheduleWithClass = ClassScheduleRecord & { class?: ClassRecord };

export default function StudentSchedulesPage() {
  const [schedules, setSchedules] = useState<ScheduleWithClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadedAt, setLoadedAt] = useState(0);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        // Fetch classes first to map IDs to titles
        const classRes = await fetch("/api/student/classes");
        const classMap = new Map<string, ClassRecord>();
        if (classRes.ok) {
          const { data: classes } = await classRes.json();
          classes.forEach((c: ClassRecord) => classMap.set(c.id, c));
        }

        const schedRes = await fetch("/api/student/schedules");
        if (schedRes.ok) {
          const { data } = await schedRes.json();
          // Map class info to schedules
          const mappedSchedules = data.map((s: ClassScheduleRecord) => ({
            ...s,
            class: classMap.get(s.class_id)
          }));

          // Sort by start time ascending (closest first)
          mappedSchedules.sort((a: ClassScheduleRecord, b: ClassScheduleRecord) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());

          setLoadedAt(Date.now());
          setSchedules(mappedSchedules);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div className="p-8">
      <div className="flex items-center gap-3 mb-6">
        <Calendar className="h-8 w-8 text-blue-600" />
        <h1 className="text-3xl font-bold text-slate-800">My Schedules</h1>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-slate-800">Upcoming Classes</h2>
          <span className="bg-blue-50 text-blue-700 text-xs font-medium px-2.5 py-1 rounded-full">
            {schedules.length} Total
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-slate-600">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-medium">Class / Subject</th>
                <th className="px-6 py-4 font-medium">Date & Time</th>
                <th className="px-6 py-4 font-medium">Location</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-slate-500">
                    Loading schedules...
                  </td>
                </tr>
              ) : schedules.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-slate-500 flex flex-col items-center">
                    <Calendar className="h-8 w-8 text-slate-300 mb-2" />
                    <p>No schedules found.</p>
                  </td>
                </tr>
              ) : (
                schedules.map((s) => {
                  const start = new Date(s.starts_at);
                  const end = new Date(s.ends_at);
                  const isPast = end.getTime() < loadedAt;

                  return (
                    <tr key={s.id} className={`bg-white border-b border-slate-100 hover:bg-slate-50 transition-colors ${isPast ? 'opacity-60' : ''}`}>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-800">
                          {s.class?.course_code || "Unknown"}
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          {s.class?.title || "No title available"}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center text-slate-800 font-medium">
                          <Calendar className="w-4 h-4 mr-2 text-slate-400" />
                          {format(start, "MMM d, yyyy")}
                        </div>
                        <div className="flex items-center text-slate-500 text-xs mt-1">
                          <Clock className="w-3.5 h-3.5 mr-2" />
                          {format(start, "h:mm a")} - {format(end, "h:mm a")}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <MapPin className="w-4 h-4 mr-2 text-slate-400" />
                          {s.location}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
