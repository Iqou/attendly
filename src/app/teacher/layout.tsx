import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { TeacherSidebar } from "@/components/teacher-sidebar";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <TeacherSidebar />
      <main className="flex min-h-screen w-full flex-col bg-slate-50">
        <div className="flex h-14 items-center px-4 border-b border-slate-200 bg-white shadow-sm">
          <SidebarTrigger />
          <h1 className="ml-4 text-sm font-semibold text-slate-800">Teacher Workspace</h1>
        </div>
        <div className="flex-1 p-6">
          {children}
        </div>
      </main>
    </SidebarProvider>
  );
}
