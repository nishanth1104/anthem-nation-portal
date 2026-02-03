
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, LogOut } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface IdentityCardProps {
    account: any; // Account is less relevant for Identity now, but kept for compatibility
    onUpdate: () => void;
}

export function IdentityCard({ account, onUpdate }: IdentityCardProps) {
    const { user, profile, signOut, refreshProfile } = useAuth();
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [fullName, setFullName] = useState('');

    useEffect(() => {
        if (profile?.full_name) {
            setFullName(profile.full_name);
        }
    }, [profile]);

    const handleSave = async () => {
        if (!user) return;
        try {
            setLoading(true);

            const { error } = await supabase
                .from('profiles')
                .update({ full_name: fullName })
                .eq('id', user.id);

            if (error) throw error;

            toast({ title: "Success", description: "Profile updated successfully" });
            await refreshProfile();
            onUpdate();
        } catch (error: any) {
            console.error(error);
            toast({ title: "Error", description: error.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Identity</CardTitle>
                <CardDescription>Manage your personal profile</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid gap-2">
                    <Label>Email</Label>
                    <Input value={user?.email || ''} disabled className="bg-muted" />
                </div>
                <div className="grid gap-2">
                    <Label>Full Name</Label>
                    <Input
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your Name"
                    />
                </div>
                <div className="text-xs text-muted-foreground mt-2">
                    User ID: <span className="font-mono">{user?.id}</span> <br />
                    Last login: {user?.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString() : 'N/A'}
                </div>
            </CardContent>
            <CardFooter className="flex justify-between">
                <Button variant="outline" onClick={() => signOut()} className="text-destructive hover:text-destructive">
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                </Button>
                <Button onClick={handleSave} disabled={loading}>
                    {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Save Changes
                </Button>
            </CardFooter>
        </Card>
    );
}
