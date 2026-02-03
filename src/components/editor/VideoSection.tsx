import { LongFormVideo, ShortFormVideo, IngestionPortalPayload, ClientSubmissionPayload } from '@/lib/types';
import { Play, Download, Upload, Grid3X3, List, ChevronLeft, ChevronRight, FolderOpen, ExternalLink, FileVideo } from 'lucide-react';
import { useState, useRef } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface VideoSectionProps {
    longFormVideo?: LongFormVideo;
    shortFormVideos?: ShortFormVideo[];
    minimized?: boolean;
    onAddVideo?: () => void;
    // NEW: Source content from client submission (Step 1)
    clientSubmission?: ClientSubmissionPayload;
    // NEW: Editor's working folder/files from ingestion (Step 2)
    editorIngestion?: IngestionPortalPayload;
}

export function VideoSection({ 
    longFormVideo, 
    shortFormVideos = [], 
    minimized = false, 
    onAddVideo,
    clientSubmission,
    editorIngestion,
}: VideoSectionProps) {
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const scrollRef = useRef<HTMLDivElement>(null);

    const formatDuration = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
        });
    };

    const scrollLeft = () => {
        if (scrollRef.current) {
            scrollRef.current.scrollBy({ left: -200, behavior: 'smooth' });
        }
    };

    const scrollRight = () => {
        if (scrollRef.current) {
            scrollRef.current.scrollBy({ left: 200, behavior: 'smooth' });
        }
    };

    // Minimized view - just thumbnail strip
    if (minimized) {
        return (
            <div className="flex items-center gap-2 p-3 bg-zinc-50 rounded-lg">
                {/* Long form thumbnail */}
                {longFormVideo && (
                    <div className="relative w-16 h-10 rounded overflow-hidden flex-shrink-0">
                        {longFormVideo.thumbnailUrl ? (
                            <img
                                src={longFormVideo.thumbnailUrl}
                                alt={longFormVideo.title}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <div className="w-full h-full bg-zinc-200 flex items-center justify-center">
                                <Play className="w-4 h-4 text-zinc-400" />
                            </div>
                        )}
                    </div>
                )}
                
                {/* Short form count */}
                <span className="text-xs text-zinc-500">
                    {longFormVideo ? '1 Long' : '0 Long'} + {shortFormVideos.length} Short
                </span>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Source Content Section - Client Submission + Editor Working Folder */}
            {(clientSubmission?.driveLink || editorIngestion?.driveLink || (editorIngestion?.uploadedFileIds?.length ?? 0) > 0) && (
                <div className="bg-white rounded-xl shadow-sm border border-zinc-100 overflow-hidden">
                    <div className="px-4 py-3 border-b border-zinc-100">
                        <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Source Content</h4>
                    </div>
                    
                    <div className="p-4 space-y-4">
                        {/* Client Submitted Source */}
                        {clientSubmission?.driveLink && (
                            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-100">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                                        <FolderOpen className="w-5 h-5 text-blue-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-blue-900">Client Source</p>
                                        <p className="text-xs text-blue-600">
                                            {clientSubmission.mode === 'media_hub' ? 'Media Hub' : 'Google Drive'}
                                        </p>
                                    </div>
                                </div>
                                <a
                                    href={clientSubmission.driveLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition-colors"
                                >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                    Open
                                </a>
                            </div>
                        )}
                        
                        {/* Editor Working Folder */}
                        {editorIngestion?.driveLink && (
                            <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg border border-emerald-100">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                                        <FolderOpen className="w-5 h-5 text-emerald-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-emerald-900">Working Folder</p>
                                        <p className="text-xs text-emerald-600">Editor's organized assets</p>
                                    </div>
                                </div>
                                <a
                                    href={editorIngestion.driveLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white text-xs font-medium rounded-lg hover:bg-emerald-700 transition-colors"
                                >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                    Open
                                </a>
                            </div>
                        )}
                        
                        {/* Editor Uploaded Files */}
                        {editorIngestion?.mode === 'upload' && (editorIngestion?.uploadedFileIds?.length ?? 0) > 0 && (
                            <div className="p-3 bg-zinc-50 rounded-lg border border-zinc-200">
                                <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">
                                    Uploaded Files ({editorIngestion.uploadedFileIds?.length})
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {editorIngestion.uploadedFileIds?.slice(0, 5).map((fileName) => (
                                        <div 
                                            key={fileName}
                                            className="flex items-center gap-1.5 px-2 py-1 bg-white rounded border border-zinc-200"
                                        >
                                            <FileVideo className="w-3.5 h-3.5 text-zinc-400" />
                                            <span className="text-xs text-zinc-600 truncate max-w-[120px]">
                                                {fileName}
                                            </span>
                                        </div>
                                    ))}
                                    {(editorIngestion.uploadedFileIds?.length ?? 0) > 5 && (
                                        <span className="text-xs text-zinc-400 self-center">
                                            +{(editorIngestion.uploadedFileIds?.length ?? 0) - 5} more
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Long Form Video */}
            {longFormVideo && (
                <div className="bg-white rounded-xl shadow-sm border border-zinc-100 overflow-hidden">
                    <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between">
                        <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Long Form</h4>
                        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1.5">
                            <Download className="w-3.5 h-3.5" />
                            Download
                        </Button>
                    </div>
                    
                    <div className="p-4">
                        <div className="relative aspect-video bg-zinc-100 rounded-lg overflow-hidden group cursor-pointer">
                            {longFormVideo.thumbnailUrl ? (
                                <img
                                    src={longFormVideo.thumbnailUrl}
                                    alt={longFormVideo.title}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-100 to-zinc-200">
                                    <Play className="w-16 h-16 text-zinc-300" />
                                </div>
                            )}
                            
                            {/* Play overlay */}
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all duration-200 flex items-center justify-center">
                                <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-white/90 backdrop-blur-sm rounded-full p-4 shadow-lg">
                                    <Play className="w-8 h-8 text-zinc-900" fill="currentColor" />
                                </div>
                            </div>
                            
                            {/* Duration badge */}
                            <div className="absolute bottom-3 right-3 px-2 py-1 bg-black/80 text-white text-xs font-medium rounded">
                                {formatDuration(longFormVideo.duration)}
                            </div>
                        </div>

                        {/* Metadata - Expandable */}
                        <div className="mt-3 flex items-center justify-between">
                            <div>
                                <h5 className="text-sm font-medium text-zinc-900">{longFormVideo.title}</h5>
                                <p className="text-xs text-zinc-400 mt-0.5">
                                    Uploaded {formatDate(longFormVideo.uploadDate)}
                                </p>
                            </div>
                            <span className={cn(
                                "px-2 py-0.5 text-[10px] font-medium uppercase rounded-full",
                                longFormVideo.status === 'ready' && "bg-emerald-50 text-emerald-600",
                                longFormVideo.status === 'processing' && "bg-amber-50 text-amber-600",
                                longFormVideo.status === 'archived' && "bg-zinc-100 text-zinc-500"
                            )}>
                                {longFormVideo.status}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Short Form Videos */}
            <div className="bg-white rounded-xl shadow-sm border border-zinc-100 overflow-hidden">
                <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                            Short Form
                        </h4>
                        <span className="text-xs text-zinc-400">
                            {shortFormVideos.length} videos
                        </span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                        {/* View Toggle */}
                        <div className="flex items-center bg-zinc-100 rounded-lg p-0.5">
                            <button
                                onClick={() => setViewMode('grid')}
                                className={cn(
                                    "p-1.5 rounded-md transition-colors",
                                    viewMode === 'grid' ? "bg-white shadow-sm" : "text-zinc-400 hover:text-zinc-600"
                                )}
                            >
                                <Grid3X3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                                onClick={() => setViewMode('list')}
                                className={cn(
                                    "p-1.5 rounded-md transition-colors",
                                    viewMode === 'list' ? "bg-white shadow-sm" : "text-zinc-400 hover:text-zinc-600"
                                )}
                            >
                                <List className="w-3.5 h-3.5" />
                            </button>
                        </div>
                        
                        {onAddVideo && (
                            <Button variant="ghost" size="sm" className="h-7 text-xs gap-1.5" onClick={onAddVideo}>
                                <Upload className="w-3.5 h-3.5" />
                                Add
                            </Button>
                        )}
                    </div>
                </div>

                <div className="p-4">
                    {shortFormVideos.length === 0 ? (
                        <div className="py-12 text-center">
                            <Play className="w-10 h-10 text-zinc-200 mx-auto mb-3" />
                            <p className="text-sm text-zinc-400">No short form videos yet</p>
                        </div>
                    ) : viewMode === 'grid' ? (
                        /* Grid View */
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                            {shortFormVideos.map((video) => (
                                <ShortFormVideoCard key={video.id} video={video} />
                            ))}
                        </div>
                    ) : (
                        /* Horizontal Scroll View */
                        <div className="relative">
                            <button
                                onClick={scrollLeft}
                                className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 bg-white/90 backdrop-blur-sm shadow-lg rounded-full flex items-center justify-center text-zinc-600 hover:text-zinc-900 transition-colors"
                            >
                                <ChevronLeft className="w-5 h-5" />
                            </button>
                            
                            <div
                                ref={scrollRef}
                                className="flex gap-3 overflow-x-auto scrollbar-hide px-4 -mx-4"
                                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                            >
                                {shortFormVideos.map((video) => (
                                    <div key={video.id} className="flex-shrink-0 w-32">
                                        <ShortFormVideoCard video={video} />
                                    </div>
                                ))}
                            </div>
                            
                            <button
                                onClick={scrollRight}
                                className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 bg-white/90 backdrop-blur-sm shadow-lg rounded-full flex items-center justify-center text-zinc-600 hover:text-zinc-900 transition-colors"
                            >
                                <ChevronRight className="w-5 h-5" />
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function ShortFormVideoCard({ video }: { video: ShortFormVideo }) {
    const getStatusColor = (status: string) => {
        switch (status) {
            case 'delivered': return 'bg-emerald-50 text-emerald-600';
            case 'approved': return 'bg-blue-50 text-blue-600';
            case 'review': return 'bg-amber-50 text-amber-600';
            case 'editing': return 'bg-zinc-100 text-zinc-500';
            default: return 'bg-zinc-100 text-zinc-500';
        }
    };

    const getPlatformIcon = (platform: string) => {
        // Simple text abbreviations for platforms
        const abbrev: Record<string, string> = {
            'Instagram Reel': 'IG',
            'TikTok': 'TT',
            'YouTube Short': 'YT',
            'Instagram Story': 'IS',
            'LinkedIn': 'LI',
            'X': 'X',
        };
        return abbrev[platform] || platform.charAt(0);
    };

    return (
        <div className="group cursor-pointer">
            <div className="relative aspect-[9/16] bg-zinc-100 rounded-lg overflow-hidden">
                {video.thumbnailUrl ? (
                    <img
                        src={video.thumbnailUrl}
                        alt={video.platform}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-100 to-zinc-200">
                        <Play className="w-8 h-8 text-zinc-300" />
                    </div>
                )}
                
                {/* Play overlay */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all duration-200 flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-white/90 backdrop-blur-sm rounded-full p-2 shadow-lg">
                        <Play className="w-4 h-4 text-zinc-900" fill="currentColor" />
                    </div>
                </div>
                
                {/* Duration */}
                <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/80 text-white text-[10px] font-medium rounded">
                    {video.duration}s
                </div>
                
                {/* Platform badge */}
                <div className="absolute top-2 left-2 w-6 h-6 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center text-[10px] font-bold text-zinc-700">
                    {getPlatformIcon(video.platform)}
                </div>
            </div>
            
            <div className="mt-2">
                <p className="text-xs font-medium text-zinc-700 truncate">{video.platform}</p>
                <div className="flex items-center justify-between mt-1">
                    <span className={cn(
                        "px-1.5 py-0.5 text-[9px] font-medium uppercase rounded",
                        getStatusColor(video.status)
                    )}>
                        {video.status}
                    </span>
                </div>
            </div>
        </div>
    );
}
