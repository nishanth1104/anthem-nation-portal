import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { updateProfile, updatePreferences } from '@/lib/profile';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2, User, Globe, Bell, Lock } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { cn } from '@/lib/utils';
import * as SwitchPrimitive from "@radix-ui/react-switch";

interface BrutalistSwitchProps {
    label: string;
    description?: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
}

function BrutalistSwitch({ label, description, checked, onCheckedChange }: BrutalistSwitchProps) {
    return (
        <div className="flex items-center justify-between border-[3px] border-black bg-white p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all hover:bg-gray-50/50">
            <div className="flex-1 pr-4">
                <span className="font-brand text-sm font-bold uppercase tracking-wide text-black block mb-1">
                    {label}
                </span>
                {description && (
                    <p className="font-helvetica text-xs text-black/60 leading-relaxed">
                        {description}
                    </p>
                )}
            </div>
            <SwitchPrimitive.Root
                checked={checked}
                onCheckedChange={onCheckedChange}
                className={cn(
                    "relative h-8 w-16 cursor-pointer border-[3px] border-black bg-white transition-colors data-[state=checked]:bg-black outline-none",
                )}
            >
                <SwitchPrimitive.Thumb
                    className={cn(
                        "block h-5 w-5 border-[2.5px] border-black bg-black transition-transform data-[state=checked]:translate-x-8 data-[state=checked]:bg-white data-[state=unchecked]:translate-x-0.5",
                    )}
                />
            </SwitchPrimitive.Root>
        </div>
    );
}

const TIMEZONES = [
    { value: 'America/New_York', label: 'EST (Eastern Standard Time)' },
    { value: 'America/Chicago', label: 'CST (Central Standard Time)' },
    { value: 'America/Denver', label: 'MST (Mountain Standard Time)' },
    { value: 'America/Los_Angeles', label: 'PST (Pacific Standard Time)' },
    { value: 'America/Phoenix', label: 'MST (Phoenix/No DST)' },
    { value: 'Europe/London', label: 'GMT (Greenwich Mean Time)' },
    { value: 'Europe/Paris', label: 'CET (Central European Time)' },
    { value: 'Asia/Tokyo', label: 'JST (Japan Standard Time)' },
];

