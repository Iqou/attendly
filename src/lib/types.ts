export type Role = "student" | "teacher";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  created_at: string;
}

export interface ClassRecord {
  id: string;
  teacher_id: string;
  course_code: string;
  title: string;
  created_at: string;
}

export interface ClassScheduleRecord {
  id: string;
  class_id: string;
  starts_at: string;
  ends_at: string;
  location: string | null;
  created_at: string;
}

export interface AttendanceSessionRecord {
  id: string;
  class_id: string;
  opened_by: string;
  opens_at: string;
  closes_at: string;
  qr_version: number;
  token_expires_at: string;
  status: "active" | "closed";
  created_at: string;
}

export interface AttendanceLogRecord {
  id: string;
  session_id: string;
  student_id: string;
  checked_in_at: string;
}

export interface AttendanceLogDetail extends AttendanceLogRecord {
  student: {
    id: string;
    full_name: string;
    email: string;
  } | null;
}

export interface AuthContext {
  userId: string;
  email: string;
  role: Role;
  fullName: string;
}
