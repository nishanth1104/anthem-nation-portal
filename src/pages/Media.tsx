
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import {
    Search,
    Plus,
    Link as LinkIcon,
    Download,
    FileText,
    Image as ImageIcon,
    Play,
    Copy,
    Check,
    Clock,
    MoreVertical,
    Folder,
    PlusCircle,
    XCircle,
    Loader2
} from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
    listMediaSources,
    listMediaDeliverables,
    saveMediaSource,
    uploadMediaFile,
} from '@/lib/mediaStoreSupabase';
import { listProjects } from '@/lib/projectsStoreSupabase';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { MediaSource, MediaDeliverable } from '@/lib/types';

export default function Media() {
    const [searchParams] = useSearchParams();
    const { toast } = useToast();
    const { profile } = useAuth();
    const initialProjectId = searchParams.get('projectId');

    // --- State ---
    const [selectedProjectId, setSelectedProjectId] = useState<string>(initialProjectId || 'all');
    const [searchQuery, setSearchQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [loading, setLoading] = useState(true);

    const [activeDeliverable, setActiveDeliverable] = useState<MediaDeliverable | null>(null);
    const [isAddSourceOpen, setIsAddSourceOpen] = useState(false);

    // --- Data ---
    const [projects, setProjects] = useState<any[]>([]);
    const [sources, setSources] = useState<MediaSource[]>([]);
    const [deliverables, setDeliverables] = useState<MediaDeliverable[]>([]);

    // Fetch data from Supabase
    useEffect(() => {
        async function fetchData() {
            if (!profile?.accountId) return;

            setLoading(true);
            try {
                const [projectsData, sourcesData, deliverablesData] = await Promise.all([
                    listProjects(profile.accountId),
                    listMediaSources(profile.accountId, selectedProjectId !== 'all' ? selectedProjectId : undefined),
                    listMediaDeliverables(profile.accountId, selectedProjectId !== 'all' ? selectedProjectId : undefined)
                ]);

                setProjects(projectsData);
                setSources(sourcesData);
                setDeliverables(deliverablesData);
            } catch (error) {
                console.error('Failed to fetch media data:', error);
            } finally {
                setLoading(false);
            }
        }

        fetchData();
    }, [profile?.accountId, selectedProjectId]);

    // --- Filtering ---
    const filteredSources = useMemo(() => {
        return sources.filter(s => {
            const matchesSearch = s.title.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [sources, searchQuery, statusFilter]);

    const filteredDeliverables = useMemo(() => {
        return deliverables.filter(d => {
            const matchesSearch = d.title.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesType = typeFilter === 'all' || d.type === typeFilter;
            const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
            return matchesSearch && matchesType && matchesStatus;
        });
    }, [deliverables, searchQuery, typeFilter, statusFilter]);

    return (
        <DashboardLayout>
            <div className="space-y-12 pb-12 font-helvetica">
                {/* Header & Filters */}
                <div className="flex flex-col gap-8 border-b-4 border-black pb-8">
                    <div className="flex justify-between items-end">
                        <div>
                            <h1 className="text-6xl font-black uppercase italic tracking-tighter leading-none">Media Hub</h1>
                            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-gray-400 mt-4">Unified Ingestion & Content Library</p>
                        </div>
                        <Button onClick={() => setIsAddSourceOpen(true)} className="rounded-none bg-black text-white hover:bg-gray-800 font-black uppercase text-[10px] tracking-widest px-8 h-12 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.2)]">
                            <PlusCircle className="mr-2 h-4 w-4" /> Add Source
                        </Button>
                    </div>

                    <div className="flex flex-wrap gap-4 items-center">
                        <div className="relative flex-1 min-w-[300px] border-2 border-black">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-black" />
                            <Input
                                placeholder="SEARCH ASSETS..."
                                className="pl-10 rounded-none border-none focus-visible:ring-0 shadow-none font-bold placeholder:text-gray-300 h-10 uppercase text-xs"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <div className="flex gap-2">
                            <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
                                <SelectTrigger className="w-[200px] rounded-none border-2 border-black font-bold text-[10px] uppercase h-10">
                                    <SelectValue placeholder="PROJECT" />
                                </SelectTrigger>
                                <SelectContent className="rounded-none border-2 border-black">
                                    <SelectItem value="all">ALL PROJECTS</SelectItem>
                                    {projects.map(p => (
                                        <SelectItem key={p.id} value={p.id}>{p.name.toUpperCase()}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Select value={typeFilter} onValueChange={setTypeFilter}>
                                <SelectTrigger className="w-[140px] rounded-none border-2 border-black font-bold text-[10px] uppercase h-10">
                                    <SelectValue placeholder="TYPE" />
                                </SelectTrigger>
                                <SelectContent className="rounded-none border-2 border-black">
                                    <SelectItem value="all">ALL TYPES</SelectItem>
                                    <SelectItem value="clip">CLIP</SelectItem>
                                    <SelectItem value="montage">MONTAGE</SelectItem>
                                    <SelectItem value="longform">LONG-FORM</SelectItem>
                                </SelectContent>
                            </Select>
                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                                <SelectTrigger className="w-[140px] rounded-none border-2 border-black font-bold text-[10px] uppercase h-10">
                                    <SelectValue placeholder="STATUS" />
                                </SelectTrigger>
                                <SelectContent className="rounded-none border-2 border-black">
                                    <SelectItem value="all">ALL STATUS</SelectItem>
                                    <SelectItem value="review">REVIEW</SelectItem>
                                    <SelectItem value="delivered">DELIVERED</SelectItem>
                                    <SelectItem value="editing">EDITING</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                {/* Section A: Sources */}
                <div className="space-y-6">
                    <div className="flex items-center justify-between border-b border-black pb-2">
                        <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-black">Section A — Client Submissions</h2>
                        <span className="text-[10px] font-bold text-gray-400">{filteredSources.length} ITEMS</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0 border-l border-t border-black">
                        {filteredSources.map(source => (
                            <SourceCard key={source.id} source={source} />
                        ))}
                    </div>
                </div>

                {/* Section B: Deliverables */}
                <div className="space-y-6 pt-8">
                    <div className="flex items-center justify-between border-b border-black pb-2">
                        <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-black">Section B — Production Deliverables</h2>
                        <span className="text-[10px] font-bold text-gray-400">{filteredDeliverables.length} ASSETS</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                        {filteredDeliverables.map(deliverable => (
                            <DeliverableCard
                                key={deliverable.id}
                                deliverable={deliverable}
                                onOpen={() => setActiveDeliverable(deliverable)}
                            />
                        ))}
                    </div>
                </div>
            </div>

            {/* Side Sheet for Deliverable Detail */}
            <Sheet open={!!activeDeliverable} onOpenChange={(open) => !open && setActiveDeliverable(null)}>
                <SheetContent className="sm:max-w-xl p-0 h-full flex flex-col rounded-none border-l-4 border-black font-helvetica">
                    {activeDeliverable && (
                        <>
                            <div className="p-8 border-b-4 border-black">
                                <SheetHeader>
                                    <div className="flex items-center gap-2 text-[10px] font-black italic uppercase tracking-widest text-gray-400 mb-4">
                                        <span className="bg-black text-white px-2 py-0.5">{activeDeliverable.type}</span>
                                        <span>/</span>
                                        <span>{Math.floor(activeDeliverable.durationSeconds / 60)}:{(activeDeliverable.durationSeconds % 60).toString().padStart(2, '0')}</span>
                                    </div>
                                    <SheetTitle className="text-4xl font-black uppercase italic tracking-tighter leading-none">{activeDeliverable.title}</SheetTitle>
                                </SheetHeader>
                            </div>

                            <Tabs defaultValue="asset" className="flex-1 flex flex-col">
                                <div className="px-8 border-b border-black">
                                    <TabsList className="bg-transparent h-14 w-full justify-start gap-8 rounded-none p-0">
                                        <TabsTrigger value="asset" className="rounded-none border-b-4 border-transparent data-[state=active]:border-black data-[state=active]:bg-transparent px-0 h-14 text-[10px] font-black uppercase tracking-widest">Asset</TabsTrigger>
                                        <TabsTrigger value="caption" className="rounded-none border-b-4 border-transparent data-[state=active]:border-black data-[state=active]:bg-transparent px-0 h-14 text-[10px] font-black uppercase tracking-widest">Caption</TabsTrigger>
                                        <TabsTrigger value="thumbnail" className="rounded-none border-b-4 border-transparent data-[state=active]:border-black data-[state=active]:bg-transparent px-0 h-14 text-[10px] font-black uppercase tracking-widest">Thumbnail</TabsTrigger>
                                        <TabsTrigger value="activity" className="rounded-none border-b-4 border-transparent data-[state=active]:border-black data-[state=active]:bg-transparent px-0 h-14 text-[10px] font-black uppercase tracking-widest">Activity</TabsTrigger>
                                    </TabsList>
                                </div>

                                <div className="flex-1 overflow-y-auto">
                                    <TabsContent value="asset" className="p-8 space-y-8 m-0">
                                        <div className="aspect-video bg-black flex items-center justify-center group cursor-pointer relative overflow-hidden border-2 border-black">
                                            {activeDeliverable.thumbnailUrls?.[0] && (
                                                <img src={activeDeliverable.thumbnailUrls[0]} className="absolute inset-0 w-full h-full object-cover opacity-60" />
                                            )}
                                            <div className="w-20 h-20 bg-white flex items-center justify-center text-black group-hover:scale-95 transition-transform z-10 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.3)]">
                                                <Play className="h-8 w-8 ml-1 fill-current" />
                                            </div>
                                        </div>

                                        <div className="space-y-4">
                                            <a href={activeDeliverable.driveUrl} target="_blank" rel="noreferrer" className="flex items-center justify-between p-6 border-2 border-black hover:bg-black hover:text-white transition-all group">
                                                <div className="flex items-center gap-4">
                                                    <LinkIcon className="h-5 w-5" />
                                                    <div>
                                                        <p className="text-xs font-black uppercase tracking-widest">Google Drive Asset</p>
                                                        <p className="text-[10px] uppercase font-bold text-gray-400 group-hover:text-gray-300">View source and masters</p>
                                                    </div>
                                                </div>
                                                <Download className="h-5 w-5" />
                                            </a>
                                            <div className="flex items-center justify-between p-6 border-2 border-black hover:bg-black hover:text-white transition-all group cursor-pointer opacity-40">
                                                <div className="flex items-center gap-4">
                                                    <FileText className="h-5 w-5" />
                                                    <div>
                                                        <p className="text-xs font-black uppercase tracking-widest">Project File (PRPROJ)</p>
                                                        <p className="text-[10px] uppercase font-bold text-gray-400 group-hover:text-gray-300">Available on request</p>
                                                    </div>
                                                </div>
                                                <MoreVertical className="h-5 w-5" />
                                            </div>
                                        </div>
                                    </TabsContent>

                                    <TabsContent value="caption" className="p-8 space-y-8 m-0">
                                        <div className="space-y-6">
                                            <div className="space-y-3">
                                                <Label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Post Caption</Label>
                                                <div className="relative border-2 border-black p-6 bg-gray-50">
                                                    <p className="text-sm font-bold leading-relaxed whitespace-pre-wrap">
                                                        {activeDeliverable.captionText || "No caption provided yet."}
                                                    </p>
                                                    <Button variant="ghost" size="icon" className="absolute top-2 right-2 h-10 w-10 border-2 border-transparent hover:border-black rounded-none" onClick={() => {
                                                        navigator.clipboard.writeText(activeDeliverable.captionText || "");
                                                        toast({ title: "Copied to clipboard" });
                                                    }}>
                                                        <Copy className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>

                                            <div className="space-y-3">
                                                <Label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Target Hashtags</Label>
                                                <div className="relative border-2 border-black p-6 font-black italic tracking-tight text-gray-400">
                                                    {activeDeliverable.hashtags || "#growth #content #scale"}
                                                    <Button variant="ghost" size="icon" className="absolute top-2 right-2 h-10 w-10 border-2 border-transparent hover:border-black rounded-none" onClick={() => {
                                                        navigator.clipboard.writeText(activeDeliverable.hashtags || "");
                                                        toast({ title: "Copied to clipboard" });
                                                    }}>
                                                        <Copy className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    </TabsContent>

                                    <TabsContent value="thumbnail" className="p-8 space-y-8 m-0">
                                        <div className="grid grid-cols-1 gap-8">
                                            {(activeDeliverable.thumbnailUrls || []).map((url, i) => (
                                                <div key={i} className="space-y-4">
                                                    <div className="aspect-video border-2 border-black overflow-hidden relative group">
                                                        <img src={url} className="w-full h-full object-cover" />
                                                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                            <Button className="rounded-none bg-white text-black font-black uppercase text-[10px]">Preview</Button>
                                                        </div>
                                                    </div>
                                                    <Button variant="outline" className="w-full rounded-none border-2 border-black font-black uppercase text-[10px] tracking-widest h-12">
                                                        <Download className="h-4 w-4 mr-2" /> Download Variation {i + 1}
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    </TabsContent>

                                    <TabsContent value="activity" className="p-8 m-0">
                                        <div className="space-y-10 relative before:absolute before:inset-0 before:left-3 before:w-1 before:bg-black">
                                            <ActivityItem
                                                title="Delivered"
                                                desc="Final assets pushed to client drive."
                                                time="Jan 25, 2:45 PM"
                                                icon={<Check className="h-3 w-3" />}
                                                active
                                            />
                                            <ActivityItem
                                                title="Quality Guard"
                                                desc="Passed technical QC and caption review."
                                                time="Jan 25, 11:00 AM"
                                                icon={<Check className="h-3 w-3" />}
                                            />
                                            <ActivityItem
                                                title="Initiated"
                                                desc="Source media ingestion complete."
                                                time="Jan 24, 9:00 AM"
                                            />
                                        </div>
                                    </TabsContent>
                                </div>
                            </Tabs>
                        </>
                    )}
                </SheetContent>
            </Sheet>

            {/* Add Source Modal */}
            <AddSourceModal
                open={isAddSourceOpen}
                onOpenChange={setIsAddSourceOpen}
                projectId={selectedProjectId === 'all' ? (projects[0]?.id || '') : selectedProjectId}
                onSuccess={() => {
                    toast({ title: "Source Initialized", description: "Production team notified." });
                    window.location.reload();
                }}
            />
        </DashboardLayout>
    );
}

// --- Sub-components ---

function SourceCard({ source }: { source: MediaSource }) {
    return (
        <div className="bg-white p-6 border-r border-b border-black hover:bg-black hover:text-white transition-all group flex flex-col justify-between h-48 select-none">
            <div className="flex justify-between items-start">
                <div className="space-y-1">
                    <h3 className="text-xl font-black uppercase italic tracking-tighter leading-none">{source.title}</h3>
                    <p className="text-[10px] font-bold uppercase text-gray-400 group-hover:text-gray-300">{source.minutes} MIN • {source.createdAt.split('T')[0]}</p>
                </div>
                <div className={cn(
                    "px-2 py-0.5 text-[9px] font-black uppercase tracking-tighter",
                    source.status === 'processing' ? "bg-amber-400 text-black animate-pulse" : "bg-black text-white group-hover:bg-white group-hover:text-black"
                )}>
                    {source.status}
                </div>
            </div>

            <div className="flex items-center gap-4 pt-4 border-t border-black/10 group-hover:border-white/20">
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 border border-black group-hover:border-white flex items-center justify-center">
                        {source.ingestionMethod === 'drive' ? <Folder className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </div>
                    <span className="text-[10px] font-black uppercase">{source.ingestionMethod}</span>
                </div>
                {source.notes && <p className="text-[10px] font-medium text-gray-400 group-hover:text-gray-300 truncate flex-1">"{source.notes}"</p>}
            </div>
        </div>
    );
}

function DeliverableCard({ deliverable, onOpen }: { deliverable: MediaDeliverable, onOpen: () => void }) {
    return (
        <div className="group cursor-pointer select-none" onClick={onOpen}>
            <div className="aspect-[4/5] bg-gray-50 overflow-hidden mb-4 relative border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] group-hover:translate-x-1 group-hover:translate-y-1 group-hover:shadow-none transition-all">
                {deliverable.thumbnailUrls?.[0] && (
                    <img src={deliverable.thumbnailUrls[0]} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500" />
                )}
                <div className="absolute top-2 left-2 px-2 py-1 bg-black text-[10px] font-black text-white italic uppercase tracking-tighter">
                    {deliverable.type}
                </div>
                {/* Overlay actions */}
                <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition-opacity">
                    <div className="w-12 h-12 bg-white flex items-center justify-center text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                        <Play className="h-5 w-5 ml-1 fill-current" />
                    </div>
                </div>
            </div>
            <div className="space-y-1">
                <h4 className="font-black text-lg uppercase italic tracking-tighter leading-none group-hover:underline">{deliverable.title}</h4>
                <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    <span>{Math.floor(deliverable.durationSeconds / 60)}:{(deliverable.durationSeconds % 60).toString().padStart(2, '0')}</span>
                    <span>/</span>
                    <span>{deliverable.status}</span>
                </div>
            </div>
        </div>
    );
}

function ActivityItem({ title, desc, time, icon, active }: { title: string, desc: string, time: string, icon?: React.ReactNode, active?: boolean }) {
    return (
        <div className="pl-10 relative">
            <div className={cn(
                "absolute left-0 top-1 w-7 h-7 bg-white border-2 flex items-center justify-center z-10 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]",
                active ? "border-black text-black" : "border-gray-200 text-gray-300"
            )}>
                {icon || <Clock className="h-3 w-3" />}
            </div>
            <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-black">{title}</p>
                <p className="text-xs font-bold text-gray-400 mt-1">{desc}</p>
                <p className="text-[9px] font-medium text-gray-300 uppercase mt-2">{time}</p>
            </div>
        </div>
    );
}

// --- Add Source Modal Components ---

function AddSourceModal({ open, onOpenChange, projectId, onSuccess }: { open: boolean, onOpenChange: (open: boolean) => void, projectId: string, onSuccess: () => void }) {
    const { profile } = useAuth();
    const { toast } = useToast();
    const [method, setMethod] = useState<'drive' | 'upload'>('drive');
    const [title, setTitle] = useState('');
    const [link, setLink] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [minutes, setMinutes] = useState('');
    const [notes, setNotes] = useState('');
    const [isUploading, setIsUploading] = useState(false);

    const handleSubmit = async () => {
        if (!profile?.accountId) {
            toast({
                title: "Error",
                description: "No account found. Please sign in again.",
                variant: "destructive"
            });
            return;
        }

        let storagePath = method === 'drive' ? link : '';

        try {
            setIsUploading(true);

            if (method === 'upload' && file) {
                const uploadedPath = await uploadMediaFile('sources', file, profile.accountId, projectId);
                if (!uploadedPath) throw new Error('File upload failed');
                storagePath = uploadedPath;
            }

            const source = {
                id: crypto.randomUUID(),
                project_id: projectId,
                filename: title || (file ? file.name : 'New Media Submission'),
                storage_path: storagePath,
                file_type: 'video',
                status: 'processing' as const,
                notes,
            };

            await saveMediaSource(source, profile.accountId);
            onOpenChange(false);
            onSuccess();
            toast({
                title: "Source Added",
                description: method === 'upload' ? "File uploaded and submitted for processing." : "Media source has been submitted for processing."
            });
        } catch (error) {
            console.error('Failed to save media source:', error);
            toast({
                title: "Error",
                description: error instanceof Error ? error.message : "Failed to add media source",
                variant: "destructive"
            });
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md bg-white border-black border-2 rounded-none shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] font-helvetica">
                <DialogHeader>
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Media Ingestion</span>
                    </div>
                    <DialogTitle className="text-3xl font-black uppercase italic tracking-tighter leading-none border-b-4 border-black pb-2">Initialize Source</DialogTitle>
                </DialogHeader>
                <div className="grid gap-6 py-4">
                    <RadioGroup value={method} onValueChange={(v: any) => setMethod(v)} className="grid grid-cols-2 gap-4">
                        <Label htmlFor="m-drive" className={cn("border-2 p-4 rounded-none cursor-pointer flex flex-col items-center gap-2 hover:bg-black hover:text-white transition-all", method === 'drive' && "bg-black text-white border-black")}>
                            <RadioGroupItem value="drive" id="m-drive" className="sr-only" />
                            <span className="text-[10px] font-black uppercase tracking-widest">Google Drive</span>
                        </Label>
                        <Label htmlFor="m-upload" className={cn("border-2 p-4 rounded-none cursor-pointer flex flex-col items-center gap-2 hover:bg-black hover:text-white transition-all", method === 'upload' && "bg-black text-white border-black")}>
                            <RadioGroupItem value="upload" id="m-upload" className="sr-only" />
                            <span className="text-[10px] font-black uppercase tracking-widest">Direct Upload</span>
                        </Label>
                    </RadioGroup>

                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase">Session Title</Label>
                        <Input className="rounded-none border-black" placeholder="EPISODE 42: SCALE" value={title} onChange={e => setTitle(e.target.value)} />
                    </div>

                    {method === 'drive' ? (
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase">Folder URL</Label>
                            <Input className="rounded-none border-black" placeholder="PASTE LINK..." value={link} onChange={e => setLink(e.target.value)} />
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <Label
                                htmlFor="file-upload"
                                className={cn(
                                    "border-2 border-dashed border-black rounded-none p-10 text-center cursor-pointer hover:bg-gray-50 transition-colors block",
                                    file && "bg-black text-white"
                                )}
                            >
                                <input
                                    type="file"
                                    id="file-upload"
                                    className="sr-only"
                                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                                />
                                {file ? (
                                    <>
                                        <Check className="h-10 w-10 mx-auto text-white mb-4" />
                                        <p className="text-[10px] font-black uppercase tracking-widest">{file.name}</p>
                                        <p className="text-[8px] font-bold uppercase mt-2 opacity-60">Click to change file</p>
                                    </>
                                ) : (
                                    <>
                                        <Plus className="h-10 w-10 mx-auto text-black mb-4" />
                                        <p className="text-[10px] font-black uppercase tracking-widest">Select files for ingestion</p>
                                    </>
                                )}
                            </Label>
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase">Est. Minutes</Label>
                            <Input className="rounded-none border-black font-black" type="number" placeholder="45" value={minutes} onChange={e => setMinutes(e.target.value)} />
                        </div>
                        <div className="space-y-2 opacity-50">
                            <Label className="text-[10px] font-black uppercase">Priority</Label>
                            <Input value="STANDARD" disabled className="rounded-none border-black bg-gray-100 font-black" />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase">Briefing / Notes</Label>
                        <Textarea className="rounded-none border-black min-h-[100px]" placeholder="INSTRUCTIONS FOR EDITORS..." value={notes} onChange={e => setNotes(e.target.value)} />
                    </div>
                </div>
                <DialogFooter className="pt-4 border-t border-gray-100">
                    <Button
                        onClick={handleSubmit}
                        disabled={isUploading || (method === 'upload' && !file)}
                        className="w-full rounded-none bg-black text-white hover:bg-gray-800 font-black uppercase text-[10px] tracking-widest h-12 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.2)] disabled:opacity-50"
                    >
                        {isUploading ? (
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : null}
                        {isUploading ? 'Uploading...' : 'Submit for Production'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
