
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Bell, Flag, CreditCard, AlertCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { formatNotificationTime } from "@/hooks/useNotifications";

function iconForType(type: string) {
    if (type === 'project_priority') return Flag;
    if (type.startsWith('payment') || type.startsWith('subscription')) return CreditCard;
    return Bell;
}

export default function AdminAlertsPage() {
    const { notifications, unreadNotificationCount, markNotificationsAsRead } = useAuth();

    return (
        <DashboardLayout>
            <div className="space-y-8 font-helvetica max-w-4xl">
                {/* Header */}
                <div className="flex items-center justify-between border-b-[3px] border-black pb-6">
                    <div>
                        <h1 className="text-4xl font-brand font-black uppercase tracking-tighter text-black italic">
                            Alerts <span className="text-gray-400 not-italic ml-2 text-2xl font-normal">/ PROTOCOL</span>
                        </h1>
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mt-2">
                            System Notifications // Real-time Operational Pulse
                        </p>
                    </div>
                </div>

                <div className="border-[3px] border-black bg-white shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
                    <div className="px-6 py-4 bg-gray-50 border-b-[2px] border-black/10">
                        <div className="flex items-center justify-between">
                            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">
                                Alerts
                            </h2>
                            <div className="flex items-center gap-3">
                                {unreadNotificationCount > 0 && (
                                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">
                                        {unreadNotificationCount} unread
                                    </span>
                                )}
                                <button
                                    className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 hover:text-black"
                                    onClick={() => markNotificationsAsRead()}
                                >
                                    Mark all read
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="divide-y-[2px] divide-gray-100">
                        {notifications.length === 0 ? (
                            <div className="px-8 py-10">
                                <div className="flex items-center gap-3 text-gray-500">
                                    <AlertCircle className="h-5 w-5" />
                                    <div>
                                        <p className="font-bold">No alerts yet</p>
                                        <p className="text-xs text-gray-400 mt-1">
                                            Alerts will appear here when notifications are generated.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            notifications.slice(0, 50).map((n) => {
                                const Icon = iconForType(n.type);
                                return (
                                    <div
                                        key={n.id}
                                        className="flex items-center gap-6 px-8 py-6 hover:bg-gray-50/50 transition-colors cursor-pointer group"
                                        onClick={() => markNotificationsAsRead([n.id])}
                                    >
                                        <div className="shrink-0">
                                            <Icon className="h-6 w-6 text-black" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-lg font-bold text-gray-900 leading-tight group-hover:underline decoration-black decoration-2 underline-offset-4">
                                                {n.title}
                                            </p>
                                            {n.message && (
                                                <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                                                    {n.message}
                                                </p>
                                            )}
                                            <p className="text-xs font-bold text-gray-400 mt-2 uppercase tracking-widest">
                                                {formatNotificationTime(n.createdAt)}
                                                {!n.readAt ? " • UNREAD" : ""}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
