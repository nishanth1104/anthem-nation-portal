
import { MessageSquare, Image, Share } from 'lucide-react';

interface VideoCardProps {
    title: string;
    type: string;
    duration: string;
    thumbnailUrl: string;
    onAction: (action: string) => void;
}

export function VideoCard({ title, type, duration, thumbnailUrl, onAction }: VideoCardProps) {
    return (
        <div className="bg-white border border-gray-200 rounded-none overflow-hidden hover:border-gray-300 transition-colors group">
            {/* Thumbnail */}
            <div className="aspect-video bg-gray-100 relative cursor-pointer" onClick={() => onAction('preview')}>
                {thumbnailUrl ? (
                    <img src={thumbnailUrl} alt={title} className="w-full h-full object-cover" />
                ) : (
                    <div className="flex items-center justify-center h-full text-gray-300">
                        <Image className="w-8 h-8" />
                    </div>
                )}
                <div className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] px-1.5 py-0.5 font-medium">
                    {duration}
                </div>
            </div>

            {/* Info */}
            <div className="p-4">
                <h3 className="font-medium text-sm text-gray-900 truncate mb-1" title={title}>{title}</h3>
                <p className="text-xs text-gray-500 mb-3">{type} • <span className="text-gray-400">Delivered</span></p>

                {/* Quick Tools */}
                <div className="flex items-center gap-4 border-t border-gray-50 pt-3">
                    <button
                        onClick={() => onAction('caption')}
                        className="text-gray-400 hover:text-gray-900 transition-colors"
                        title="Caption"
                    >
                        <MessageSquare className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => onAction('thumbnail')}
                        className="text-gray-400 hover:text-gray-900 transition-colors"
                        title="Thumbnail"
                    >
                        <Image className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => onAction('distribute')}
                        className="text-gray-400 hover:text-gray-900 transition-colors"
                        title="Distribute"
                    >
                        <Share className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}
