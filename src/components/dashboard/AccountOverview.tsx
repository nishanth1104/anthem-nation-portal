interface AccountOverviewProps {
  clientName: string;
  plan: string;
  weeklyClipAllowance: number;
  turnaroundPolicy: string;
}

export function AccountOverview({ 
  clientName, 
  plan, 
  weeklyClipAllowance, 
  turnaroundPolicy 
}: AccountOverviewProps) {
  return (
    <section>
      <h2 className="text-xs text-muted-foreground uppercase tracking-wider mb-6">
        Account Overview
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <p className="text-xs text-muted-foreground mb-1">Client name</p>
          <p className="text-sm">{clientName}</p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground mb-1">Current plan</p>
          <p className="text-sm">{plan}</p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground mb-1">Weekly clip allowance</p>
          <p className="text-sm">{weeklyClipAllowance} clips</p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground mb-1">Turnaround policy</p>
          <p className="text-sm">{turnaroundPolicy}</p>
        </div>
      </div>
    </section>
  );
}
