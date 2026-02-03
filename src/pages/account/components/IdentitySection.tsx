import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown } from 'lucide-react';
import ProfileCard from './shared/ProfileCard';
import SaveButton from './shared/SaveButton';

export default function IdentitySection() {
    const { user, profile, refreshProfile, signOut } = useAuth();
    const { toast } = useToast();

    const [displayName, setDisplayName] = useState('');
    const [companyName, setCompanyName] = useState('');
    const [timezone, setTimezone] = useState('America/New_York');
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState(false);
    const [advancedOpen, setAdvancedOpen] = useState(false);

    // Initialize form values when profile loads
    useEffect(() => {
        if (profile) {
            setDisplayName(profile.displayName || profile.fullName || '');
            setCompanyName(profile.companyName || '');
            setTimezone(profile.timezone || 'America/New_York');
        }
    }, [profile]);

    const handleSave = async () => {
        if (!user) return;

        try {
            setSaving(true);
            setSuccess(false);

            const { error } = await (supabase
                .from('profiles') as any)
                .update({
                    display_name: displayName || null,
                    company_name: companyName || null,
                    timezone: timezone,
                })
                .eq('user_id', user.id);

            if (error) throw error;

            setSuccess(true);
            toast({
                title: 'Success',
                description: 'Identity settings saved successfully',
            });

            await refreshProfile();

            setTimeout(() => setSuccess(false), 2000);
        } catch (error: any) {
            console.error('Error saving identity:', error);
            toast({
                title: 'Error',
                description: error.message || 'Failed to save identity settings',
                variant: 'destructive',
            });
        } finally {
            setSaving(false);
        }
    };

    const timezones = [
        'America/New_York',
        'America/Chicago',
        'America/Denver',
        'America/Los_Angeles',
        'America/Phoenix',
        'America/Anchorage',
        'Pacific/Honolulu',
        'Europe/London',
        'Europe/Paris',
        'Asia/Tokyo',
        'Australia/Sydney',
    ];

    return (
        <ProfileCard
            title="Identity & Workspace"
            description="Manage your account information and workspace settings"
        >
            <div className="space-y-5">
                {/* Display Name */}
                <div className="space-y-2">
                    <Label htmlFor="displayName" className="text-[10px] font-black uppercase tracking-widest text-gray-600">Display Name</Label>
                    <Input
                        id="displayName"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Your name"
                        className="border-2 border-black rounded-none h-12 focus:ring-0 focus:border-black"
                    />
                </div>

                {/* Company Name */}
                <div className="space-y-2">
                    <Label htmlFor="companyName" className="text-[10px] font-black uppercase tracking-widest text-gray-600">Company / Brand Name</Label>
                    <Input
                        id="companyName"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Your company or brand"
                        className="border-2 border-black rounded-none h-12 focus:ring-0 focus:border-black"
                    />
                </div>

                {/* Email (Read-only) */}
                <div className="space-y-2">
                    <Label htmlFor="email" className="text-[10px] font-black uppercase tracking-widest text-gray-600">Email</Label>
                    <Input
                        id="email"
                        value={user?.email || ''}
                        disabled
                        className="bg-gray-100 border-2 border-gray-300 rounded-none h-12 text-gray-500"
                    />
                    <p className="text-[9px] uppercase tracking-wider text-gray-400 font-medium">Email cannot be changed</p>
                </div>

                {/* Timezone */}
                <div className="space-y-2">
                    <Label htmlFor="timezone" className="text-[10px] font-black uppercase tracking-widest text-gray-600">Timezone</Label>
                    <Select value={timezone} onValueChange={setTimezone}>
                        <SelectTrigger className="border-2 border-black rounded-none h-12 focus:ring-0">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {timezones.map((tz) => (
                                <SelectItem key={tz} value={tz}>
                                    {tz.replace('_', ' ')}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {/* Role (Read-only) */}
                <div className="space-y-2">
                    <Label htmlFor="role" className="text-[10px] font-black uppercase tracking-widest text-gray-600">Role</Label>
                    <Input
                        id="role"
                        value={profile?.role || 'client'}
                        disabled
                        className="bg-gray-100 border-2 border-gray-300 rounded-none h-12 text-gray-500 capitalize"
                    />
                </div>

                {/* Advanced (Collapsible) */}
                <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
                    <CollapsibleTrigger className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-500 hover:text-black">
                        <ChevronDown className={`h-4 w-4 transition-transform ${advancedOpen ? 'rotate-180' : ''}`} />
                        Advanced
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-4 space-y-2">
                        <Label htmlFor="accountId" className="text-[10px] font-black uppercase tracking-widest text-gray-600">Account ID</Label>
                        <Input
                            id="accountId"
                            value={user?.id || ''}
                            disabled
                            className="bg-gray-100 border-2 border-gray-300 rounded-none h-12 text-gray-500 font-mono text-xs"
                        />
                        <p className="text-[9px] uppercase tracking-wider text-gray-400 font-medium">For support and debugging purposes</p>
                    </CollapsibleContent>
                </Collapsible>

                {/* Actions */}
                <div className="flex items-center justify-between pt-6 border-t-2 border-black/10">
                    <Button
                        variant="outline"
                        onClick={signOut}
                        className="border-2 border-black rounded-none h-12 px-6 font-black uppercase tracking-widest text-[10px] hover:bg-black hover:text-white transition-colors"
                    >
                        Sign Out
                    </Button>
                    <SaveButton
                        loading={saving}
                        success={success}
                        onClick={handleSave}
                    />
                </div>
            </div>
        </ProfileCard>
    );
}
