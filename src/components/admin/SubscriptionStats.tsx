import React from "react";

const subscriptions = [
    { plan: "Starter", count: 8, percentage: 24, color: "bg-black/20" },
    { plan: "Pro", count: 18, percentage: 53, color: "bg-black" },
    { plan: "Enterprise", count: 8, percentage: 23, color: "bg-black/40" },
];

export function SubscriptionStats() {
    return (
        <div className="border-[2px] border-black bg-white">
            <div className="border-b-[2px] border-black px-4 py-3 bg-black">
                <h2 className="text-[10px] font-black uppercase tracking-widest text-white">Subscription Distribution</h2>
            </div>
            <div className="p-4">
                <div className="space-y-6">
                    {subscriptions.map((sub) => (
                        <div key={sub.plan}>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-black uppercase tracking-tight text-black">{sub.plan}</span>
                                <span className="text-[9px] font-black text-black/40 tracking-widest">{sub.count} USERS ({sub.percentage}%)</span>
                            </div>
                            <div className="h-4 border-[2px] border-black bg-gray-100 overflow-hidden">
                                <div
                                    className={`h-full ${sub.color}`}
                                    style={{ width: `${sub.percentage}%` }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
                <div className="mt-6 pt-4 border-t-[2px] border-black border-dashed">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-black uppercase text-black">Most Popular</span>
                        <span className="px-2 py-0.5 text-[10px] font-black bg-black text-white uppercase tracking-widest">PRO PLAN</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
