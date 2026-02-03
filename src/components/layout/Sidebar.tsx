
import {
    LayoutGrid,
    Folder,
    Users,
    Bell,
    BarChart2,
    Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

interface SidebarProps extends React.HTMLAttributes<HTMLDivElement> { }

export function Sidebar({ className }: SidebarProps) {
    const navigate = useNavigate();
    const location = useLocation();
    const { profile } = useAuth();

    const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(`${path}/`);

    const navItems = [
        { label: 'Dashboard', icon: LayoutGrid, path: '/dashboard' },
        { label: 'Projects', icon: Folder, path: '/projects' },
        { label: 'Users', icon: Users, path: '/users' },
        { label: 'Alerts', icon: Bell, path: '/alerts' },
        { label: 'Analytics', icon: BarChart2, path: '/analytics' },
        { label: 'Settings', icon: Settings, path: '/settings' },
    ];

    return (
        <div className={cn("h-screen w-64 bg-white border-r border-gray-100 flex flex-col", className)}>
            <div className="flex flex-col h-full">
                {/* Header */}
                <div className="px-6 py-8 flex items-center gap-2">
                    <span className="text-xl font-bold tracking-tight font-brand italic text-gray-900">Anthem Agency</span>
                </div>

                {/* Nav Items */}
                <div className="flex-1 px-2 space-y-1">
                    {navItems.map((item) => (
                        <Button
                            key={item.path}
                            variant="ghost"
                            className={cn(
                                "w-full justify-start h-12 gap-3 transition-all rounded-none font-medium",
                                isActive(item.path)
                                    ? "bg-black text-white hover:bg-black hover:text-white"
                                    : "text-gray-500 hover:text-gray-900 hover:bg-gray-50"
                            )}
                            onClick={() => navigate(item.path)}
                        >
                            <item.icon className={cn("h-5 w-5", isActive(item.path) ? "text-white" : "text-gray-400")} />
                            {item.label}
                        </Button>
                    ))}
                </div>

                {/* Bottom Profile */}
                <div className="p-4 border-t border-gray-100">
                    <div className="flex items-center gap-3 px-2 py-2">
                        <div className="w-10 h-10 bg-black flex items-center justify-center font-bold text-white text-xs">
                            {profile?.role === 'admin' ? 'AA' : 'UP'}
                        </div>
                        <div className="flex flex-col">
                            <span className="text-sm font-bold text-gray-900 leading-tight">
                                {profile?.role === 'admin' ? 'Admin' : profile?.fullName || 'User'}
                            </span>
                            <span className="text-[10px] font-medium text-gray-400 uppercase tracking-wider">
                                {profile?.role === 'admin' ? 'Overseer' : 'Client'}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
