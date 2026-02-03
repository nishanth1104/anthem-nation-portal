import { useState } from 'react';
import { MessageSquare, ChevronDown, ChevronUp, User, Clock, Check, CheckCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ClientNote } from '@/lib/types';
import { Button } from '@/components/ui/button';

interface ClientNotesPanelProps {
    notes: ClientNote[];
    onMarkAsRead?: (noteId: string) => void;
    collapsed?: boolean;
    onToggleCollapse?: () => void;
}

export function ClientNotesPanel({
    notes,
    onMarkAsRead,
    collapsed = false,
    onToggleCollapse,
}: ClientNotesPanelProps) {
    const unreadCount = notes.filter(n => !n.isRead).length;

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;
        
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
        });
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-zinc-100 overflow-hidden">
            {/* Header */}
            <button
                onClick={onToggleCollapse}
                className="w-full px-4 py-3 border-b border-zinc-100 flex items-center justify-between hover:bg-zinc-50 transition-colors"
            >
                <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-zinc-400" />
                    <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                        Client Notes
                    </h4>
                    {unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 bg-blue-500 text-white text-[10px] font-bold rounded-full">
                            {unreadCount}
                        </span>
                    )}
                </div>
                {collapsed ? (
                    <ChevronDown className="w-4 h-4 text-zinc-400" />
                ) : (
                    <ChevronUp className="w-4 h-4 text-zinc-400" />
                )}
            </button>

            {/* Content */}
            {!collapsed && (
                <div className="max-h-80 overflow-y-auto">
                    {notes.length === 0 ? (
                        <div className="p-8 text-center">
                            <MessageSquare className="w-10 h-10 text-zinc-200 mx-auto mb-3" />
                            <p className="text-sm text-zinc-400">No notes from client yet</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-zinc-100">
                            {notes.map((note) => (
                                <NoteItem
                                    key={note.id}
                                    note={note}
                                    onMarkAsRead={onMarkAsRead}
                                />
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function NoteItem({
    note,
    onMarkAsRead,
}: {
    note: ClientNote;
    onMarkAsRead?: (noteId: string) => void;
}) {
    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;
        
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
        });
    };

    return (
        <div 
            className={cn(
                "p-4 transition-colors",
                !note.isRead && "bg-blue-50/50"
            )}
        >
            <div className="flex items-start gap-3">
                {/* Avatar */}
                <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                    note.isFromClient ? "bg-indigo-100" : "bg-zinc-100"
                )}>
                    <User className={cn(
                        "w-4 h-4",
                        note.isFromClient ? "text-indigo-600" : "text-zinc-500"
                    )} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium text-zinc-900">
                            {note.authorName || 'Client'}
                        </span>
                        {note.isFromClient && (
                            <span className="px-1.5 py-0.5 bg-indigo-100 text-indigo-600 text-[9px] font-semibold uppercase rounded">
                                Client
                            </span>
                        )}
                    </div>
                    
                    <p className="text-sm text-zinc-600 whitespace-pre-wrap break-words">
                        {note.content}
                    </p>
                    
                    <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-1 text-xs text-zinc-400">
                            <Clock className="w-3 h-3" />
                            {formatDate(note.createdAt)}
                        </div>
                        
                        {!note.isRead && onMarkAsRead && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 text-xs text-zinc-400 hover:text-zinc-600"
                                onClick={() => onMarkAsRead(note.id)}
                            >
                                <Check className="w-3 h-3 mr-1" />
                                Mark read
                            </Button>
                        )}
                        
                        {note.isRead && (
                            <div className="flex items-center gap-1 text-xs text-zinc-300">
                                <CheckCheck className="w-3 h-3" />
                                Read
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

// Compact version for inline display
export function ClientNotesInline({
    notes,
    maxDisplay = 2,
}: {
    notes: ClientNote[];
    maxDisplay?: number;
}) {
    const unreadNotes = notes.filter(n => !n.isRead);
    const displayNotes = unreadNotes.slice(0, maxDisplay);
    const remainingCount = unreadNotes.length - displayNotes.length;

    if (displayNotes.length === 0) return null;

    return (
        <div className="space-y-2">
            {displayNotes.map((note) => (
                <div
                    key={note.id}
                    className="p-3 bg-blue-50 rounded-lg border border-blue-100"
                >
                    <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium text-blue-700">
                            {note.authorName || 'Client'}
                        </span>
                        <span className="text-[10px] text-blue-400">
                            {new Date(note.createdAt).toLocaleDateString()}
                        </span>
                    </div>
                    <p className="text-sm text-blue-800 line-clamp-2">
                        {note.content}
                    </p>
                </div>
            ))}
            {remainingCount > 0 && (
                <p className="text-xs text-blue-600 font-medium">
                    +{remainingCount} more note{remainingCount > 1 ? 's' : ''}
                </p>
            )}
        </div>
    );
}
