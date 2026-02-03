
import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Loader2, Search, Key, MoreVertical, Plus, UserPlus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { CustomerSubscriptionModal } from '@/components/admin/CustomerSubscriptionModal';
import { AddPersonnelModal } from '@/components/admin/AddPersonnelModal';

export default function AdminUsers() {
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [activeTab, setActiveTab] = useState("customers");
    const [sendingLink, setSendingLink] = useState<string | null>(null);
    const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [addModalOpen, setAddModalOpen] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        loadUsers();
    }, []);

    const loadUsers = async () => {
        setLoading(true);
        try {
            // Use RPC to get directory with auth.email included
            const { data, error } = await (supabase.rpc as any)('get_admin_directory');

            if (error) throw error;
            if (data) {
                // Map flat RPC result to match expected structure
                const mappedUsers = data.map((u: any) => ({
                    ...u,
                    accounts: {
                        plan: u.account_plan
                    }
                }));
                setUsers(mappedUsers);
            }
        } catch (error: any) {
            toast({ title: 'Error loading registry', description: error.message, variant: 'destructive' });
        } finally {
            setLoading(false);
        }
    };

    const handleSendMagicLink = async (e: React.MouseEvent, email: string) => {
        e.stopPropagation();
        if (!email) return;
        setSendingLink(email);
        try {
            const { error } = await supabase.auth.signInWithOtp({
                email,
                options: {
                    emailRedirectTo: `${window.location.origin}/auth/callback`,
                },
            });

            if (error) throw error;

            toast({
                title: 'Magic Link Dispatched',
                description: `Authentication key sent to ${email}`,
            });
        } catch (error: any) {
            toast({
                title: 'Dispatch Failed',
                description: error.message,
                variant: 'destructive',
            });
        } finally {
            setSendingLink(null);
        }
    };

    const handleRowClick = (user: any) => {
        if (activeTab === 'customers') {
            setSelectedCustomer(user);
            setModalOpen(true);
        }
    };

    const customers = users.filter(u => u.role !== 'admin' && u.role !== 'editor');
    const editors = users.filter(u => u.role === 'admin' || u.role === 'editor');

    const filteredList = (activeTab === 'customers' ? customers : editors).filter(u =>
        u.email?.toLowerCase().includes(search.toLowerCase()) ||
        u.display_name?.toLowerCase().includes(search.toLowerCase()) ||
        u.company_name?.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <DashboardLayout>
            <div className="space-y-8 font-helvetica">
                {/* Header */}
                <div className="flex items-center justify-between border-b-[3px] border-black pb-6">
                    <div>
                        <h1 className="text-4xl font-brand font-black uppercase tracking-tighter text-black italic">
                            Registry <span className="text-gray-400 not-italic ml-2 text-2xl font-normal">/ PERSONNEL</span>
                        </h1>
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mt-2">
                            Authorized Operators // Security Clearance: Level 4
                        </p>
                    </div>
                    <Button
                        onClick={() => setAddModalOpen(true)}
                        className="bg-black text-white hover:bg-black/90 rounded-none h-12 px-8 font-black uppercase text-[10px] tracking-widest shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                    >
                        <UserPlus className="w-4 h-4 mr-2" />
                        Add {activeTab === 'customers' ? 'Customer' : 'Editor'}
                    </Button>
                </div>

                <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                    <div className="flex items-center justify-between">
                        <TabsList className="bg-gray-100 rounded-none p-1 border-[2px] border-black h-12">
                            <TabsTrigger
                                value="editors"
                                className="rounded-none px-6 font-black uppercase text-[10px] tracking-widest data-[state=active]:bg-white data-[state=active]:shadow-none data-[state=active]:border-black h-full"
                            >
                                Editors
                            </TabsTrigger>
                            <TabsTrigger
                                value="customers"
                                className="rounded-none px-6 font-black uppercase text-[10px] tracking-widest data-[state=active]:bg-white data-[state=active]:shadow-none data-[state=active]:border-black h-full"
                            >
                                Customers
                            </TabsTrigger>
                        </TabsList>

                        <div className="relative max-w-xs w-full">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                                placeholder="Search registry..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-10 border-[2px] border-black rounded-none h-12 font-bold focus:ring-0 focus:border-black placeholder:text-gray-300"
                            />
                        </div>
                    </div>

                    <div className="bg-white border-[3px] border-black shadow-[12px_12px_0px_0px_rgba(0,0,0,1)]">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center h-64 gap-4">
                                <Loader2 className="animate-spin h-8 w-8 text-black" />
                                <span className="text-[10px] font-black uppercase tracking-widest">Accessing Registry...</span>
                            </div>
                        ) : filteredList.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-64 italic text-gray-400">
                                <span className="text-xs font-bold uppercase tracking-widest">No matching personnel found</span>
                            </div>
                        ) : (
                            <div className="divide-y-[2px] divide-gray-100">
                                {filteredList.map((u) => (
                                    <div
                                        key={u.id}
                                        className="flex items-center justify-between p-6 hover:bg-gray-50 transition-colors cursor-pointer"
                                        onClick={() => handleRowClick(u)}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="h-12 w-12 bg-black flex items-center justify-center border-[2px] border-black text-white font-black text-sm shrink-0 uppercase">
                                                {u.company_name?.substring(0, 2) || u.display_name?.substring(0, 2) || '??'}
                                            </div>
                                            <div className="min-w-0">
                                                <h3 className="font-brand font-black text-lg uppercase leading-tight italic truncate">
                                                    {u.company_name || u.display_name || 'Unknown'}
                                                </h3>
                                                <p className="text-xs text-gray-400 font-medium truncate">{u.email}</p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-6">
                                            {activeTab === 'customers' && (
                                                <Badge className={cn(
                                                    "rounded-none border-[2px] border-black font-black uppercase text-[9px] px-3 py-1 tracking-widest",
                                                    u.accounts?.plan === 'anthem' ? "bg-black text-white" :
                                                        u.accounts?.plan === 'tune' ? "bg-white text-black border-black" :
                                                            u.accounts?.plan === 'song' ? "bg-gray-100 text-black border-gray-400" :
                                                                "bg-gray-50 text-gray-400 border-gray-200"
                                                )}>
                                                    {(u.accounts?.plan || 'No Plan').toUpperCase()}
                                                </Badge>
                                            )}

                                            <Button
                                                variant="outline"
                                                onClick={(e) => handleSendMagicLink(e, u.email)}
                                                disabled={sendingLink === u.email}
                                                className="hidden md:flex rounded-none border-[2px] border-black bg-white px-6 font-black uppercase text-[10px] tracking-widest hover:bg-black hover:text-white transition-all h-10 gap-2"
                                            >
                                                {sendingLink === u.email ? <Loader2 className="animate-spin h-4 w-4" /> : <Key className="h-4 w-4" />}
                                                Magic Link
                                            </Button>

                                            <Button variant="ghost" size="icon" className="h-10 w-10 border-[2px] border-transparent hover:border-black rounded-none" onClick={(e) => e.stopPropagation()}>
                                                <MoreVertical className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </Tabs>
            </div>

            <CustomerSubscriptionModal
                customer={selectedCustomer}
                open={modalOpen}
                onOpenChange={setModalOpen}
            />

            <AddPersonnelModal
                open={addModalOpen}
                onOpenChange={setAddModalOpen}
                initialType={activeTab === 'customers' ? 'customer' : 'editor'}
                onSuccess={loadUsers}
            />
        </DashboardLayout>
    );
}
