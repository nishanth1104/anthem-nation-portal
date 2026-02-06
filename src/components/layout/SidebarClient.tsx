
import {
    LayoutDashboard,
    Box,
    Layers,
    Settings,
    Receipt,
    CreditCard,
    Terminal,
    Shield,
    Calendar,
    Palette,
    TrendingUp,
    LayoutTemplate,
    Send
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

interface SidebarProps extends React.HTMLAttributes<HTMLDivElement> { }

export function SidebarClient({ className }: SidebarProps) {
    const navigate = useNavigate();
    const location = useLocation();
    const { profile } = useAuth();

    const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(`${path}/`);

    return (
        <div className={cn("h-screen w-64 bg-black text-white flex flex-col font-sans", className)}>
            <div className="flex flex-col h-full">
                <div className="px-6 py-10 flex items-center gap-2 border-b border-white/10 mb-6">
                    <span className="text-xl font-black tracking-tight text-white uppercase">Anthem Agency</span>
                </div>

                <ScrollArea className="flex-1 px-2">
                    <div className="space-y-1">
                        <p className="px-4 text-[9px] font-black uppercase text-white/40 tracking-widest mt-2 mb-2">Navigation</p>

                        <Button
                            variant="ghost"
                            className={cn(
                                "w-full justify-start h-12 gap-3 transition-all rounded-none font-black uppercase text-[10px] tracking-widest hover:bg-white hover:text-black",
                                isActive('/dashboard') ? "bg-white text-black" : "text-white/60"
                            )}
                            onClick={() => navigate('/dashboard')}
                        >
                            <LayoutDashboard className="h-4 w-4" />
                            Dashboard
                        </Button>

                        <Button
                            variant="ghost"
                            className={cn(
                                "w-full justify-start h-12 gap-3 transition-all rounded-none font-black uppercase text-[10px] tracking-widest hover:bg-white hover:text-black",
                                isActive('/projects') ? "bg-white text-black" : "text-white/60"
                            )}
                            onClick={() => navigate('/projects')}
                        >
                            <Box className="h-4 w-4" />
                            Projects
                        </Button>

                        <Button
                            variant="ghost"
                            className={cn(
                                "w-full justify-start text-gray-300 hover:text-white hover:bg-white/10",
                                isActive('/media') && "bg-white/10 text-white"
                            )}
                            onClick={() => navigate('/media')}
                        >
                            <Layers className="mr-2 h-4 w-4" />
                            Media
                        </Button>
                    </div>

                    <div className="space-y-1 mt-8">
                        <p className="px-4 text-xs font-semibold uppercase text-gray-400 mb-2">Features</p>
                        <Button
                            variant="ghost"
                            className={cn(
                                "w-full justify-start text-gray-300 hover:text-white hover:bg-white/10",
                                isActive('/calendar') && "bg-white/10 text-white"
                            )}
                            onClick={() => navigate('/calendar')}
                        >
                            <Calendar className="mr-2 h-4 w-4" />
                            Content Calendar
                        </Button>
                        <Button
                            variant="ghost"
                            className={cn(
                                "w-full justify-start text-gray-300 hover:text-white hover:bg-white/10",
                                isActive('/brand-kit') && "bg-white/10 text-white"
                            )}
                            onClick={() => navigate('/brand-kit')}
                        >
                            <Palette className="mr-2 h-4 w-4" />
                            Brand Kit
                        </Button>
                        <Button
                            variant="ghost"
                            className={cn(
                                "w-full justify-start text-gray-300 hover:text-white hover:bg-white/10",
                                isActive('/performance') && "bg-white/10 text-white"
                            )}
                            onClick={() => navigate('/performance')}
                        >
                            <TrendingUp className="mr-2 h-4 w-4" />
                            Performance
                        </Button>
                        <Button
                            variant="ghost"
                            className={cn(
                                "w-full justify-start text-gray-300 hover:text-white hover:bg-white/10",
                                isActive('/templates') && "bg-white/10 text-white"
                            )}
                            onClick={() => navigate('/templates')}
                        >
                            <LayoutTemplate className="mr-2 h-4 w-4" />
                            Templates
                        </Button>
                        <Button
                            variant="ghost"
                            className={cn(
                                "w-full justify-start text-gray-300 hover:text-white hover:bg-white/10",
                                isActive('/social-posts') && "bg-white/10 text-white"
                            )}
                            onClick={() => navigate('/social-posts')}
                        >
                            <Send className="mr-2 h-4 w-4" />
                            Social Posts
                        </Button>
                    </div>

                    <div className="space-y-1 mt-8">
                        <p className="px-4 text-xs font-semibold uppercase text-gray-400 mb-2">Billing</p>
                        <Button
                            variant="ghost"
                            className={cn(
                                "w-full justify-start text-gray-300 hover:text-white hover:bg-white/10",
                                (isActive('/billing/invoices') || isActive('/invoices')) && "bg-white/10 text-white"
                            )}
                            onClick={() => navigate('/billing/invoices')}
                        >
                            <Receipt className="mr-2 h-4 w-4" />
                            Invoices
                        </Button>
                        <Button
                            variant="ghost"
                            className={cn(
                                "w-full justify-start text-gray-300 hover:text-white hover:bg-white/10",
                                (isActive('/billing/subscription') || isActive('/subscription')) && "bg-white/10 text-white"
                            )}
                            onClick={() => navigate('/billing/subscription')}
                        >
                            <CreditCard className="mr-2 h-4 w-4" />
                            Subscription
                        </Button>
                    </div>
                    <div className="space-y-1 mt-8">
                        <p className="px-4 text-xs font-semibold uppercase text-gray-400 mb-2">Account</p>
                        <Button
                            variant="ghost"
                            className={cn(
                                "w-full justify-start text-gray-300 hover:text-white hover:bg-white/10",
                                isActive('/settings') && "bg-white/10 text-white"
                            )}
                            onClick={() => navigate('/settings')}
                        >
                            <Settings className="mr-2 h-4 w-4" />
                            Settings
                        </Button>
                    </div>

                    {profile?.role === 'editor' && (
                        <div className="space-y-1 mt-8">
                            <p className="px-4 text-xs font-semibold uppercase text-gray-400 mb-2">Editor Unit</p>
                            <Button
                                variant="ghost"
                                className={cn(
                                    "w-full justify-start text-gray-300 hover:text-white hover:bg-white/10",
                                    isActive('/editor') && "bg-white/10 text-white"
                                )}
                                onClick={() => navigate('/editor')}
                            >
                                <Terminal className="mr-2 h-4 w-4" />
                                Production
                            </Button>
                        </div>
                    )}

                    {profile?.role === 'admin' && (
                        <div className="space-y-1 mt-8 pb-12">
                            <p className="px-4 text-[9px] font-black uppercase text-white/40 tracking-widest mb-2">Management</p>
                            <Button
                                variant="ghost"
                                className={cn(
                                    "w-full justify-start h-12 gap-3 transition-all rounded-none font-black uppercase text-[10px] tracking-widest hover:bg-white hover:text-black",
                                    isActive('/admin') ? "bg-white text-black" : "text-white/60"
                                )}
                                onClick={() => {
                                    // Redirect to Admin Portal on Port 8081
                                    const protocol = window.location.protocol;
                                    const hostname = window.location.hostname;
                                    window.location.href = `${protocol}//${hostname}:8081/`;
                                }}
                            >
                                <Shield className="h-4 w-4" />
                                Administration
                            </Button>
                        </div>
                    )}
                </ScrollArea>

                {/* Bottom Profile Section */}
                <div className="p-4 border-t border-white/10 mt-auto">
                    <div 
                        className="flex items-center gap-3 px-2 py-3 cursor-pointer hover:bg-white/10 rounded transition-colors"
                        onClick={() => navigate('/account/profile')}
                    >
                        <div className="w-10 h-10 bg-white flex items-center justify-center font-black text-black text-xs shrink-0">
                            {profile?.fullName?.[0]?.toUpperCase() || profile?.email?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div className="flex flex-col min-w-0">
                            <span className="text-sm font-bold text-white leading-tight truncate">
                                {profile?.fullName || profile?.displayName || 'User'}
                            </span>
                            <span className="text-[9px] font-black text-white/40 uppercase tracking-widest">
                                {profile?.role || 'Client'}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
