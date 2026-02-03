import React from "react";

const stats = [
    { label: "Videos Delivered", value: "47", period: "This Month" },
    { label: "Short-Form", value: "128", period: "This Month" },
    { label: "Minutes Produced", value: "2,340", period: "This Month" },
    { label: "Active Subs", value: "34", period: "Current" },
];

export function DeliveryStats() {
    return (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {stats.map((stat) => (
                <div
                    key={stat.label}
                    className="border-[2px] border-black bg-white p-4"
                >
                    <p className="text-[9px] font-black uppercase tracking-widest text-black/40">{stat.label}</p>
                    <p className="mt-2 text-3xl font-black text-black">{stat.value}</p>
                    <p className="mt-1 text-[9px] uppercase font-bold text-black/20 tracking-wider text-right">{stat.period}</p>
                </div>
            ))}
        </div>
    );
}
