interface PlanOverviewCardProps {
    plan: string;
    limit: string;
}

export function PlanOverviewCard({ plan, limit }: PlanOverviewCardProps) {
    return (
        <div className="bg-white border-2 border-black p-6 flex flex-col justify-between h-full min-h-[140px] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <div>
                <h3 className="text-[10px] font-black text-black uppercase tracking-widest mb-4">Plan Overview</h3>
                <div className="space-y-2">
                    <div className="flex justify-between text-[10px]">
                        <span className="text-gray-400 font-bold uppercase">Current Plan</span>
                        <span className="font-black italic uppercase">{plan}</span>
                    </div>
                    <div className="flex justify-between text-[10px]">
                        <span className="text-gray-400 font-bold uppercase">Weekly Clips</span>
                        <span className="font-black italic uppercase">{limit}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
