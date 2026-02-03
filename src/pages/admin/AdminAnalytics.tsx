
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { DeliveryStats } from '@/components/admin/DeliveryStats';
import { SubscriptionStats } from '@/components/admin/SubscriptionStats';

export default function AdminAnalytics() {
    return (
        <DashboardLayout>
            <div className="space-y-8 font-helvetica">
                {/* Header */}
                <div className="flex items-center justify-between border-b-[3px] border-black pb-6">
                    <div>
                        <h1 className="text-4xl font-brand font-black uppercase tracking-tighter text-black italic">
                            Analytics <span className="text-gray-400 not-italic ml-2 text-2xl font-normal">/ PERFORMANCE</span>
                        </h1>
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mt-2">
                            Operational Throughput // System Efficiency: 98.4%
                        </p>
                    </div>
                </div>

                <div className="grid gap-8 lg:grid-cols-3">
                    <div className="lg:col-span-2">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-fit">
                            {[
                                { label: "Long-Form Videos Delivered", value: "47", period: "This Month" },
                                { label: "Short-Form Packages", value: "128", period: "This Month" },
                                { label: "Total Minutes Produced", value: "2,340", period: "This Month" },
                                { label: "Active Subscriptions", value: "34", period: "Current" },
                            ].map((stat) => (
                                <div
                                    key={stat.label}
                                    className="border-[3px] border-black bg-white p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] transition-all flex flex-col justify-center min-h-[200px]"
                                >
                                    <p className="text-[10px] font-black uppercase tracking-[0.1em] text-gray-500">{stat.label}</p>
                                    <p className="mt-4 text-5xl font-brand font-black text-black">{stat.value}</p>
                                    <p className="mt-2 text-[10px] uppercase font-bold text-gray-400">{stat.period}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div>
                        <SubscriptionStats />
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
