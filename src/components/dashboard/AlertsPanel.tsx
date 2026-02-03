
import { AlertCircle, Clock, CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"

const alerts = [
    { id: 1, type: "urgent", message: "3 projects overdue for delivery", time: "2h ago" },
    { id: 2, type: "warning", message: "Editor Jake has 5 pending assignments", time: "4h ago" },
    { id: 3, type: "info", message: "New subscription: Pro Plan - Acme Corp", time: "6h ago" },
]

export function AlertsPanel() {
    return (
        <div className="border-[2px] border-black bg-white">
            <div className="border-b-[2px] border-black px-4 py-3 bg-black">
                <h2 className="text-[10px] font-black uppercase tracking-widest text-white">System Alerts</h2>
            </div>
            <div className="divide-y divide-border">
                {alerts.map((alert) => (
                    <div key={alert.id} className="flex items-center gap-3 px-4 py-4 hover:bg-black hover:text-white transition-colors cursor-pointer group">
                        <div className={cn(
                            "w-2 h-2 shrink-0 border border-black",
                            alert.type === "urgent" ? "bg-black group-hover:bg-white" : "bg-white group-hover:bg-white"
                        )} />
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-black uppercase tracking-tight leading-tight">{alert.message}</p>
                            <p className="text-[9px] font-black opacity-40 uppercase tracking-widest mt-1">{alert.time}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
