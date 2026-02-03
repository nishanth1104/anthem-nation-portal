import { useState, useEffect, useRef } from "react";
import {
    Play,
    Pause,
    MoreHorizontal,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Film,
    LayoutList,
    LayoutTemplate,
    Search,
    Clock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { MediaDeliverable } from "@/lib/types";

// Supported view modes for the workspace
type QCViewMode = 'short_form' | 'long_form';

interface QualityControlWorkspaceProps {
    deliverables: MediaDeliverable[];
    decisions: Record<string, "approved" | "rejected" | "pending" | "flagged">;
    onDecision: (id: string, decision: "approved" | "rejected" | "pending" | "flagged") => void;
    sourceVideoUrl?: string; // For long-form view
    disabled?: boolean;
}

export function QualityControlWorkspace({
    deliverables,
    decisions,
    onDecision,
    sourceVideoUrl,
    disabled
}: QualityControlWorkspaceProps) {
    const [viewMode, setViewMode] = useState<QCViewMode>('short_form');
    const [activeClipId, setActiveClipId] = useState<string | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);

    // Auto-select first clip if none selected
    useEffect(() => {
        if (!activeClipId && deliverables.length > 0) {
            setActiveClipId(deliverables[0].id);
        }
    }, [deliverables, activeClipId]);

    const activeClip = deliverables.find(d => d.id === activeClipId);

    // Determine the video URL to play:
    // In Short Form: Play the active clip's URL
    // In Long Form: Play the source video URL (if available) or fallback
    const playingUrl = viewMode === 'short_form'
        ? activeClip?.driveUrl
        : sourceVideoUrl;

    const currentDecision = activeClipId ? decisions[activeClipId] : "pending";

    return (
        <div className="flex flex-col h-[600px] bg-black text-white font-helvetica border-2 border-zinc-800 shadow-[0_0_40px_rgba(0,0,0,0.5)]">

            {/* 1. TOP BAR: Mode Toggle & Status */}
            <div className="h-12 border-b border-zinc-800 flex items-center justify-between px-4 bg-zinc-900 shrink-0">
                <div className="flex items-center gap-4">
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">QC Console</span>
                    <div className="h-4 w-[1px] bg-zinc-700" />
                    <div className="flex bg-zinc-800 p-0.5 rounded-sm">
                        <button
                            onClick={() => setViewMode('short_form')}
                            className={cn(
                                "px-3 py-1 flex items-center gap-2 text-[9px] font-bold uppercase tracking-wider rounded-sm transition-all",
                                viewMode === 'short_form' ? "bg-zinc-600 text-white" : "text-zinc-500 hover:text-zinc-300"
                            )}
                        >
                            <LayoutList className="w-3 h-3" /> Clips
                        </button>
                        <button
                            onClick={() => setViewMode('long_form')}
                            className={cn(
                                "px-3 py-1 flex items-center gap-2 text-[9px] font-bold uppercase tracking-wider rounded-sm transition-all",
                                viewMode === 'long_form' ? "bg-zinc-600 text-white" : "text-zinc-500 hover:text-zinc-300"
                            )}
                        >
                            <LayoutTemplate className="w-3 h-3" /> Full Source
                        </button>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                        {deliverables.length} Items
                    </div>
                </div>
            </div>

            {/* 2. MAIN WORKSPACE: Split View */}
            <div className="flex-1 flex overflow-hidden">

                {/* LEFT: Video Player (Takes majority of space) */}
                <div className="flex-1 bg-black flex flex-col relative group">
                    <div className="flex-1 relative bg-black flex items-center justify-center">
                        {playingUrl ? (
                            isYouTube(playingUrl) ? (
                                <iframe
                                    src={getYouTubeEmbedUrl(playingUrl)}
                                    className="w-full h-full border-none"
                                    title="Video Preview"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                />
                            ) : (
                                <video
                                    key={playingUrl}
                                    src={playingUrl}
                                    controls
                                    className="max-w-full max-h-full w-auto h-auto"
                                    style={{ maxHeight: 'calc(100% - 60px)' }} // Leave room for controls
                                />
                            )
                        ) : (
                            <div className="text-zinc-600 flex flex-col items-center gap-2">
                                <Film className="w-12 h-12 opacity-20" />
                                <span className="text-xs font-mono uppercase">No source loaded</span>
                            </div>
                        )}

                        {/* Overlay Info (Active Clip Name) - Only if not YouTube */}
                        {viewMode === 'short_form' && activeClip && !isYouTube(playingUrl || '') && (
                            <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-md px-3 py-1.5 border-l-2 border-emerald-500 pointer-events-none">
                                <p className="text-xs font-bold uppercase tracking-wider text-white">{activeClip.title}</p>
                                <p className="text-[9px] font-mono text-emerald-400">{Math.floor(activeClip.durationSeconds / 60)}:{(activeClip.durationSeconds % 60).toString().padStart(2, '0')}</p>
                            </div>
                        )}
                    </div>

                    {/* Clip Actions Overlay (Bottom Center of Player) - "Head Up Display" */}
                    {viewMode === 'short_form' && activeClip && (
                        <div className="h-16 border-t border-zinc-800 bg-zinc-900 px-6 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className={cn(
                                    "px-2 py-1 text-[9px] font-black uppercase tracking-widest border",
                                    currentDecision === 'approved' ? "border-emerald-500 text-emerald-500 bg-emerald-500/10" :
                                        currentDecision === 'rejected' ? "border-red-500 text-red-500 bg-red-500/10" :
                                            currentDecision === 'flagged' ? "border-yellow-500 text-yellow-500 bg-yellow-500/10" :
                                                "border-zinc-600 text-zinc-400"
                                )}>
                                    {currentDecision}
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    onClick={() => !disabled && onDecision(activeClip.id, 'rejected')}
                                    className="h-9 px-4 rounded-none border-zinc-700 bg-transparent text-zinc-400 hover:bg-zinc-800 hover:text-red-400 hover:border-red-900 transition-all font-bold text-[10px] uppercase tracking-widest"
                                    disabled={disabled}
                                >
                                    <XCircle className="w-4 h-4 mr-2" /> Reject
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => !disabled && onDecision(activeClip.id, 'flagged')}
                                    className="h-9 px-4 rounded-none border-zinc-700 bg-transparent text-zinc-400 hover:bg-zinc-800 hover:text-yellow-400 hover:border-yellow-900 transition-all font-bold text-[10px] uppercase tracking-widest"
                                    disabled={disabled}
                                >
                                    <AlertTriangle className="w-4 h-4 mr-2" /> Flag
                                </Button>
                                <div className="w-[1px] h-6 bg-zinc-700 mx-2" />
                                <Button
                                    onClick={() => !disabled && onDecision(activeClip.id, 'approved')}
                                    className="h-9 px-6 rounded-none bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[10px] uppercase tracking-widest border-2 border-transparent hover:border-emerald-300"
                                    disabled={disabled}
                                >
                                    <CheckCircle2 className="w-4 h-4 mr-2" /> Approve
                                </Button>
                            </div>
                        </div>
                    )}
                </div>

                {/* RIGHT: Clip List / Playlist */}
                <div className="w-80 border-l border-zinc-800 bg-zinc-950 flex flex-col">
                    <div className="p-3 border-b border-zinc-800 bg-zinc-900/50">
                        <div className="relative">
                            <Search className="absolute left-2 top-2 w-3 h-3 text-zinc-500" />
                            <input
                                className="w-full bg-zinc-900 border border-zinc-800 text-zinc-300 text-xs pl-8 pr-2 py-1.5 focus:outline-none focus:border-zinc-700 placeholder:text-zinc-600 font-mono"
                                placeholder="Filter clips..."
                            />
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-2 space-y-2">
                        {deliverables.map(clip => {
                            const isActive = clip.id === activeClipId;
                            const status = decisions[clip.id] || 'pending';

                            return (
                                <div
                                    key={clip.id}
                                    onClick={() => { setActiveClipId(clip.id); setViewMode('short_form'); }}
                                    className={cn(
                                        "group flex gap-3 p-2 cursor-pointer border border-transparent transition-all hover:bg-zinc-900",
                                        isActive ? "bg-zinc-900 border-zinc-700" : "opacity-60 hover:opacity-100"
                                    )}
                                >
                                    {/* Thumbnail */}
                                    <div className="w-20 aspect-video bg-zinc-900 relative shrink-0 flex items-center justify-center border border-zinc-800">
                                        {clip.thumbnailUrls?.[0] ? (
                                            <img src={clip.thumbnailUrls[0]} className="w-full h-full object-cover" />
                                        ) : (
                                            <Film className="w-5 h-5 text-zinc-700" />
                                        )}
                                        {/* Status Indicator on Thumb */}
                                        <div className={cn(
                                            "absolute top-0 right-0 w-2 h-2",
                                            status === 'approved' ? "bg-emerald-500" :
                                                status === 'rejected' ? "bg-red-500" :
                                                    status === 'flagged' ? "bg-yellow-500" : "hidden"
                                        )} />
                                    </div>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                                        <h4 className={cn("text-xs font-bold truncate leading-tight", isActive ? "text-white" : "text-zinc-400 group-hover:text-zinc-200")}>
                                            {clip.title}
                                        </h4>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className="text-[9px] font-mono text-zinc-500">{Math.floor(clip.durationSeconds / 60)}:{(clip.durationSeconds % 60).toString().padStart(2, '0')}</span>
                                            {status !== 'pending' && <span className={cn("text-[9px] uppercase font-bold",
                                                status === 'approved' ? "text-emerald-500" :
                                                    status === 'rejected' ? "text-red-500" : "text-yellow-500"
                                            )}>{status}</span>}
                                        </div>
                                    </div>

                                    {/* Active Indicator */}
                                    {isActive && <div className="w-1 bg-white ml-1 self-stretch" />}
                                </div>
                            )
                        })}
                    </div>
                </div>

            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function isYouTube(url: string | undefined): boolean {
    if (!url) return false;
    return url.includes('youtube.com') || url.includes('youtu.be');
}

function getYouTubeEmbedUrl(url: string): string {
    // Basic parser, can be improved
    let videoId = '';
    if (url.includes('youtu.be')) {
        videoId = url.split('/').pop() || '';
    } else if (url.includes('youtube.com')) {
        const urlObj = new URL(url);
        videoId = urlObj.searchParams.get('v') || '';
    }
    return `https://www.youtube.com/embed/${videoId}`;
}
