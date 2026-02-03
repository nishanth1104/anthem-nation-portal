import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Filter, Play, CheckCircle2, AlertOctagon, MessageSquare, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { EditorPortalLayout } from "@/components/layout/EditorPortalLayout";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

type TaskStatus = "To Do" | "In Progress" | "Blocked";
type Priority = "normal" | "high" | "critical";

interface Task {
  id: string;
  title: string;
  project: string;
  due: string;
  status: TaskStatus;
  priority: Priority;
}

function formatDue(dueDate: string | null, createdAt: string): string {
  if (dueDate) {
    const d = new Date(dueDate);
    const now = new Date();
    const diffMs = d.getTime() - now.getTime();
    const diffH = Math.round(diffMs / (60 * 60 * 1000));
    const diffD = Math.round(diffMs / (24 * 60 * 60 * 1000));
    if (diffH > 0 && diffH < 24) return `${diffH}h`;
    if (diffD >= 1 && diffD < 7) return `${diffD}d`;
    if (diffD < 0) return "Overdue";
    return d.toLocaleDateString();
  }
  return "—";
}

export function EditorDashboard() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    (async () => {
      try {
        const { data: assignments, error: assignError } = await (supabase as any)
          .from("project_assignments")
          .select(`
            id,
            project_id,
            due_date,
            acknowledged,
            projects(id, name, status, created_at)
          `)
          .eq("user_id", user.id);

        if (assignError) throw assignError;
        const rows = assignments || [];
        const mapped: Task[] = rows.map((a: any) => {
          const p = a.projects;
          const status = (p?.status === "blocked" || p?.status === "at_risk") ? "Blocked" : a.acknowledged ? "In Progress" : "To Do";
          const priority: Priority = p?.status === "blocked" ? "critical" : "normal";
          return {
            id: a.id,
            title: p?.name ?? "Unnamed project",
            project: p?.name ?? "—",
            due: formatDue(a.due_date ?? null, p?.created_at ?? new Date().toISOString()),
            status,
            priority,
          };
        });
        if (!cancelled) setTasks(mapped);
      } catch {
        if (!cancelled) setTasks([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  const queueCount = tasks.length;
  const overdueCount = tasks.filter(t => t.due === "Today" || (t.due.endsWith("d") && parseInt(t.due, 10) < 0)).length;
  const dueSoonCount = tasks.filter(t => t.due.endsWith("h") || (t.due.endsWith("d") && parseInt(t.due, 10) <= 2)).length;
  const blockedCount = tasks.filter(t => t.status === "Blocked").length;

  const stats = [
    { label: "My Queue", count: queueCount, status: "active" as const },
    { label: "Overdue", count: overdueCount, status: "passive" as const },
    { label: "Due Soon", count: dueSoonCount, status: "warning" as const },
    { label: "Blocked", count: blockedCount, status: "critical" as const },
  ];

  return (
    <EditorPortalLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b-2 border-black pb-6 gap-4">
          <div>
            <h1 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter">
              Production <span className="text-gray-300">/ Pipeline</span>
            </h1>
            <p className="text-[10px] md:text-xs font-bold uppercase tracking-[0.2em] text-gray-500 mt-2">
              Active Operational Cycles // Integrity: Nominal
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" className="h-10 border-2 border-black rounded-none font-black uppercase text-[10px] tracking-widest px-6 hover:bg-gray-100">
              <Filter className="w-3 h-3 mr-2" /> Filter
            </Button>
            <Button className="h-10 bg-black text-white border-2 border-black rounded-none font-black uppercase text-[10px] tracking-widest px-6 hover:bg-gray-800">
              My Queue
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className={cn(
                "bg-white p-6 border-2 transition-all cursor-pointer hover:translate-y-[-2px] hover:shadow-lg",
                stat.status === "active" ? "border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]" :
                  stat.status === "critical" ? "border-red-500 bg-red-50" :
                    stat.status === "warning" ? "border-amber-400" :
                      "border-gray-200 opacity-60 hover:opacity-100"
              )}
            >
              <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">{stat.label}</h3>
              <span className="text-4xl font-black tracking-tighter">{stat.count}</span>
            </div>
          ))}
        </div>

        <div className="bg-white border-2 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,0.1)]">
          <div className="bg-black text-white px-6 py-3 flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-[0.2em]">Active Operational Log</span>
            <Badge variant="outline" className="rounded-none border-white text-white font-mono text-[9px] uppercase">Live</Badge>
          </div>
          <div className="divide-y divide-gray-100">
            {loading ? (
              <div className="p-12 flex justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-gray-300" />
              </div>
            ) : tasks.length === 0 ? (
              <div className="p-12 text-center text-[10px] font-black uppercase tracking-widest text-gray-400">
                No assignments. Your queue will show here when projects are assigned to you.
              </div>
            ) : (
              tasks.map((task) => (
                <div key={task.id} className="group p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start gap-4">
                    <div
                      className={cn(
                        "w-3 h-3 rounded-full mt-1.5 shrink-0",
                        task.priority === "critical" ? "bg-red-500 animate-pulse" :
                          task.priority === "high" ? "bg-amber-400" : "bg-emerald-400"
                      )}
                    />
                    <div>
                      <h3 className="text-lg font-bold uppercase leading-none mb-1 group-hover:underline decoration-2 underline-offset-4">
                        {task.title}
                      </h3>
                      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                        <span>{task.project}</span>
                        <span className="w-1 h-1 bg-gray-300 rounded-full" />
                        <span className={cn(task.due.endsWith("h") ? "text-amber-600" : "text-gray-400")}>
                          Due {task.due}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                    <Button size="sm" variant="outline" className="h-8 rounded-none border-gray-200 text-gray-400 font-bold text-[10px] uppercase hover:bg-black hover:text-white hover:border-black">
                      <Play className="w-3 h-3 mr-2" /> Start
                    </Button>
                    <Button size="sm" variant="outline" className="h-8 rounded-none border-gray-200 text-gray-400 font-bold text-[10px] uppercase hover:text-red-500 hover:border-red-200 hover:bg-red-50">
                      <AlertOctagon className="w-3 h-3 mr-2" /> Block
                    </Button>
                    <Button size="sm" variant="outline" className="h-8 rounded-none border-gray-200 text-gray-400 font-bold text-[10px] uppercase hover:text-emerald-600 hover:border-emerald-200 hover:bg-emerald-50">
                      <CheckCircle2 className="w-3 h-3 mr-2" /> Done
                    </Button>
                    <div className="w-[1px] h-4 bg-gray-200 mx-2" />
                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0 rounded-none text-gray-300 hover:text-indigo-500">
                      <MessageSquare className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </EditorPortalLayout>
  );
}
