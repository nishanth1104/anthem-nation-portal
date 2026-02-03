import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { DeliveryStats } from "@/components/admin/DeliveryStats";
import { SubscriptionStats } from "@/components/admin/SubscriptionStats";
import { Shield } from "lucide-react";
import { AlertsPanel } from "@/components/dashboard/AlertsPanel";

export default function AdminDashboard() {
    return (
        <DashboardLayout>
            <div className="space-y-8 pb-12 font-helvetica">
                {/* Header */}
                <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 border-[2px] border-black bg-black flex items-center justify-center">
                            <Shield className="h-5 w-5 text-white" />
                        </div>
                        <h1 className="text-3xl font-black uppercase tracking-tight text-black">
                            Administration <span className="text-black/40 ml-2 text-xl font-bold">/ OVERVIEW</span>
                        </h1>
                    </div>
                </div>

                <div className="space-y-8">
                    <div className="border-b-[2px] border-black pb-4 flex items-center justify-between">
                        <h2 className="text-[10px] font-black uppercase tracking-widest text-black">Platform Status</h2>
                        <span className="text-[10px] font-black uppercase tracking-widest bg-black text-white px-3 py-1">System Active</span>
                    </div>

                    <div className="space-y-8">
                        <DeliveryStats />

                        <div className="grid gap-8 lg:grid-cols-2">
                            <div className="space-y-8">
                                <AlertsPanel />
                                <div className="border-[2px] border-black bg-black p-6 text-white">
                                    <h3 className="text-[10px] font-black uppercase tracking-widest mb-4">Total Revenue</h3>
                                    <p className="text-4xl font-black">$128,450</p>
                                    <p className="text-[10px] font-bold text-white/40 mt-2 uppercase tracking-widest">Gross Revenue // Trailing 30D</p>
                                </div>
                            </div>
                            <div className="space-y-8">
                                <SubscriptionStats />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