export default function Settings() {
    const { user, profile, signOut, refreshProfile } = useAuth();
    const { toast } = useToast();
    const [saving, setSaving] = useState(false);

    // Form state
    const [displayName, setDisplayName] = useState('');
    const [companyName, setCompanyName] = useState('');
    const [timezone, setTimezone] = useState('America/New_York');
    const [emailNotifications, setEmailNotifications] = useState(true);
    const [marketingEmails, setMarketingEmails] = useState(false);
    const [weeklyDigest, setWeeklyDigest] = useState(true);

    useEffect(() => {
        if (profile) {
            setDisplayName(profile.displayName || '');
            setCompanyName(profile.companyName || '');
            setTimezone(profile.timezone || 'America/New_York');
            setEmailNotifications(profile.emailNotifications);
            setMarketingEmails(profile.marketingEmails);
            setWeeklyDigest(profile.weeklyDigest);
        }
    }, [profile]);

    const handleSave = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (!user) return;

        setSaving(true);
        try {
            await updateProfile(user.id, {
                displayName,
                companyName,
                timezone,
            } as any);

            await updatePreferences(user.id, {
                emailNotifications,
                marketingEmails,
                weeklyDigest,
            });

            await refreshProfile();

            toast({
                title: 'Operation Committed',
                description: 'Configuration updated on secure servers.',
            });
        } catch (error: any) {
            toast({
                title: 'Protocol Failure',
                description: error.message || 'Failed to update configuration',
                variant: 'destructive',
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <DashboardLayout>
            <div className="max-w-4xl pb-12 font-helvetica">
                {/* Header */}
                <header className="mb-12">
                    <div className="mb-4 flex items-center gap-2">
                        <span className="border-[2px] border-black bg-white px-2 py-1 font-brand text-[8px] font-bold uppercase tracking-[0.2em]">
                            System
                        </span>
                        <span className="font-brand text-[10px] font-bold uppercase tracking-widest text-black/40">
                            /
                        </span>
                        <span className="border-[2px] border-black bg-black px-2 py-1 font-brand text-[8px] font-bold uppercase tracking-[0.2em] text-white">
                            User Preferred
                        </span>
                    </div>
                    <div className="flex justify-between items-start">
                        <h1 className="font-brand text-4xl md:text-5xl lg:text-7xl font-black uppercase tracking-tight leading-[0.9]">
                            Operations
                            <br />
                            Configuration.
                        </h1>
                        <Button
                            variant="outline"
                            onClick={signOut}
                            className="rounded-none border-[3px] border-black font-bold uppercase tracking-widest text-[9px] h-10 px-6 hover:bg-black hover:text-white transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-2px] hover:translate-y-[-2px]"
                        >
                            Sign Out
                        </Button>
                    </div>
                    <div className="mt-8 h-[4px] w-32 bg-black" />
                </header>

                <form onSubmit={handleSave} className="space-y-16">
                    {/* Identity Section */}
                    <section id="identity" className="space-y-8">
                        <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 items-center justify-center border-[3px] border-black bg-black">
                                <User className="h-6 w-6 text-white" />
                            </div>
                            <h2 className="font-brand text-2xl font-bold uppercase tracking-tight">
                                Identity
                            </h2>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="border-[3px] border-black bg-white p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                                <label className="mb-3 block font-brand text-[10px] font-black uppercase tracking-[0.2em] text-black/50">
                                    Display Name
                                </label>
                                <input
                                    type="text"
                                    value={displayName}
                                    onChange={(e) => setDisplayName(e.target.value)}
                                    className="w-full border-[3px] border-black bg-white px-4 py-4 font-helvetica text-lg font-bold outline-none transition-all focus:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] placeholder:text-black/20"
                                    placeholder="Operator 01"
                                />
                            </div>
                            <div className="border-[3px] border-black bg-white p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                                <label className="mb-3 block font-brand text-[10px] font-black uppercase tracking-[0.2em] text-black/50">
                                    Company Name
                                </label>
                                <input
                                    type="text"
                                    value={companyName}
                                    onChange={(e) => setCompanyName(e.target.value)}
                                    className="w-full border-[3px] border-black bg-white px-4 py-4 font-helvetica text-lg font-bold outline-none transition-all focus:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] placeholder:text-black/20"
                                    placeholder="Anthem Division"
                                />
                            </div>
                        </div>
                    </section>

                    {/* Localization Section */}
                    <section id="localization" className="space-y-8">
                        <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 items-center justify-center border-[3px] border-black bg-black">
                                <Globe className="h-6 w-6 text-white" />
                            </div>
                            <h2 className="font-brand text-2xl font-bold uppercase tracking-tight">
                                Localization
                            </h2>
                        </div>
                        <div className="border-[3px] border-black bg-white p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                            <label className="mb-3 block font-brand text-[10px] font-black uppercase tracking-[0.2em] text-black/50">
                                Operational Timezone
                            </label>
                            <div className="relative">
                                <select
                                    value={timezone}
                                    onChange={(e) => setTimezone(e.target.value)}
                                    className="w-full appearance-none border-[3px] border-black bg-white px-6 py-4 pr-16 font-helvetica text-lg font-bold outline-none transition-all focus:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] cursor-pointer"
                                >
                                    {TIMEZONES.map((tz) => (
                                        <option key={tz.value} value={tz.value}>
                                            {tz.label}
                                        </option>
                                    ))}
                                </select>
                                <div className="pointer-events-none absolute right-0 top-0 flex h-full w-14 items-center justify-center border-l-[3px] border-black bg-black">
                                    <svg
                                        className="h-5 w-5 text-white"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="square"
                                            strokeLinejoin="miter"
                                            strokeWidth={4}
                                            d="M19 9l-7 7-7-7"
                                        />
                                    </svg>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Communications Section */}
                    <section id="communications" className="space-y-8">
                        <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 items-center justify-center border-[3px] border-black bg-black">
                                <Bell className="h-6 w-6 text-white" />
                            </div>
                            <h2 className="font-brand text-2xl font-bold uppercase tracking-tight">
                                Communications
                            </h2>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <BrutalistSwitch
                                label="Email Transmission"
                                description="Critical system alerts and mission-critical updates."
                                checked={emailNotifications}
                                onCheckedChange={setEmailNotifications}
                            />
                            <BrutalistSwitch
                                label="HQ Briefings"
                                description="Information on new capabilities and platform upgrades."
                                checked={marketingEmails}
                                onCheckedChange={setMarketingEmails}
                            />
                            <BrutalistSwitch
                                label="Performance Analytics"
                                description="Weekly synthesis of production throughput and quality."
                                checked={weeklyDigest}
                                onCheckedChange={setWeeklyDigest}
                            />
                        </div>
                    </section>

                    {/* Security Section */}
                    <section id="security" className="space-y-8">
                        <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 items-center justify-center border-[3px] border-black bg-black">
                                <Lock className="h-6 w-6 text-white" />
                            </div>
                            <h2 className="font-brand text-2xl font-bold uppercase tracking-tight">
                                Security
                            </h2>
                        </div>
                        <div className="space-y-6">
                            <div className="border-[3px] border-black bg-white p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                                <label className="mb-3 block font-brand text-[10px] font-black uppercase tracking-[0.2em] text-black/30">
                                    Authentication Identity
                                </label>
                                <input
                                    type="email"
                                    value={user?.email || ''}
                                    disabled
                                    className="w-full border-[3px] border-black bg-gray-100 px-4 py-4 font-helvetica text-lg font-bold text-black/40 cursor-not-allowed outline-none"
                                />
                                <p className="mt-3 text-[10px] font-bold uppercase tracking-widest text-black/40">
                                    Identity is fixed. For reassignment, contact HQ command.
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                className="w-full h-16 rounded-none border-[3px] border-black bg-white px-8 font-brand text-base font-bold uppercase tracking-[0.2em] transition-all hover:translate-x-[-4px] hover:translate-y-[-4px] hover:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]"
                            >
                                Reset Access Keys
                            </Button>
                        </div>
                    </section>

                    {/* Save Button */}
                    <button
                        type="submit"
                        disabled={saving}
                        className="group relative w-full border-[4px] border-black bg-black py-8 font-brand text-2xl font-black uppercase tracking-[0.3em] text-white transition-all hover:translate-x-[-6px] hover:translate-y-[-6px] hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] active:translate-x-0 active:translate-y-0 active:shadow-none disabled:opacity-50"
                    >
                        {saving ? (
                            <span className="flex items-center justify-center gap-6">
                                <Loader2 className="h-8 w-8 animate-spin" />
                                PROCESSING...
                            </span>
                        ) : (
                            <span className="flex items-center justify-center gap-4">
                                Commit Changes
                                <span className="transition-transform group-hover:translate-x-4">
                                    →
                                </span>
                            </span>
                        )}
                    </button>
                </form>
            </div>
        </DashboardLayout>
    );
}

