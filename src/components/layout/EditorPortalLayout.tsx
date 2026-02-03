
import { SidebarPortal } from './SidebarPortal';
import { TopBar } from './TopBar';

interface EditorPortalLayoutProps {
    children: React.ReactNode;
}

export function EditorPortalLayout({ children }: EditorPortalLayoutProps) {
    return (
        <div className="min-h-screen flex bg-zinc-50 font-helvetica whitespace-pre-wrap">
            <SidebarPortal className="hidden md:flex shrink-0 fixed inset-y-0 z-50" />

            <main className="flex-1 md:pl-64 flex flex-col min-w-0">
                {/* Reusing TopBar for search/notifs, but we might want to customize later */}
                <TopBar />

                <div className="flex-1 p-8 md:p-12 max-w-[1600px] mx-auto w-full">
                    {children}
                </div>
            </main>
        </div>
    );
}
