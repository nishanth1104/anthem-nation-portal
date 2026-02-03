import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader2, Search, Key, User as UserIcon, CreditCard } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export function UserRegistry() {
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [sendingLink, setSendingLink] = useState<string | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        loadUsers();
    }, []);

    const loadUsers = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            if (data) {
                setUsers(data);
            }
        } catch (error: any) {
            toast({ title: 'Error loading registry', description: error.message, variant: 'destructive' });
        } finally {
            setLoading(false);
        }
    };

    const handleSendMagicLink = async (email: string) => {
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

    const filteredUsers = users.filter(u =>
        u.email?.toLowerCase().includes(search.toLowerCase()) ||
        u.display_name?.toLowerCase().includes(search.toLowerCase()) ||
        u.company_name?.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <Card className="border-[2px] border-black rounded-none bg-white overflow-hidden shadow-none">
            <div className="p-6 border-b-[2px] border-black bg-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h3 className="text-xl font-black uppercase tracking-tight shrink-0 text-black">Operator Registry</h3>
                <div className="relative flex-1 max-w-md w-full">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-black/40" />
                    <Input
                        placeholder="Search by name, email, or cell..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-10 border-[2px] border-black rounded-none h-10 font-bold focus:ring-0 focus:border-black"
                    />
                </div>
            </div>

            <div className="overflow-x-auto min-h-[400px]">
                <Table>
                    <TableHeader className="bg-black">
                        <TableRow className="border-b-[2px] border-black hover:bg-black">
                            <TableHead className="text-white font-black uppercase tracking-widest text-[9px] h-12">Operator Identity</TableHead>
                            <TableHead className="text-white font-black uppercase tracking-widest text-[9px] h-12">Registry Email</TableHead>
                            <TableHead className="text-white font-black uppercase tracking-widest text-[9px] h-12">Operational Role</TableHead>
                            <TableHead className="text-white font-black uppercase tracking-widest text-[9px] h-12">Production Cell</TableHead>
                            <TableHead className="text-white font-black uppercase tracking-widest text-[9px] h-12 text-right px-6">Direct Access</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={5} className="h-64 text-center">
                                    <div className="flex flex-col items-center gap-4">
                                        <Loader2 className="animate-spin h-8 w-8 text-black" />
                                        <span className="font-brand font-bold uppercase tracking-widest text-xs">Querying Database...</span>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : filteredUsers.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="h-64 text-center">
                                    <span className="text-black/40 font-brand font-bold uppercase tracking-widest">No matching operators found in registry.</span>
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredUsers.map((u) => (
                                <TableRow key={u.id} className="border-b-[2px] border-black/10 hover:bg-gray-50/50 transition-colors">
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <div className="h-8 w-8 bg-black flex items-center justify-center border-[2px] border-black shrink-0">
                                                <UserIcon className="h-4 w-4 text-white" />
                                            </div>
                                            <span className="font-bold text-sm">{u.display_name || 'Unknown Operator'}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-mono text-xs text-black/60">{u.email}</TableCell>
                                    <TableCell>
                                        <Badge className={cn(
                                            "rounded-none border-[2px] border-black font-bold uppercase text-[9px]",
                                            u.role === 'admin' ? "bg-black text-white" : "bg-white text-black"
                                        )}>
                                            {u.role || 'client'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span className="text-[10px] font-black uppercase text-black/40 tracking-widest">{u.company_name || 'Unassigned Cell'}</span>
                                            {u.role === 'editor' && (
                                                <span className="text-[10px] font-black text-black uppercase mt-1">Capacity: {u.clips_per_week || 0} Clips/Wk</span>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right px-6">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleSendMagicLink(u.email)}
                                            disabled={sendingLink === u.email}
                                            className="rounded-none border-[2px] border-black bg-white px-4 font-black uppercase text-[10px] hover:bg-black hover:text-white transition-all tracking-widest"
                                        >
                                            {sendingLink === u.email ? <Loader2 className="animate-spin h-3 w-3" /> : <Key className="h-3 w-3 mr-1" />} Dispatch Link
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </Card>
    );
}
