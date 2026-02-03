import { SidebarClient } from './SidebarClient';
import { SidebarEditor } from './SidebarEditor';
import { TopBar } from './TopBar';
import { RushBanner } from '@/components/RushBanner';

interface DashboardLayoutProps {
    children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
    const isStaffPortal = window.location.port === '8081';

    return (
        <div className="min-h-screen flex bg-white whitespace-pre-wrap">
            {isStaffPortal ? (
                <SidebarEditor className="hidden md:flex shrink-0 fixed inset-y-0" />
            ) : (
                <SidebarClient className="hidden md:flex shrink-0 fixed inset-y-0" />
            )}
            <main className="flex-1 md:pl-64 flex flex-col min-w-0">
                <TopBar />
                {!isStaffPortal && <RushBanner />}
                <div className="container py-8 px-8 max-w-7xl mx-auto">
                    {children}
                </div>
            </main>
        </div>
    );
}
