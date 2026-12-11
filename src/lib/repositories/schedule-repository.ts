import { createSupabaseAdminClient, createSupabaseRouteClient } from "@/lib/db";
import { AppError } from "@/lib/http";
import type { ClassScheduleRecord } from "@/lib/types";

interface CreateScheduleInput {
  classId: string;
  startsAt: string;
  endsAt: string;
  location?: string;
}

async function create(input: CreateScheduleInput): Promise<ClassScheduleRecord> {
  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("class_schedules")
    .insert({
      class_id: input.classId,
      starts_at: input.startsAt,
      ends_at: input.endsAt,
      location: input.location ?? null,
    })
    .select("id, class_id, starts_at, ends_at, location, created_at")
    .single();

  if (error) {
    throw new AppError(500, "SCHEDULE_CREATE_FAILED", error.message);
  }

  return data as ClassScheduleRecord;
}

async function listByClass(classId: string): Promise<ClassScheduleRecord[]> {
  const db = await createSupabaseRouteClient();
  const { data, error } = await db
    .from("class_schedules")
    .select("id, class_id, starts_at, ends_at, location, created_at")
    .eq("class_id", classId)
    .order("starts_at", { ascending: true });

  if (error) {
    throw new AppError(500, "SCHEDULE_LIST_FAILED", error.message);
  }

  return (data ?? []) as ClassScheduleRecord[];
}

async function listByStudent(studentId: string): Promise<ClassScheduleRecord[]> {
  const db = await createSupabaseRouteClient();

  // Find classes student is enrolled in
  const { data: memberData, error: memberError } = await db
    .from("class_members")
    .select("class_id")
    .eq("student_id", studentId);

  if (memberError) {
    throw new AppError(500, "CLASS_ENROLLMENT_FETCH_FAILED", memberError.message);
  }

  const classIds = (memberData ?? []).map(r => r.class_id);

  if (classIds.length === 0) {
    return [];
  }

  const { data, error } = await db
    .from("class_schedules")
    .select("id, class_id, starts_at, ends_at, location, created_at")
    .in("class_id", classIds)
    .order("starts_at", { ascending: true });

  if (error) {
    throw new AppError(500, "SCHEDULE_LIST_BY_STUDENT_FAILED", error.message);
  }

  return (data ?? []) as ClassScheduleRecord[];
}

export const scheduleRepository = {
  create,
  listByClass,
  listByStudent,
};
