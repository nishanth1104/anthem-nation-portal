
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from "@/hooks/use-toast";
import { ChevronLeft, ChevronRight, Check, AlertTriangle, XCircle, Upload, Clock, Zap, TrendingUp, Target, Users, Megaphone, DollarSign, Palette, Video, Calendar, Phone, FileText, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { calculateOverageEstimate, PLATFORM_CONFIG, FORMAT_LABELS, validateDriveUrl, type PlatformKey } from '@/lib/pricingUtils';
import { 
    Project, ContentType, Frequency, PrimaryFormat, PrimaryGoal, HookStyle,
    TurnaroundSLA, DeliveryFormat, PrimaryOutcome, CreativeControlLevel, 
    ProjectReference, CommunicationPreference 
} from '@/lib/types';

interface CreateProjectModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    currentPlan?: 'song' | 'tune' | 'anthem';
}

// Plan Limits & Logic
const PLAN_LIMITS = {
    song: { minutes: 30 },
    tune: { minutes: 30 },
    anthem: { minutes: 60 }
};

// Turnaround SLA Config
const TURNAROUND_CONFIG: Record<TurnaroundSLA, { label: string; description: string; priceModifier: number; priorityBoost: number; delayDays: number }> = {
    same_day: { label: 'Same-Day', description: 'Premium, limited slots', priceModifier: 2.0, priorityBoost: 100, delayDays: 0 },
    '24_48h': { label: '24-48 Hours', description: 'Standard rush delivery', priceModifier: 1.5, priorityBoost: 50, delayDays: 1 },
    '3_5_days': { label: '3-5 Business Days', description: 'Default turnaround', priceModifier: 1.0, priorityBoost: 0, delayDays: 3 },
    custom: { label: 'Custom Date', description: 'Enterprise only', priceModifier: 1.0, priorityBoost: 0, delayDays: 0 }
};

// Delivery Format Config
const DELIVERY_FORMAT_CONFIG: Record<DeliveryFormat, { label: string; description: string; icon: string }> = {
    vertical_9_16: { label: 'Vertical (9:16)', description: 'TikTok, Reels, Shorts', icon: '📱' },
    square_1_1: { label: 'Square (1:1)', description: 'Instagram Feed, LinkedIn', icon: '⬜' },
    landscape_16_9: { label: 'Landscape (16:9)', description: 'YouTube, Web', icon: '🖥️' },
    multi_format: { label: 'Multi-Format Pack', description: 'Auto-exports all sizes', icon: '📦' },
    platform_native: { label: 'Platform-Native', description: 'Optimized per platform', icon: '✨' }
};

// Primary Outcome Config with auto-fill recommendations
const OUTCOME_CONFIG: Record<PrimaryOutcome, { 
    label: string; 
    icon: typeof TrendingUp;
    recommendedLength: string;
    captionStyle: string;
    hookIntensity: 'low' | 'medium' | 'high';
    ctaType: string;
    postingCadence: string;
}> = {
    growth: { 
        label: 'Growth', 
        icon: TrendingUp,
        recommendedLength: '15-30s shorts',
        captionStyle: 'Hook-first, value-driven',
        hookIntensity: 'high',
        ctaType: 'Follow for more',
        postingCadence: '1-2x daily'
    },
    conversion: { 
        label: 'Conversion', 
        icon: Target,
        recommendedLength: '30-60s with CTA',
        captionStyle: 'Problem-solution-CTA',
        hookIntensity: 'medium',
        ctaType: 'Book a call / Buy now',
        postingCadence: '3-5x weekly'
    },
    retention: { 
        label: 'Retention', 
        icon: Users,
        recommendedLength: '60-90s deep dives',
        captionStyle: 'Storytelling, series-based',
        hookIntensity: 'low',
        ctaType: 'Save this / Share',
        postingCadence: '3x weekly'
    },
    authority: { 
        label: 'Authority', 
        icon: Megaphone,
        recommendedLength: '45-90s thought leadership',
        captionStyle: 'Bold opinions, data-backed',
        hookIntensity: 'medium',
        ctaType: 'Comment your take',
        postingCadence: '3-4x weekly'
    },
    announcement: { 
        label: 'Announcement', 
        icon: Zap,
        recommendedLength: '15-45s punchy',
        captionStyle: 'News-style, urgency',
        hookIntensity: 'high',
        ctaType: 'Link in bio / Learn more',
        postingCadence: 'Event-based'
    },
    monetization: { 
        label: 'Monetization', 
        icon: DollarSign,
        recommendedLength: '30-60s with proof',
        captionStyle: 'Results-focused, testimonial',
        hookIntensity: 'high',
        ctaType: 'DM "START" / Link in bio',
        postingCadence: '5-7x weekly'
    }
};

// Creative Control Levels
const CREATIVE_CONTROL_LABELS: Record<CreativeControlLevel, { label: string; description: string }> = {
    brand_strict: { label: 'Follow Brand Strictly', description: 'Exact brand guidelines, minimal deviation' },
    balanced: { label: 'Balanced', description: 'Brand-aligned with creative suggestions' },
    creative_freedom: { label: 'Creative Freedom', description: 'Trust the editor\'s creative instincts' },
    experimental: { label: 'Experimental / Viral-First', description: 'Push boundaries, prioritize engagement' }
};

// Communication Preference Config
const COMMUNICATION_CONFIG: Record<CommunicationPreference, { label: string; description: string }> = {
    no_comm_unless_blocked: { label: 'No Communication Unless Blocked', description: 'Only reach out if project is stuck' },
    platform_comments: { label: 'Platform Comments Only', description: 'Async feedback via project dashboard' },
    slack_discord: { label: 'Slack/Discord', description: 'Enterprise real-time channel' },
    email_summary: { label: 'Email Summary Only', description: 'Weekly digest of progress' }
};

// Reference types
const REFERENCE_TYPES = [
    { key: 'visual_style', label: 'Visual Style', placeholder: 'Link to a video with the look/feel you want' },
    { key: 'pacing', label: 'Pacing Reference', placeholder: 'Link showing the rhythm/speed you prefer' },
    { key: 'energy', label: 'Energy Reference', placeholder: 'Link showing the vibe/tone you\'re going for' },
    { key: 'do_not_do', label: 'Do NOT Do This', placeholder: 'Link to what you want to avoid' }
] as const;

