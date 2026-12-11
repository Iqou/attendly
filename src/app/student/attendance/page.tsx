"use client";

import { useState, useEffect } from "react";
import { format } from "date-fns";
import { List, CheckCircle2 } from "lucide-react";

type AttendanceLog = {
  id: string;
  checked_in_at: string;
  attendance_sessions: {
    classes: {
      course_code: string;
      title: string;
    };
  };
};

export default function StudentAttendancePage() {
  const [history, setHistory] = useState<AttendanceLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const res = await fetch("/api/student/attendance/history");
        if (res.ok) {
          const { data } = await res.json();
          setHistory(data);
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
        <List className="h-8 w-8 text-blue-600" />
        <h1 className="text-3xl font-bold text-slate-800">Attendance History</h1>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-slate-800">Check-in Records</h2>
          <span className="bg-blue-50 text-blue-700 text-xs font-medium px-2.5 py-1 rounded-full">
            {history.length} Logs
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-slate-600">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-medium">Status / Device</th>
                <th className="px-6 py-4 font-medium">Class</th>
                <th className="px-6 py-4 font-medium">Time Checked In</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-slate-500">
                    Loading history...
                  </td>
                </tr>
              ) : history.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-slate-500 flex flex-col items-center">
                    <List className="h-8 w-8 text-slate-300 mb-2" />
                    <p>No check-in history found.</p>
                  </td>
                </tr>
              ) : (
                history.map((log) => {
                  const checkInTime = new Date(log.checked_in_at);
                  const sessionClass = log.attendance_sessions?.classes;

                  return (
                    <tr key={log.id} className="bg-white border-b border-slate-100 hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <CheckCircle2 className="w-5 h-5 mr-3 text-emerald-500" />
                          <div>
                            <div className="font-semibold text-slate-800">Present</div>

                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-800">
                          {sessionClass?.course_code || "Unknown Class"}
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          {sessionClass?.title || ""}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-800">
                          {format(checkInTime, "MMM d, yyyy")}
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          {format(checkInTime, "h:mm:ss a")}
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
