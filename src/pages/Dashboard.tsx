import { Header } from '@/components/Header';
import { AccountOverview } from '@/components/dashboard/AccountOverview';
import { ContentIngestion } from '@/components/dashboard/ContentIngestion';
import { ActiveContent, Asset } from '@/components/dashboard/ActiveContent';

export default function Dashboard() {
  // Mock client data - would come from database in production
  const clientData = {
    name: 'Acme Productions',
    plan: 'Anthem',
    weeklyClipAllowance: 12,
    turnaroundPolicy: 'Standard 7 days',
  };

  const activeAssets: Asset[] = [
    { id: '1', name: 'Q1 Campaign Intro', type: 'Video', status: 'Editing', lastUpdated: '2025-01-27' },
    { id: '2', name: 'Product Launch Teaser', type: 'Video', status: 'Submitted', lastUpdated: '2025-01-28' },
    { id: '3', name: 'Social Reel Pack', type: 'Clips', status: 'Delivered', lastUpdated: '2025-01-25' },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      
      <main className="flex-1">
        <div className="container py-12">
          <h1 className="text-2xl font-medium tracking-tight mb-2">Dashboard</h1>
          <p className="text-sm text-muted-foreground mb-12">
            Client portal
          </p>

          {/* Section 1: Account Overview */}
          <AccountOverview 
            clientName={clientData.name}
            plan={clientData.plan}
            weeklyClipAllowance={clientData.weeklyClipAllowance}
            turnaroundPolicy={clientData.turnaroundPolicy}
          />

          {/* Divider */}
          <div className="border-t border-border my-12" />

          {/* Section 2: Content Ingestion */}
          <ContentIngestion />

          {/* Divider */}
          <div className="border-t border-border my-12" />

          {/* Section 3: Active Content */}
          <ActiveContent assets={activeAssets} />
        </div>
      </main>
    </div>
  );
}
