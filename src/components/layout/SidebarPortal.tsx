
import {
    Folder,
    Inbox,
    Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

interface SidebarProps extends React.HTMLAttributes<HTMLDivElement> { }

export function SidebarPortal({ className }: SidebarProps) {
    const navigate = useNavigate();
    const location = useLocation();
    const { profile } = useAuth();

    const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(`${path}/`);

    const navItems = [
        { label: 'Projects', icon: Folder, path: '/editor/projects' },
        { label: 'Inbox', icon: Inbox, path: '/editor/inbox' },
    ];

    return (
        <div className={cn("h-screen w-64 bg-white border-r border-gray-100 flex flex-col font-helvetica", className)}>
            <div className="flex flex-col h-full">
                {/* Header */}
                <div className="px-6 py-10 flex items-center gap-2 border-b border-black/10">
                    <span className="text-xl font-black tracking-tight text-black uppercase">Anthem Agency</span>
                </div>

                {/* Nav Items */}
                <div className="flex-1 px-2 py-6 space-y-1">
                    {navItems.map((item) => (
                        <Button
                            key={item.path}
                            variant="ghost"
                            className={cn(
                                "w-full justify-start h-12 gap-3 transition-all rounded-none font-bold uppercase text-[10px] tracking-widest",
                                isActive(item.path)
                                    ? "bg-black text-white hover:bg-black hover:text-white"
                                    : "text-gray-500 hover:text-gray-900 hover:bg-gray-50"
                            )}
                            onClick={() => navigate(item.path)}
                        >
                            <item.icon className={cn("h-4 w-4", isActive(item.path) ? "text-white" : "text-gray-400")} />
                            {item.label}
                        </Button>
                    ))}

                    {/* Settings separated */}
                    <div className="pt-4 mt-4 border-t border-gray-100">
                        <Button
                            variant="ghost"
                            className={cn(
                                "w-full justify-start h-12 gap-3 transition-all rounded-none font-bold uppercase text-[10px] tracking-widest",
                                isActive('/editor/settings')
                                    ? "bg-black text-white hover:bg-black hover:text-white"
                                    : "text-gray-500 hover:text-gray-900 hover:bg-gray-50"
                            )}
                            onClick={() => navigate('/editor/settings')}
                        >
                            <Settings className={cn("h-4 w-4", isActive('/editor/settings') ? "text-white" : "text-gray-400")} />
                            Settings
                        </Button>
                    </div>
                </div>

                {/* Bottom Profile */}
                <div className="p-4 border-t border-gray-100">
                    <div className="flex items-center gap-3 px-2 py-2">
                        <div className="w-10 h-10 bg-black flex items-center justify-center text-white font-bold text-xs uppercase">
                            Editor
                        </div>
                        <div className="flex flex-col">
                            <span className="text-sm font-bold text-gray-900 leading-tight truncate max-w-[140px]">
                                {profile?.fullName || 'Editor'}
                            </span>
                            <span className="text-[10px] font-black text-black/40 uppercase tracking-widest">
                                Production Unit
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
