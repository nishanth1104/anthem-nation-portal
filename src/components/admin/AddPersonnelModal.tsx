
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, UserPlus, Shield, User } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface AddPersonnelModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialType?: 'customer' | 'editor';
    onSuccess?: () => void;
}

export function AddPersonnelModal({ open, onOpenChange, initialType = 'customer', onSuccess }: AddPersonnelModalProps) {
    const [loading, setLoading] = useState(false);
    const [type, setType] = useState<'customer' | 'editor'>(initialType);

    // Common fields
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [phone, setPhone] = useState('');

    // Customer fields
    const [companyName, setCompanyName] = useState('');
    const [plan, setPlan] = useState<'song' | 'tune' | 'anthem'>('song');

    // Editor fields
    const [fullName, setFullName] = useState('');
    const [editorRole, setEditorRole] = useState<'admin' | 'editor'>('editor');
    const [bandwidth, setBandwidth] = useState('5'); // clips per week

    const { toast } = useToast();

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            let userId: string | undefined;

            // 1. Sign up the user (Auth)
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email,
                password,
            });

            if (authError) {
                if (authError.message.toLowerCase().includes('already registered')) {
                    // User exists. Find their profile to update.
                    const { data: existingProfile, error: findError } = await supabase
                        .from('profiles')
                        .select('user_id')
                        .eq('email', email)
                        .single();

                    if (findError || !existingProfile) {
                        // Fallback: Try RPC to find 'zombie' user ID from auth.users
                        const { data: rpcId, error: rpcError } = await (supabase.rpc as any)('get_user_id_by_email', { email });

                        if (rpcError || !rpcId) {
                            throw new Error(`User already registered but profile not found. Cannot update permissions.`);
                        }
                        userId = rpcId;
                    } else {
                        userId = (existingProfile as any).user_id;
                    }

                    if (initialType === 'customer') {
                        toast({
                            title: 'Existing User Found',
                            description: 'Updating user to Customer role...',
                        });
                    } else {
                        toast({
                            title: 'Existing User Found',
                            description: 'Promoting user to Editor/Admin role...',
                        });
                    }
                } else {
                    throw authError; // Rethrow other auth errors
                }
            } else {
                if (!authData.user) throw new Error('User creation failed');
                userId = authData.user.id;
            }

            if (!userId) throw new Error('Could not resolve User ID');

            if (type === 'customer') {
                // 2. Create Account for Customer
                const { data: accData, error: accError } = await (supabase
                    .from('accounts' as any) as any)
                    .insert({
                        company_name: companyName,
                        email: email,
                        plan: plan
                    })
                    .select()
                    .single();

                if (accError) throw accError;
                if (!accData) throw new Error('Account creation failed');

                // 3. Create/Update Profile
                const { error: profError } = await (supabase
                    .from('profiles' as any) as any)
                    .upsert({
                        user_id: userId,
                        account_id: accData.id,
                        company_name: companyName,
                        role: 'client',
                        display_name: companyName,
                        full_name: companyName, // Ensure full_name is set for consistency
                        phone: phone,
                    }, { onConflict: 'user_id' });

                if (profError) throw profError;

                // 4. Create Subscription record (only if new account essentially, but we can do it safely)
                // If they already have one, we might duplicates. Let's check first or just insert.
                // Re-using same logic but maybe checking uniqueness if strictly needed. 
                // For now, simplicity: active subscription.
                const prices = { song: 500, tune: 1300, anthem: 2500 };
                const { error: subError } = await (supabase
                    .from('subscriptions' as any) as any)
                    .insert({
                        account_id: accData.id,
                        plan,
                        status: 'active',
                        current_period_start: new Date().toISOString(),
                        current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                        price_monthly: prices[plan],
                        provider: 'manual'
                    });

                if (subError) throw subError;

            } else {
                // Editor Creation: use account_id from an existing admin profile (no hardcoded email)
                const { data: adminRows, error: adminErr } = await (supabase
                    .from('profiles' as any) as any)
                    .select('account_id')
                    .eq('role', 'admin')
                    .limit(1);

                const finalAccId = adminRows?.[0]?.account_id;

                if (!finalAccId) {
                    throw new Error('No admin account found. Create an admin profile first, or add a user with role=admin.');
                }

                // Create/Update Editor Profile
                const { error: profError } = await (supabase
                    .from('profiles' as any) as any)
                    .upsert({
                        user_id: userId,
                        account_id: finalAccId,
                        full_name: fullName,
                        display_name: fullName,
                        role: editorRole,
                        clips_per_week: parseInt(bandwidth)
                    }, { onConflict: 'user_id' });

                if (profError) throw profError;
            }

            toast({
                title: 'Personnel Provisioned',
                description: `${email} has been added to the registry.`,
            });

            onSuccess?.();
            onOpenChange(false);
            resetForm();

        } catch (error: any) {
            toast({
                title: 'Provisioning Failed',
                description: error.message,
                variant: 'destructive',
            });
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setEmail('');
        setPassword('');
        setCompanyName('');
        setFullName('');
        setBandwidth('5');
        setPhone('');
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md bg-white border-[3px] border-black rounded-none shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] p-0 overflow-hidden font-helvetica">
                <DialogHeader className="p-6 bg-black text-white border-b-[3px] border-black">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 border-[2px] border-white flex items-center justify-center">
                            {type === 'customer' ? <User className="h-6 w-6" /> : <Shield className="h-6 w-6" />}
                        </div>
                        <DialogTitle className="text-2xl font-brand font-black uppercase italic tracking-tighter">
                            New {type === 'customer' ? 'Customer' : 'Staff'} Proxy
                        </DialogTitle>
                    </div>
                </DialogHeader>

                <form onSubmit={handleCreate} className="p-6 space-y-6">
                    {/* Toggle Selector */}
                    <div className="flex border-[2px] border-black p-1 bg-gray-50">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setType('customer')}
                            className={`flex-1 rounded-none font-black uppercase text-[10px] tracking-widest h-10 ${type === 'customer' ? 'bg-black text-white' : ''}`}
                        >
                            Customer
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setType('editor')}
                            className={`flex-1 rounded-none font-black uppercase text-[10px] tracking-widest h-10 ${type === 'editor' ? 'bg-black text-white' : ''}`}
                        >
                            Editor
                        </Button>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase tracking-widest">Authentication Email</Label>
                            <Input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="border-[2px] border-black rounded-none h-12 font-bold"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase tracking-widest">Initial Password</Label>
                            <Input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="border-[2px] border-black rounded-none h-12 font-bold"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase tracking-widest">Phone Number</Label>
                            <Input
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                className="border-[2px] border-black rounded-none h-12 font-bold"
                                placeholder="+1 (555) 000-0000"
                            />
                        </div>

                        {type === 'customer' ? (
                            <>
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase tracking-widest">Company / Client Name</Label>
                                    <Input
                                        value={companyName}
                                        onChange={(e) => setCompanyName(e.target.value)}
                                        className="border-[2px] border-black rounded-none h-12 font-bold"
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase tracking-widest">Service Tier</Label>
                                    <Select value={plan} onValueChange={(v: any) => setPlan(v)}>
                                        <SelectTrigger className="border-[2px] border-black rounded-none h-12 font-black uppercase text-xs tracking-widest">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-none border-[2px] border-black">
                                            <SelectItem value="song" className="font-bold uppercase text-xs">Song (Starter)</SelectItem>
                                            <SelectItem value="tune" className="font-bold uppercase text-xs">Tune (Pro)</SelectItem>
                                            <SelectItem value="anthem" className="font-bold uppercase text-xs">Anthem (Scale)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="space-y-2">
                                    <Label className="text-[10px] font-black uppercase tracking-widest">Full Name</Label>
                                    <Input
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        className="border-[2px] border-black rounded-none h-12 font-bold"
                                        required
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase tracking-widest">Role</Label>
                                        <Select value={editorRole} onValueChange={(v: any) => setEditorRole(v)}>
                                            <SelectTrigger className="border-[2px] border-black rounded-none h-12 font-black uppercase text-xs tracking-widest">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent className="rounded-none border-[2px] border-black">
                                                <SelectItem value="editor" className="font-bold uppercase text-xs">Editor</SelectItem>
                                                <SelectItem value="admin" className="font-bold uppercase text-xs">Admin</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase tracking-widest">Capacity (Clips/Wk)</Label>
                                        <Input
                                            type="number"
                                            value={bandwidth}
                                            onChange={(e) => setBandwidth(e.target.value)}
                                            className="border-[2px] border-black rounded-none h-12 font-bold"
                                            required
                                        />
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="pt-4">
                        <Button
                            type="submit"
                            disabled={loading}
                            className="w-full h-14 bg-black text-white hover:bg-gray-800 rounded-none shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] font-black uppercase text-xs tracking-[0.2em] transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                        >
                            {loading ? <Loader2 className="animate-spin h-5 w-5" /> : (
                                <div className="flex items-center gap-2">
                                    <UserPlus className="h-5 w-5" />
                                    Initialize User
                                </div>
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
