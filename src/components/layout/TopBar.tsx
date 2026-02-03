import { useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Bell, Search, Menu, LayoutDashboard, Box, Layers, Receipt, CreditCard, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { formatNotificationTime } from '@/hooks/useNotifications';

const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/projects', label: 'Projects', icon: Box },
    { path: '/media', label: 'Media', icon: Layers },
];
const billingItems = [
    { path: '/billing/invoices', label: 'Invoices', icon: Receipt },
    { path: '/billing/subscription', label: 'Subscription', icon: CreditCard },
];
const accountItems = [
    { path: '/settings', label: 'Settings', icon: Settings },
];

export function TopBar() {
    const [open, setOpen] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const { profile, notifications, unreadNotificationCount, markNotificationsAsRead } = useAuth();

    const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(`${path}/`);
    const isAdminOrEditor = profile?.role === 'admin' || profile?.role === 'editor';

    const handleNav = (path: string) => {
        navigate(path);
        setOpen(false);
    };

    const recentNotifications = useMemo(() => notifications.slice(0, 8), [notifications]);

    const handleOpenNotification = async (n: { id: string; metadata: Record<string, unknown> }) => {
        try {
            await markNotificationsAsRead([n.id]);
        } catch {
            // Non-blocking: navigation still proceeds
        }

        const projectId = typeof n.metadata?.projectId === 'string' ? (n.metadata.projectId as string) : null;
        if (projectId) {
            navigate(`/projects/${projectId}`);
            return;
        }

        navigate('/alerts');
    };

    return (
        <div className="h-16 border-b border-black/10 bg-white px-4 md:px-8 flex items-center justify-between sticky top-0 z-10 w-full font-sans">
            <div className="flex items-center gap-3">
                <Sheet open={open} onOpenChange={setOpen}>
                    <SheetTrigger asChild>
                        <Button variant="ghost" size="icon" className="md:hidden shrink-0">
                            <Menu className="h-5 w-5" />
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="w-64 p-0">
                        <SheetHeader className="p-4 border-b">
                            <SheetTitle className="text-left">Menu</SheetTitle>
                        </SheetHeader>
                        <nav className="py-4">
                            <p className="px-4 text-xs font-semibold uppercase text-muted-foreground mb-2">Activity</p>
                            {navItems.map(({ path, label, icon: Icon }) => (
                                <Button
                                    key={path}
                                    variant="ghost"
                                    className={cn("w-full justify-start", isActive(path) && "bg-muted")}
                                    onClick={() => handleNav(path)}
                                >
                                    <Icon className="mr-2 h-4 w-4" />
                                    {label}
                                </Button>
                            ))}
                            <p className="px-4 text-xs font-semibold uppercase text-muted-foreground mt-6 mb-2">Billing</p>
                            {billingItems.map(({ path, label, icon: Icon }) => (
                                <Button
                                    key={path}
                                    variant="ghost"
                                    className={cn("w-full justify-start", isActive(path) && "bg-muted")}
                                    onClick={() => handleNav(path)}
                                >
                                    <Icon className="mr-2 h-4 w-4" />
                                    {label}
                                </Button>
                            ))}
                            <p className="px-4 text-xs font-semibold uppercase text-muted-foreground mt-6 mb-2">Account</p>
                            {accountItems.map(({ path, label, icon: Icon }) => (
                                <Button
                                    key={path}
                                    variant="ghost"
                                    className={cn("w-full justify-start", isActive(path) && "bg-muted")}
                                    onClick={() => handleNav(path)}
                                >
                                    <Icon className="mr-2 h-4 w-4" />
                                    {label}
                                </Button>
                            ))}
                        </nav>
                    </SheetContent>
                </Sheet>
                <div className="md:hidden">
                    {/* Placeholder for mobile gap if needed */}
                </div>
            </div>

            <div className="flex items-center gap-6 text-sm">
                {/* Usage Summary - Hidden for Admins/Editors */}
                {!isAdminOrEditor && (
                    <div className="flex items-center gap-6 mr-4 text-black text-[9px] font-black uppercase tracking-widest">
                        <span>Min: 42 / 120</span>
                        <span>Clips: 8 / 10</span>
                    </div>
                )}

                {/* Icons */}
                <div className="flex items-center gap-4 text-black/40">
                    <Search className="w-4 h-4 cursor-pointer hover:text-black" />
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button className="relative text-black/40 hover:text-black" aria-label="Notifications">
                                <Bell className="w-4 h-4" />
                                {unreadNotificationCount > 0 && (
                                    <span className="absolute -top-2 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-black text-white text-[10px] font-black flex items-center justify-center">
                                        {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                                    </span>
                                )}
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-[360px] p-0">
                            <div className="flex items-center justify-between px-3 py-2">
                                <DropdownMenuLabel className="p-0 text-xs font-black uppercase tracking-widest text-gray-500">
                                    Notifications
                                </DropdownMenuLabel>
                                <button
                                    className="text-[10px] font-black uppercase tracking-widest text-gray-500 hover:text-black"
                                    onClick={() => markNotificationsAsRead()}
                                >
                                    Mark all read
                                </button>
                            </div>
                            <DropdownMenuSeparator className="my-0" />

                            {recentNotifications.length === 0 ? (
                                <div className="px-3 py-6 text-center text-xs text-gray-500">
                                    No notifications yet.
                                </div>
                            ) : (
                                <ScrollArea className="h-[320px]">
                                    <div className="p-1">
                                        {recentNotifications.map((n) => (
                                            <DropdownMenuItem
                                                key={n.id}
                                                onClick={() => handleOpenNotification({ id: n.id, metadata: n.metadata })}
                                                className={cn(
                                                    "flex flex-col items-start gap-1 rounded-md px-3 py-2 cursor-pointer",
                                                    !n.readAt && "bg-gray-50"
                                                )}
                                            >
                                                <div className="flex w-full items-center justify-between gap-3">
                                                    <span className="text-sm font-semibold text-black line-clamp-1">
                                                        {n.title}
                                                    </span>
                                                    <span className="shrink-0 text-[10px] font-bold text-gray-400">
                                                        {formatNotificationTime(n.createdAt)}
                                                    </span>
                                                </div>
                                                {n.message && (
                                                    <span className="text-xs text-gray-600 line-clamp-2">
                                                        {n.message}
                                                    </span>
                                                )}
                                            </DropdownMenuItem>
                                        ))}
                                    </div>
                                </ScrollArea>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                {/* Avatar - Links to Profile */}
                <div 
                    className="w-8 h-8 rounded-none border-[2px] border-black bg-black flex items-center justify-center overflow-hidden cursor-pointer hover:bg-gray-800 transition-colors"
                    onClick={() => navigate('/account/profile')}
                    title="View Profile"
                >
                    <span className="text-[10px] font-black text-white">{profile?.fullName?.[0] || profile?.email?.[0]?.toUpperCase() || 'U'}</span>
                </div>
            </div>
        </div>
    );
}