// Kickoff call pricing
const KICKOFF_CALL_FEE = 75;
const KICKOFF_CALL_DELAY_HOURS = 24;

export function CreateProjectModal({ open, onOpenChange, currentPlan = 'tune' }: CreateProjectModalProps) {
    const navigate = useNavigate();
    const { toast } = useToast();
    const { profile } = useAuth();
    const [step, setStep] = useState(0);
    
    // Trial mode gate: track projects, subscription, and account plan (fallback when mock only updates accounts)
    const [projectsCount, setProjectsCount] = useState<number | null>(null);
    const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
    const [accountPlan, setAccountPlan] = useState<string | null>(null);
    const [gateLoading, setGateLoading] = useState(true);

    const PAID_PLANS = ['song', 'tune', 'anthem'] as const;
    const isOnPaidTier = subscriptionStatus === 'active' || (accountPlan != null && PAID_PLANS.includes(accountPlan as any));

    // Check if user can create projects (1 free trial project allowed, or unlimited when on paid tier)
    const canCreateProject = useMemo(() => {
        if (isOnPaidTier) return true;
        if (projectsCount === null) return false; // Still loading
        return projectsCount === 0; // Allow 1 free trial project
    }, [isOnPaidTier, projectsCount]);

    // Fetch project count, subscription status, and account plan (fallback so mock-updated tier unlocks modal)
    useEffect(() => {
        async function checkGate() {
            if (!profile?.accountId || !open) return;

            setGateLoading(true);
            try {
                const [countRes, subRes, accountRes] = await Promise.all([
                    supabase.from('projects').select('*', { count: 'exact', head: true }).eq('account_id', profile.accountId),
                    supabase.from('subscriptions').select('status').eq('account_id', profile.accountId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
                    supabase.from('accounts').select('plan').eq('id', profile.accountId).maybeSingle(),
                ]);

                if (!countRes.error) setProjectsCount(countRes.count ?? 0);
                if (!subRes.error && subRes.data) setSubscriptionStatus(subRes.data.status);
                else setSubscriptionStatus(null);
                if (!accountRes.error && accountRes.data?.plan) setAccountPlan(accountRes.data.plan);
                else setAccountPlan(null);
            } catch (err) {
                console.error('Gate check error:', err);
            } finally {
                setGateLoading(false);
            }
        }

        checkGate();
    }, [profile?.accountId, open]);

    // --- State ---

    // Step 1: Context & Goals
    const [projectName, setProjectName] = useState('');
    const [primaryFormat, setPrimaryFormat] = useState<PrimaryFormat | ''>('');
    const [contentType, setContentType] = useState<ContentType | ''>('');
    const [frequency, setFrequency] = useState<Frequency | ''>('');
    const [topic, setTopic] = useState('');
    const [primaryGoal, setPrimaryGoal] = useState<PrimaryGoal | ''>('');
    const [audience, setAudience] = useState('');
    const [hookStyle, setHookStyle] = useState<HookStyle | ''>('');
    const [primaryOutcome, setPrimaryOutcome] = useState<PrimaryOutcome | ''>('');

    // Step 2: Creative Direction
    const [creativeControl, setCreativeControl] = useState<number[]>([1]); // 0-3 slider
    const [deliveryFormat, setDeliveryFormat] = useState<DeliveryFormat | ''>('');
    const [autoAdaptFormats, setAutoAdaptFormats] = useState(true);
    const [references, setReferences] = useState<{ type: string; url: string; notes: string }[]>([
        { type: 'visual_style', url: '', notes: '' },
        { type: 'pacing', url: '', notes: '' },
        { type: 'energy', url: '', notes: '' },
        { type: 'do_not_do', url: '', notes: '' }
    ]);

    // Step 3: Ingestion
    const [ingestionMethod, setIngestionMethod] = useState<'drive' | 'upload' | ''>('');
    const [driveLink, setDriveLink] = useState('');
    const [deliverablesDest, setDeliverablesDest] = useState<'same' | 'new'>('same');
    const [hasArchive, setHasArchive] = useState(false);
    const [archiveHours, setArchiveHours] = useState<number>(0);

    // Step 4: SLA & Turnaround
    const [turnaroundSla, setTurnaroundSla] = useState<TurnaroundSLA>('3_5_days');
    const [turnaroundCustomDate, setTurnaroundCustomDate] = useState('');
    const [estMinutesPerWeek, setEstMinutesPerWeek] = useState<number>(0);
    const [avgSessionLength, setAvgSessionLength] = useState<string>('');
    const [rushShortEnabled, setRushShortEnabled] = useState(false);
    const [rushLongEnabled, setRushLongEnabled] = useState(false);
    const [includedRevisions, setIncludedRevisions] = useState<0 | 1 | 2>(1);
    const [extraRevisionCost] = useState(15); // $15 per extra revision

    // Step 5: Distribution & Communication
    const [distMode, setDistMode] = useState<'self' | 'managed' | ''>('');
    const [distPlatforms, setDistPlatforms] = useState<string[]>([]);
    const [oauthConnected, setOauthConnected] = useState<boolean>(false);
    const [pendingAccess, setPendingAccess] = useState(false);
    const [communicationPreference, setCommunicationPreference] = useState<CommunicationPreference>('no_comm_unless_blocked');

    // Step 6: Preflight & Brief
    const [calendarEnabled, setCalendarEnabled] = useState(false);
    const [requestKickoffCall, setRequestKickoffCall] = useState(false);
    const [termsAccepted, setTermsAccepted] = useState(false);

    // Reset state when modal opens
    useEffect(() => {
        if (open) {
            setStep(0);
            setProjectName('');
            setPrimaryFormat('');
            setContentType('');
            setFrequency('');
            setTopic('');
            setPrimaryGoal('');
            setAudience('');
            setHookStyle('');
            setPrimaryOutcome('');
            setCreativeControl([1]);
            setDeliveryFormat('');
            setAutoAdaptFormats(true);
            setReferences([
                { type: 'visual_style', url: '', notes: '' },
                { type: 'pacing', url: '', notes: '' },
                { type: 'energy', url: '', notes: '' },
                { type: 'do_not_do', url: '', notes: '' }
            ]);
            setIngestionMethod('');
            setDriveLink('');
            setDeliverablesDest('same');
            setHasArchive(false);
            setArchiveHours(0);
            setTurnaroundSla('3_5_days');
            setTurnaroundCustomDate('');
            setEstMinutesPerWeek(0);
            setAvgSessionLength('');
            setRushShortEnabled(false);
            setRushLongEnabled(false);
            setIncludedRevisions(1);
            setDistMode('');
            setDistPlatforms([]);
            setOauthConnected(false);
            setPendingAccess(false);
            setCommunicationPreference('no_comm_unless_blocked');
            setCalendarEnabled(false);
            setRequestKickoffCall(false);
            setTermsAccepted(false);
        }
    }, [open]);

    // --- Computed Logic ---
    const planKey = currentPlan && currentPlan in PLAN_LIMITS ? currentPlan : 'song';
    const planLimit = PLAN_LIMITS[planKey].minutes;
    const isOverPlan = estMinutesPerWeek > planLimit;
    const rushLongDisabled = estMinutesPerWeek > 60;
    const rushClipsLimited = estMinutesPerWeek > 90;
    const overageEstimate = calculateOverageEstimate(estMinutesPerWeek, planLimit);
    
    const creativeControlLevel: CreativeControlLevel = ['brand_strict', 'balanced', 'creative_freedom', 'experimental'][creativeControl[0]] as CreativeControlLevel;
    
    const selectedOutcomeConfig = primaryOutcome ? OUTCOME_CONFIG[primaryOutcome] : null;
    const selectedTurnaroundConfig = TURNAROUND_CONFIG[turnaroundSla];

    // Calculate estimated delivery date
    const estimatedDeliveryDate = useMemo(() => {
        const now = new Date();
        let daysToAdd = selectedTurnaroundConfig.delayDays;
        if (requestKickoffCall) daysToAdd += 1;
        now.setDate(now.getDate() + daysToAdd);
        return now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    }, [selectedTurnaroundConfig.delayDays, requestKickoffCall]);

    // Calculate total project cost modifier
    const priceModifierDisplay = useMemo(() => {
        let modifier = selectedTurnaroundConfig.priceModifier;
        if (requestKickoffCall) modifier += (KICKOFF_CALL_FEE / 100); // Add as percentage for display
        return modifier;
    }, [selectedTurnaroundConfig.priceModifier, requestKickoffCall]);

    // Drive validation
    const driveValidation = useMemo(() => {
        if (ingestionMethod === 'drive' && driveLink) {
            return validateDriveUrl(driveLink);
        }
        return { valid: true };
    }, [ingestionMethod, driveLink]);

    // --- Preflight Audit (Blocking Errors & Warnings) ---
    const audit = useMemo(() => {
        const errors: string[] = [];
        const warnings: string[] = [];

        if (!projectName.trim()) errors.push("Project name required");
        if (!primaryFormat) errors.push("Primary format required");
        if (!contentType) errors.push("Content type required");
        if (!frequency) errors.push("Frequency required");
        if (!topic.trim()) errors.push("Topic/Niche required");
        if (!primaryGoal) errors.push("Primary goal required");
        if (!primaryOutcome) errors.push("Primary outcome required");

        if (!deliveryFormat && !autoAdaptFormats) errors.push("Delivery format required");

        if (ingestionMethod === 'drive' && !driveLink) errors.push("Google Drive link required");
        if (ingestionMethod === 'drive' && !driveValidation.valid) errors.push("Invalid Drive link");

        if (estMinutesPerWeek <= 0) errors.push("Estimated minutes must be > 0");
        
        if (turnaroundSla === 'custom' && !turnaroundCustomDate) errors.push("Custom delivery date required");

        if (distMode === 'managed') {
            if (distPlatforms.length === 0) errors.push("Select at least one platform for distribution");
            if (!oauthConnected && !pendingAccess) errors.push("Connect social accounts or select 'Pending Access'");
        }
        
        if (!termsAccepted) errors.push("Accept terms to continue");

        if (isOverPlan) warnings.push(`Overage: ~$${overageEstimate}/wk will be billed`);
        if (rushClipsLimited && rushShortEnabled) warnings.push("Clip rush performance may be affected at this volume");
        if (turnaroundSla === 'same_day') warnings.push("Same-day turnaround has limited availability");
        if (requestKickoffCall) warnings.push(`Kickoff call adds $${KICKOFF_CALL_FEE} and delays start by ${KICKOFF_CALL_DELAY_HOURS}h`);

        return { errors, warnings };
    }, [
        projectName, primaryFormat, contentType, frequency, topic, primaryGoal, primaryOutcome,
        deliveryFormat, autoAdaptFormats,
        ingestionMethod, driveLink, driveValidation, estMinutesPerWeek,
        turnaroundSla, turnaroundCustomDate,
        distMode, distPlatforms, oauthConnected, pendingAccess,
        termsAccepted,
        isOverPlan, overageEstimate, rushClipsLimited, rushShortEnabled, requestKickoffCall
    ]);

    const isStepValid = useMemo(() => {
        switch (step) {
            case 0: return (projectName.trim() && primaryFormat && contentType && frequency && topic.trim() && primaryGoal && primaryOutcome);
            case 1: return (deliveryFormat || autoAdaptFormats);
            case 2: return !!ingestionMethod;
            case 3: return estMinutesPerWeek > 0 && (turnaroundSla !== 'custom' || turnaroundCustomDate);
            case 4: return distMode === 'self' || (distMode === 'managed' && distPlatforms.length > 0 && (oauthConnected || pendingAccess));
            case 5: return audit.errors.length === 0 && termsAccepted;
            default: return false;
        }
    }, [step, projectName, primaryFormat, contentType, frequency, topic, primaryGoal, primaryOutcome, 
        deliveryFormat, autoAdaptFormats, ingestionMethod, estMinutesPerWeek, turnaroundSla, turnaroundCustomDate,
        distMode, distPlatforms, oauthConnected, pendingAccess, audit.errors, termsAccepted]);

    const handleNext = () => { if (isStepValid && step < 5) setStep(s => s + 1); };
    const handleBack = () => { if (step > 0) setStep(s => s - 1); };

    const handleCreate = async () => {
        if (audit.errors.length > 0) return;

        if (!profile?.accountId) {
            toast({
                title: "Error",
                description: "No account found. Please sign in again.",
                variant: "destructive"
            });
            return;
        }

        const id = crypto.randomUUID();
        const distributionStatus = distMode === 'self'
            ? 'self_serve'
            : (oauthConnected ? 'active' : 'pending_access');

        // Filter out empty references
        const validReferences = references
            .filter(r => r.url.trim())
            .map(r => ({
                type: r.type as ProjectReference['type'],
                url: r.url.trim(),
                notes: r.notes.trim().slice(0, 200)
            }));

        const project = {
            id,
            account_id: profile.accountId,
            name: projectName.trim(),
            content_type: contentType,
            frequency,
            primary_format: primaryFormat,
            topic: topic.trim(),
            primary_goal: primaryGoal,
            audience: audience.trim() || null,
            hook_style: hookStyle || null,
            ingestion_method: ingestionMethod as 'drive' | 'upload',
            drive_link: ingestionMethod === 'drive' ? driveLink : null,
            deliverables_dest: deliverablesDest,
            has_archive: hasArchive,
            archive_hours: archiveHours,
            est_minutes_per_week: estMinutesPerWeek,
            avg_session_length: avgSessionLength || null,
            rush_short_enabled: rushShortEnabled,
            rush_long_enabled: rushLongEnabled,
            dist_mode: distMode as 'self' | 'managed',
            dist_platforms: distPlatforms,
            distribution_status: distributionStatus,
            oauth_connected: oauthConnected,
            pending_access: pendingAccess,
            calendar_enabled: calendarEnabled,
            status: 'active' as const,
            turnaround_sla: turnaroundSla,
            turnaround_custom_date: turnaroundSla === 'custom' ? turnaroundCustomDate : null,
            delivery_format: deliveryFormat || null,
            auto_adapt_formats: autoAdaptFormats,
            primary_outcome: primaryOutcome,
            creative_control: creativeControlLevel,
            references: validReferences.length > 0 ? validReferences : null,
            included_revisions: includedRevisions,
            extra_revision_cost: extraRevisionCost,
            communication_preference: communicationPreference,
            request_kickoff_call: requestKickoffCall,
            kickoff_call_fee: requestKickoffCall ? KICKOFF_CALL_FEE : null,
        };

        try {
            const { data, error } = await supabase
                .from('projects')
                .insert([project])
                .select()
                .single();

            if (error) throw error;

            onOpenChange(false);
            toast({ title: "Project Initialized", description: `${projectName} is now active.` });
            navigate(`/media?projectId=${data.id}&newProject=true`);
        } catch (error: any) {
            console.error('Error creating project:', error);
            toast({
                title: "Error",
                description: error.message || "Failed to create project",
                variant: "destructive"
            });
        }
    };

    // Helper to update reference
    const updateReference = (index: number, field: 'url' | 'notes', value: string) => {
        const updated = [...references];
        updated[index] = { ...updated[index], [field]: field === 'notes' ? value.slice(0, 200) : value };
        setReferences(updated);
    };

    // --- Render Steps ---
    const renderStep = () => {
        switch (step) {
            // STEP 0: Context & Goals
            case 0: return (
                <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-200 font-helvetica">
                    <div className="space-y-2">
                        <Label className="text-[10px] uppercase font-bold tracking-wider">Project Name</Label>
                        <Input className="rounded-none border-black" placeholder="Main Stream Refactor" value={projectName} onChange={e => setProjectName(e.target.value)} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-bold tracking-wider">Content Type</Label>
                            <Select value={contentType} onValueChange={v => setContentType(v as any)}>
                                <SelectTrigger className="rounded-none border-black"><SelectValue placeholder="Select" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="podcast">Podcast</SelectItem>
                                    <SelectItem value="stream">Stream</SelectItem>
                                    <SelectItem value="sermon">Sermon</SelectItem>
                                    <SelectItem value="course">Course</SelectItem>
                                    <SelectItem value="interviews">Interviews</SelectItem>
                                    <SelectItem value="other">Other</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-bold tracking-wider">Frequency</Label>
                            <Select value={frequency} onValueChange={v => setFrequency(v as any)}>
                                <SelectTrigger className="rounded-none border-black"><SelectValue placeholder="Select" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="weekly">Weekly</SelectItem>
                                    <SelectItem value="biweekly">Biweekly</SelectItem>
                                    <SelectItem value="monthly">Monthly</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="space-y-3">
                        <Label className="text-[10px] uppercase font-bold tracking-wider">Primary Format</Label>
                        <RadioGroup value={primaryFormat} onValueChange={(v: any) => setPrimaryFormat(v)} className="grid grid-cols-3 gap-2">
                            {['short', 'mixed', 'long'].map(fmt => (
                                <Label key={fmt} htmlFor={fmt} className={cn("border px-4 py-2 rounded-none cursor-pointer hover:bg-black hover:text-white flex items-center space-x-2 transition-all", primaryFormat === fmt && "bg-black text-white")}>
                                    <RadioGroupItem value={fmt} id={fmt} className="sr-only" />
                                    <span className="capitalize text-xs font-bold tracking-tight">{FORMAT_LABELS[fmt as PrimaryFormat]}</span>
                                </Label>
                            ))}
                        </RadioGroup>
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px] uppercase font-bold tracking-wider">Topic / Niche</Label>
                        <Input className="rounded-none border-black" placeholder="Real estate market updates" value={topic} onChange={e => setTopic(e.target.value)} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-bold tracking-wider">Primary Goal</Label>
                            <Select value={primaryGoal} onValueChange={v => setPrimaryGoal(v as any)}>
                                <SelectTrigger className="rounded-none border-black"><SelectValue placeholder="Select Goal" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="book_calls">Book calls</SelectItem>
                                    <SelectItem value="sell_product">Sell product</SelectItem>
                                    <SelectItem value="grow_audience">Grow audience</SelectItem>
                                    <SelectItem value="donations">Donations</SelectItem>
                                    <SelectItem value="other">Other</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] uppercase font-bold tracking-wider">Primary Outcome</Label>
                            <Select value={primaryOutcome} onValueChange={v => setPrimaryOutcome(v as PrimaryOutcome)}>
                                <SelectTrigger className="rounded-none border-black"><SelectValue placeholder="Select Outcome" /></SelectTrigger>
                                <SelectContent>
                                    {Object.entries(OUTCOME_CONFIG).map(([key, config]) => (
                                        <SelectItem key={key} value={key}>
                                            <span className="flex items-center gap-2">
                                                <config.icon className="w-3 h-3" />
                                                {config.label}
                                            </span>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    
                    {/* Outcome-Driven Recommendations */}
                    {selectedOutcomeConfig && (
                        <div className="bg-gray-50 border border-gray-200 p-4 space-y-3 animate-in fade-in">
                            <div className="flex items-center gap-2">
                                <Info className="w-4 h-4 text-gray-500" />
                                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Auto-Optimized Settings</span>
                            </div>
                            <div className="grid grid-cols-2 gap-3 text-[10px]">
                                <div><span className="text-gray-400">Length:</span> <span className="font-bold">{selectedOutcomeConfig.recommendedLength}</span></div>
                                <div><span className="text-gray-400">Hook:</span> <span className="font-bold capitalize">{selectedOutcomeConfig.hookIntensity}</span></div>
                                <div><span className="text-gray-400">CTA:</span> <span className="font-bold">{selectedOutcomeConfig.ctaType}</span></div>
                                <div><span className="text-gray-400">Cadence:</span> <span className="font-bold">{selectedOutcomeConfig.postingCadence}</span></div>
                            </div>
                            <p className="text-[9px] text-gray-400 italic">Caption style: {selectedOutcomeConfig.captionStyle}</p>
                        </div>
                    )}
                </div>
            );

            // STEP 1: Creative Direction
            case 1: return (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-200 font-helvetica">
                    {/* Delivery Format */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <Label className="text-[10px] uppercase font-bold tracking-wider">Delivery Format</Label>
                            <div className="flex items-center gap-2">
                                <Switch 
                                    checked={autoAdaptFormats} 
                                    onCheckedChange={setAutoAdaptFormats}
                                    className="data-[state=checked]:bg-black"
                                />
                                <span className="text-[9px] font-bold text-gray-500">Auto-adapt all formats</span>
                            </div>
                        </div>
                        {!autoAdaptFormats && (
                            <RadioGroup value={deliveryFormat} onValueChange={(v: any) => setDeliveryFormat(v)} className="grid grid-cols-2 gap-2">
                                {Object.entries(DELIVERY_FORMAT_CONFIG).map(([key, config]) => (
                                    <Label key={key} htmlFor={`fmt-${key}`} className={cn(
                                        "border p-3 rounded-none cursor-pointer hover:border-black transition-all",
                                        deliveryFormat === key && "border-2 border-black bg-gray-50"
                                    )}>
                                        <div className="flex items-center space-x-2">
                                            <RadioGroupItem value={key} id={`fmt-${key}`} className="sr-only" />
                                            <span className="text-lg">{config.icon}</span>
                                            <div>
                                                <span className="text-xs font-bold block">{config.label}</span>
                                                <span className="text-[9px] text-gray-400">{config.description}</span>
                                            </div>
                                        </div>
                                    </Label>
                                ))}
                            </RadioGroup>
                        )}
                        {autoAdaptFormats && (
                            <div className="bg-black text-white p-4 text-center">
                                <span className="text-xs font-bold">All formats will be auto-exported</span>
                                <p className="text-[9px] text-gray-300 mt-1">9:16, 1:1, 16:9 — optimized per platform</p>
                            </div>
                        )}
                    </div>

                    {/* Creative Control Slider */}
                    <div className="space-y-4 pt-4 border-t">
                        <Label className="text-[10px] uppercase font-bold tracking-wider">Creative Control</Label>
                        <div className="px-2">
                            <Slider
                                value={creativeControl}
                                onValueChange={setCreativeControl}
                                max={3}
                                step={1}
                                className="w-full"
                            />
                            <div className="flex justify-between mt-2 text-[8px] text-gray-400 font-bold uppercase">
                                <span>Brand Strict</span>
                                <span>Balanced</span>
                                <span>Creative</span>
                                <span>Experimental</span>
                            </div>
                        </div>
                        <div className="bg-gray-50 p-3 border">
                            <span className="text-xs font-bold">{CREATIVE_CONTROL_LABELS[creativeControlLevel].label}</span>
                            <p className="text-[9px] text-gray-500 mt-1">{CREATIVE_CONTROL_LABELS[creativeControlLevel].description}</p>
                        </div>
                    </div>

                    {/* Reference Drop Zone */}
                    <div className="space-y-3 pt-4 border-t">
                        <Label className="text-[10px] uppercase font-bold tracking-wider">References (Optional)</Label>
                        <p className="text-[9px] text-gray-400">Drop links. No essay required — notes capped at 200 chars.</p>
                        <div className="space-y-3">
                            {REFERENCE_TYPES.map((refType, idx) => (
                                <div key={refType.key} className="border p-3 space-y-2">
                                    <Label className="text-[9px] font-bold text-gray-600 flex items-center gap-2">
                                        {refType.key === 'do_not_do' ? <XCircle className="w-3 h-3 text-red-400" /> : <Palette className="w-3 h-3" />}
                                        {refType.label}
                                    </Label>
                                    <Input 
                                        placeholder={refType.placeholder}
                                        value={references[idx].url}
                                        onChange={e => updateReference(idx, 'url', e.target.value)}
                                        className="rounded-none border-gray-200 text-xs h-8"
                                    />
                                    {references[idx].url && (
                                        <div className="relative">
                                            <Textarea 
                                                placeholder="Optional notes (200 char max)"
                                                value={references[idx].notes}
                                                onChange={e => updateReference(idx, 'notes', e.target.value)}
                                                className="rounded-none border-gray-200 text-[10px] h-12 resize-none"
                                                maxLength={200}
                                            />
                                            <span className="absolute bottom-1 right-2 text-[8px] text-gray-300">
                                                {references[idx].notes.length}/200
                                            </span>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            );

            // STEP 2: Ingestion
            case 2: return (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-200 font-helvetica">
                    <div className="space-y-4">
                        <Label className="text-[10px] uppercase font-bold tracking-wider">Ingestion Method</Label>
                        <RadioGroup value={ingestionMethod} onValueChange={(v: any) => setIngestionMethod(v)} className="grid gap-3">
                            <Label htmlFor="i-drive" className={cn("border p-4 rounded-none cursor-pointer hover:border-black", ingestionMethod === 'drive' && "border-2 border-black")}>
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="drive" id="i-drive" />
                                    <span className="font-bold">Google Drive</span>
                                </div>
                                <p className="text-[10px] text-gray-500 ml-6 mt-1">Folders will be monitored for new content.</p>
                            </Label>
                            <Label htmlFor="i-upload" className={cn("border p-4 rounded-none cursor-pointer hover:border-black", ingestionMethod === 'upload' && "border-2 border-black font-helvetica")}>
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="upload" id="i-upload" />
                                    <span className="font-bold">Direct Upload</span>
                                </div>
                                <p className="text-[10px] text-gray-500 ml-6 mt-1">Submit files manually via Media hub.</p>
                            </Label>
                        </RadioGroup>
                    </div>
                    {ingestionMethod === 'drive' && (
                        <div className="space-y-2 pt-4 border-t animate-in fade-in slide-in-from-top-2">
                            <Label className="text-[10px] uppercase font-bold tracking-wider">Drive Folder Link</Label>
                            <Input className={cn("rounded-none border-black", !driveValidation.valid && "border-red-500")} placeholder="https://drive.google.com/..." value={driveLink} onChange={e => setDriveLink(e.target.value)} />
                            {!driveValidation.valid && <p className="text-[10px] text-red-500 font-bold">{driveValidation.error}</p>}
                        </div>
                    )}
                </div>
            );

            // STEP 3: SLA & Turnaround
            case 3: return (
                <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-200 font-helvetica">
                    {/* Turnaround SLA */}
                    <div className="space-y-3">
                        <Label className="text-[10px] uppercase font-bold tracking-wider flex items-center gap-2">
                            <Clock className="w-3 h-3" />
                            Turnaround Time
                        </Label>
                        <RadioGroup value={turnaroundSla} onValueChange={(v: any) => setTurnaroundSla(v)} className="grid gap-2">
                            {Object.entries(TURNAROUND_CONFIG).map(([key, config]) => (
                                <Label key={key} htmlFor={`sla-${key}`} className={cn(
                                    "border p-3 rounded-none cursor-pointer hover:border-black transition-all flex justify-between items-center",
                                    turnaroundSla === key && "border-2 border-black bg-gray-50",
                                    key === 'custom' && currentPlan !== 'anthem' && "opacity-40 pointer-events-none"
                                )}>
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value={key} id={`sla-${key}`} className="sr-only" />
                                        <div>
                                            <span className="text-xs font-bold">{config.label}</span>
                                            <p className="text-[9px] text-gray-400">{config.description}</p>
                                        </div>
                                    </div>
                                    {config.priceModifier > 1 && (
                                        <span className="text-[9px] font-bold bg-black text-white px-2 py-0.5">
                                            +{Math.round((config.priceModifier - 1) * 100)}%
                                        </span>
                                    )}
                                </Label>
                            ))}
                        </RadioGroup>
                        {turnaroundSla === 'custom' && (
                            <Input 
                                type="date" 
                                value={turnaroundCustomDate} 
                                onChange={e => setTurnaroundCustomDate(e.target.value)}
                                className="rounded-none border-black"
                            />
                        )}
                    </div>

                    {/* Volume */}
                    <div className="space-y-4 pt-4 border-t">
                        <div className="flex gap-4">
                            <div className="flex-1 space-y-2">
                                <Label className="text-[10px] uppercase font-bold tracking-wider">Est. Minutes / Week</Label>
                                <Input type="number" className="rounded-none border-black font-bold h-12 text-lg" value={estMinutesPerWeek || ''} onChange={e => setEstMinutesPerWeek(parseFloat(e.target.value) || 0)} />
                            </div>
                            <div className="w-1/3 space-y-2">
                                <Label className="text-[10px] uppercase font-bold tracking-wider">Avg Session</Label>
                                <Select value={avgSessionLength} onValueChange={setAvgSessionLength}>
                                    <SelectTrigger className="rounded-none border-black h-12"><SelectValue placeholder="m" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="30">30m</SelectItem><SelectItem value="60">60m</SelectItem>
                                        <SelectItem value="90">90m</SelectItem><SelectItem value="120">120m</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="bg-gray-50 p-4 border space-y-3">
                            <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-gray-400">
                                <span>Plan Allowance ({planLimit}m)</span>
                                <span className={cn(isOverPlan ? "text-black" : "text-gray-400")}>{Math.round((estMinutesPerWeek / planLimit) * 100)}%</span>
                            </div>
                            <div className="h-1 bg-gray-200">
                                <div className={cn("h-full bg-black transition-all")} style={{ width: `${Math.min((estMinutesPerWeek / planLimit) * 100, 100)}%` }} />
                            </div>
                            {isOverPlan && (
                                <div className="pt-2 border-t flex justify-between items-center text-[10px] font-bold">
                                    <span className="text-gray-400 uppercase tracking-wider">Weekly Overage Estimate</span>
                                    <span>${overageEstimate}/WK</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Revision Economics */}
                    <div className="space-y-3 pt-4 border-t">
                        <Label className="text-[10px] uppercase font-bold tracking-wider">Revision Policy</Label>
                        <RadioGroup value={String(includedRevisions)} onValueChange={(v) => setIncludedRevisions(Number(v) as 0 | 1 | 2)} className="grid grid-cols-3 gap-2">
                            {[0, 1, 2].map(num => (
                                <Label key={num} htmlFor={`rev-${num}`} className={cn(
                                    "border p-3 rounded-none cursor-pointer hover:border-black transition-all text-center",
                                    includedRevisions === num && "border-2 border-black bg-gray-50"
                                )}>
                                    <RadioGroupItem value={String(num)} id={`rev-${num}`} className="sr-only" />
                                    <span className="text-lg font-black">{num}</span>
                                    <p className="text-[9px] text-gray-400">Included</p>
                                </Label>
                            ))}
                        </RadioGroup>
                        <div className="bg-gray-100 p-3 text-[9px] space-y-1">
                            <div className="flex justify-between">
                                <span className="text-gray-500">Extra revision cost:</span>
                                <span className="font-bold">${extraRevisionCost} per revision</span>
                            </div>
                            <p className="text-gray-400 italic">Revision = changes to approved cuts. New asset requests = new project.</p>
                        </div>
                    </div>
                </div>
            );

            // STEP 4: Distribution & Communication
            case 4: return (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-200 font-helvetica">
                    <div className="space-y-4">
                        <Label className="text-[10px] uppercase font-bold tracking-wider">Distribution</Label>
                        <RadioGroup value={distMode} onValueChange={(v: any) => setDistMode(v)} className="grid gap-3">
                            <Label htmlFor="d-self" className={cn("border p-4 rounded-none cursor-pointer hover:border-black", distMode === 'self' && "border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]")}>
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="self" id="d-self" />
                                    <span className="font-bold">Self-serve</span>
                                </div>
                                <p className="text-[10px] text-gray-500 ml-6 mt-1">Download and post yourself.</p>
                            </Label>
                            <Label htmlFor="d-managed" className={cn("border p-4 rounded-none cursor-pointer hover:border-black", distMode === 'managed' && "border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]")}>
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="managed" id="d-managed" />
                                    <span className="font-bold">Managed Posting</span>
                                </div>
                                <p className="text-[10px] text-gray-500 ml-6 mt-1">We handle the uploads and optimization.</p>
                            </Label>
                        </RadioGroup>
                    </div>

                    {distMode === 'managed' && (
                        <div className="space-y-4 pt-4 border-t animate-in fade-in">
                            <Label className="text-[10px] uppercase font-bold tracking-wider">Target Platforms</Label>
                            <div className="grid grid-cols-2 gap-3">
                                {Object.keys(PLATFORM_CONFIG).map(key => (
                                    <div key={key} className="flex items-center space-x-3 border p-3">
                                        <Checkbox id={key} checked={distPlatforms.includes(key)} onCheckedChange={chk => chk ? setDistPlatforms([...distPlatforms, key]) : setDistPlatforms(distPlatforms.filter(p => p !== key))} />
                                        <Label htmlFor={key} className="text-xs font-bold leading-none cursor-pointer">{(PLATFORM_CONFIG as any)[key].label}</Label>
                                    </div>
                                ))}
                            </div>
                            <div className="flex items-center space-x-3 border-t pt-4">
                                <Switch checked={oauthConnected} onCheckedChange={v => { setOauthConnected(v); if (v) setPendingAccess(false); }} />
                                <Label className="text-xs font-bold">Connect Accounts Now</Label>
                            </div>
                            {!oauthConnected && (
                                <div className="flex items-center space-x-3 bg-gray-50 p-3">
                                    <Checkbox id="pending" checked={pendingAccess} onCheckedChange={(v: any) => setPendingAccess(v)} />
                                    <Label htmlFor="pending" className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">I'll provide access later</Label>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Communication Preference */}
                    <div className="space-y-3 pt-4 border-t">
                        <Label className="text-[10px] uppercase font-bold tracking-wider">Communication Preference</Label>
                        <p className="text-[9px] text-gray-400">Set once, applies to all projects. Can change in settings.</p>
                        <RadioGroup value={communicationPreference} onValueChange={(v: any) => setCommunicationPreference(v)} className="grid gap-2">
                            {Object.entries(COMMUNICATION_CONFIG).map(([key, config]) => (
                                <Label key={key} htmlFor={`comm-${key}`} className={cn(
                                    "border p-3 rounded-none cursor-pointer hover:border-black transition-all",
                                    communicationPreference === key && "border-2 border-black",
                                    key === 'slack_discord' && currentPlan !== 'anthem' && "opacity-40 pointer-events-none"
                                )}>
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value={key} id={`comm-${key}`} className="sr-only" />
                                        <div>
                                            <span className="text-xs font-bold">{config.label}</span>
                                            <p className="text-[9px] text-gray-400">{config.description}</p>
                                        </div>
                                    </div>
                                    {key === 'no_comm_unless_blocked' && (
                                        <span className="text-[8px] bg-green-100 text-green-700 px-1.5 py-0.5 font-bold ml-6">RECOMMENDED</span>
                                    )}
                                </Label>
                            ))}
                        </RadioGroup>
                    </div>
                </div>
            );

            // STEP 5: Preflight & Brief
            case 5: return (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-200 font-helvetica">
                    {/* Auto-Generated Project Brief */}
                    <div className="border-2 border-black p-4 space-y-4 bg-gray-50">
                        <div className="flex items-center justify-between bg-black text-white p-2 -m-4 mb-2">
                            <h4 className="text-[10px] uppercase font-black tracking-widest pl-2 flex items-center gap-2">
                                <FileText className="w-3 h-3" />
                                Project Brief
                            </h4>
                            <span className="text-[9px] bg-white text-black px-2 py-0.5 font-bold">REVIEW</span>
                        </div>
                        
                        <div className="text-[11px] leading-relaxed space-y-2 pt-2">
                            <p>This project will deliver:</p>
                            <ul className="space-y-1 pl-4">
                                <li className="flex items-center gap-2">
                                    <Check className="w-3 h-3 text-green-600" />
                                    <span><strong>{estMinutesPerWeek} min/week</strong> of source content</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check className="w-3 h-3 text-green-600" />
                                    <span>In <strong>{autoAdaptFormats ? 'all formats (auto-adapted)' : DELIVERY_FORMAT_CONFIG[deliveryFormat as DeliveryFormat]?.label || 'TBD'}</strong></span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check className="w-3 h-3 text-green-600" />
                                    <span>By <strong>{estimatedDeliveryDate}</strong> ({selectedTurnaroundConfig.label})</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check className="w-3 h-3 text-green-600" />
                                    <span>Optimized for <strong>{primaryOutcome ? OUTCOME_CONFIG[primaryOutcome].label : 'TBD'}</strong></span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check className="w-3 h-3 text-green-600" />
                                    <span>With <strong>{CREATIVE_CONTROL_LABELS[creativeControlLevel].label}</strong> creative direction</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check className="w-3 h-3 text-green-600" />
                                    <span>Includes <strong>{includedRevisions} revision{includedRevisions !== 1 ? 's' : ''}</strong> (${extraRevisionCost}/extra)</span>
                                </li>
                            </ul>
                        </div>

                        <div className="pt-3 border-t border-gray-200 text-[9px] text-gray-500">
                            Communication: {COMMUNICATION_CONFIG[communicationPreference].label}
                        </div>
                    </div>

                    {/* Preflight Audit Panel */}
                    {(audit.errors.length > 0 || audit.warnings.length > 0) && (
                        <div className="border border-gray-200 p-4 space-y-4">
                            {audit.errors.length > 0 && (
                                <div className="space-y-2">
                                    <p className="text-[10px] font-black uppercase text-red-500 tracking-tighter flex items-center"><XCircle className="w-3 h-3 mr-1" /> Critical Issues ({audit.errors.length})</p>
                                    <ul className="text-[10px] font-bold space-y-1 pl-4">
                                        {audit.errors.map((e, i) => <li key={i} className="list-disc">{e}</li>)}
                                    </ul>
                                </div>
                            )}

                            {audit.warnings.length > 0 && (
                                <div className="space-y-2 pt-2 border-t border-gray-100">
                                    <p className="text-[10px] font-black uppercase text-amber-600 tracking-tighter flex items-center"><AlertTriangle className="w-3 h-3 mr-1" /> Advisory</p>
                                    <ul className="text-[10px] font-medium space-y-1 pl-4 text-gray-600">
                                        {audit.warnings.map((w, i) => <li key={i} className="list-disc">{w}</li>)}
                                    </ul>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Meeting Escape Hatch */}
                    <div className={cn(
                        "border-2 p-4 transition-all cursor-pointer",
                        requestKickoffCall ? "border-amber-500 bg-amber-50" : "border-gray-200 hover:border-gray-400"
                    )} onClick={() => setRequestKickoffCall(!requestKickoffCall)}>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <Phone className={cn("w-5 h-5", requestKickoffCall ? "text-amber-600" : "text-gray-400")} />
                                <div>
                                    <span className="text-xs font-bold">Request Kickoff Call</span>
                                    <p className="text-[9px] text-gray-500">+${KICKOFF_CALL_FEE}, delays start by {KICKOFF_CALL_DELAY_HOURS}h</p>
                                </div>
                            </div>
                            <Checkbox checked={requestKickoffCall} onCheckedChange={(v: any) => setRequestKickoffCall(v)} />
                        </div>
                    </div>

                    {/* Calendar & Terms */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between border p-3 hover:border-black cursor-pointer" onClick={() => setCalendarEnabled(!calendarEnabled)}>
                            <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-gray-400" />
                                <Label className="text-xs font-bold cursor-pointer">Enable Content Calendar</Label>
                            </div>
                            <Switch checked={calendarEnabled} onCheckedChange={setCalendarEnabled} />
                        </div>

                        <div className={cn(
                            "flex items-center space-x-3 p-3 border-2 transition-all",
                            termsAccepted ? "border-green-500 bg-green-50" : "border-gray-200"
                        )}>
                            <Checkbox id="terms" checked={termsAccepted} onCheckedChange={(v: any) => setTermsAccepted(v)} />
                            <Label htmlFor="terms" className="text-[10px] font-bold cursor-pointer">
                                I confirm this brief is accurate and accept the terms
                            </Label>
                        </div>
                    </div>
                </div>
            );
            default: return null;
        }
    }

    const titles = ["Context & Goals", "Creative Direction", "Ingestion", "SLA & Turnaround", "Distribution", "Confirm & Launch"];

    // Upgrade prompt when user can't create more projects
    if (!gateLoading && !canCreateProject) {
        return (
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="max-w-md bg-white border-black border-2 rounded-none shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-black uppercase italic tracking-tighter leading-none border-b-4 border-black pb-2">
                            Upgrade Required
                        </DialogTitle>
                    </DialogHeader>
                    
                    <div className="py-8 space-y-6 text-center">
                        <div className="w-16 h-16 mx-auto bg-black text-white flex items-center justify-center">
                            <Zap className="w-8 h-8" />
                        </div>
                        
                        <div className="space-y-2">
                            <h3 className="text-lg font-bold">You've used your free trial project</h3>
                            <p className="text-sm text-gray-600 leading-relaxed">
                                Subscribe to a plan to create unlimited projects and unlock all features.
                            </p>
                        </div>
                        
                        <div className="bg-gray-50 border border-gray-200 p-4 text-left">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">What you get</p>
                            <ul className="space-y-2 text-sm">
                                <li className="flex items-center gap-2">
                                    <Check className="w-4 h-4 text-green-600" />
                                    <span>Unlimited projects</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check className="w-4 h-4 text-green-600" />
                                    <span>7-20 clips per week</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check className="w-4 h-4 text-green-600" />
                                    <span>Priority support</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                    
                    <DialogFooter className="flex flex-col gap-2 sm:flex-col">
                        <Button 
                            className="w-full rounded-none bg-black text-white hover:bg-gray-800 font-black uppercase text-[10px] tracking-[0.2em] h-12 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.2)]"
                            onClick={() => {
                                onOpenChange(false);
                                navigate('/subscription');
                            }}
                        >
                            View Plans
                        </Button>
                        <Button 
                            variant="ghost"
                            className="w-full rounded-none font-bold uppercase text-[10px] tracking-widest"
                            onClick={() => onOpenChange(false)}
                        >
                            Maybe Later
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        );
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg bg-white border-black border-2 rounded-none shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">{titles[step]} / Step {step + 1} of 6</span>
                        {projectsCount === 0 && !isOnPaidTier && (
                            <span className="text-[9px] font-bold bg-amber-100 text-amber-700 px-2 py-0.5 uppercase tracking-wider">
                                Free Trial
                            </span>
                        )}
                    </div>
                    <DialogTitle className="text-2xl font-black uppercase italic tracking-tighter leading-none border-b-4 border-black pb-2">{titles[step]}</DialogTitle>
                </DialogHeader>

                <div className="py-4 min-h-[420px]">
                    {gateLoading ? (
                        <div className="flex items-center justify-center h-full">
                            <div className="animate-spin w-8 h-8 border-2 border-black border-t-transparent rounded-full" />
                        </div>
                    ) : (
                        renderStep()
                    )}
                </div>

                <DialogFooter className="flex justify-between items-center sm:justify-between w-full pt-4 border-t-2 border-gray-100">
                    <Button variant="ghost" onClick={handleBack} disabled={step === 0} className="rounded-none hover:bg-black hover:text-white font-black uppercase text-[10px] tracking-widest">
                        <ChevronLeft className="w-4 h-4 mr-1" /> Back
                    </Button>

                    {step < 5 ? (
                        <Button onClick={handleNext} disabled={!isStepValid} className="rounded-none bg-black text-white hover:bg-gray-800 font-black uppercase text-[10px] tracking-[0.2em] px-8 h-12 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.2)]">
                            Next <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                    ) : (
                        <Button className="rounded-none bg-black text-white hover:bg-gray-800 font-black uppercase text-[10px] tracking-[0.2em] px-8 h-12 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all disabled:opacity-30" onClick={handleCreate} disabled={audit.errors.length > 0 || !termsAccepted}>
                            Initialize Project
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
