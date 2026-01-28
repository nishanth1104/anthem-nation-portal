import { Header } from '@/components/Header';

export default function Dashboard() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      
      <main className="flex-1">
        <div className="container py-12">
          <h1 className="text-2xl font-medium tracking-tight mb-2">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Content operations overview
          </p>

          <div className="border-t border-border mt-8 pt-8">
            {/* Empty state - dashboard content area */}
            <div className="border border-border p-8">
              <p className="text-sm text-muted-foreground">
                No active projects
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
