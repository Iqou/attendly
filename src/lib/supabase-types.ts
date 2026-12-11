export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          role: "student" | "teacher";
          created_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name: string;
          role?: "student" | "teacher";
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string;
          role?: "student" | "teacher";
          created_at?: string;
        };
        Relationships: [];
      };
      classes: {
        Row: {
          id: string;
          teacher_id: string;
          course_code: string;
          title: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          teacher_id: string;
          course_code: string;
          title: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          teacher_id?: string;
          course_code?: string;
          title?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      class_members: {
        Row: {
          class_id: string;
          student_id: string;
          created_at: string;
        };
        Insert: {
          class_id: string;
          student_id: string;
          created_at?: string;
        };
        Update: {
          class_id?: string;
          student_id?: string;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: "class_members_class_id_fkey"; columns: ["class_id"]; isOneToOne: false; referencedRelation: "classes"; referencedColumns: ["id"] },
          { foreignKeyName: "class_members_student_id_fkey"; columns: ["student_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
      };
      class_schedules: {
        Row: {
          id: string;
          class_id: string;
          starts_at: string;
          ends_at: string;
          location: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          starts_at: string;
          ends_at: string;
          location?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          class_id?: string;
          starts_at?: string;
          ends_at?: string;
          location?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      attendance_sessions: {
        Row: {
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
        Insert: {
          id?: string;
          class_id: string;
          opened_by: string;
          opens_at: string;
          closes_at: string;
          qr_version?: number;
          active_token_hash: string;
          token_expires_at: string;
          status?: "active" | "closed";
          created_at?: string;
        };
        Update: {
          id?: string;
          class_id?: string;
          opened_by?: string;
          opens_at?: string;
          closes_at?: string;
          qr_version?: number;
          active_token_hash?: string;
          token_expires_at?: string;
          status?: "active" | "closed";
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: "attendance_sessions_class_id_fkey"; columns: ["class_id"]; isOneToOne: false; referencedRelation: "classes"; referencedColumns: ["id"] },
          { foreignKeyName: "attendance_sessions_opened_by_fkey"; columns: ["opened_by"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
      };
      attendance_logs: {
        Row: {
          id: string;
          session_id: string;
          student_id: string;
          checked_in_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          student_id: string;
          checked_in_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          student_id?: string;
          checked_in_at?: string;
        };
        Relationships: [
          { foreignKeyName: "attendance_logs_session_id_fkey"; columns: ["session_id"]; isOneToOne: false; referencedRelation: "attendance_sessions"; referencedColumns: ["id"] },
          { foreignKeyName: "attendance_logs_student_id_fkey"; columns: ["student_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      record_attendance: {
        Args: { checked_session: string; checked_student: string; token_hash: string };
        Returns: Database["public"]["Tables"]["attendance_logs"]["Row"][];
      };
    };
    Enums: {
      app_role: "student" | "teacher";
    };
    CompositeTypes: Record<string, never>;
  };
}
