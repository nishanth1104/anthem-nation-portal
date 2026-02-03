import { TopNav } from './TopNav';

interface AppShellProps {
    children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
    return (
        <div className="min-h-screen bg-white">
            <TopNav />
            <main className="pt-16 max-w-4xl mx-auto px-4 pb-20">
                {children}
            </main>
        </div>
    );
}
