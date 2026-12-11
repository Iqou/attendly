import { isDemoMode } from "@/lib/demo";
import TeacherDashboard from "./dashboard";

export default function TeacherDashboardPage() {
  return <TeacherDashboard demoMode={isDemoMode()} />;
}
