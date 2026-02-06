import React from 'react';
import { Badge } from '@/components/ui/badge';
import { useDraggable } from '@dnd-kit/core';
import { GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CalendarEntry as CalendarEntryType } from '@/types/features';

interface CalendarEntryProps {
  entry: CalendarEntryType;
  draggable?: boolean;
  onClick?: (entry: CalendarEntryType) => void;
}

/**
 * CalendarEntry component - Individual draggable entry card/pill
 * Displays entry with status badge and handles drag operations
 */
export default function CalendarEntry({ entry, draggable = true, onClick }: CalendarEntryProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: entry.id,
    disabled: !draggable,
    data: entry
  });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'published':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'completed':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'in_progress':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'planned':
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'relative group border rounded-md p-2 text-xs transition-all cursor-pointer',
        getStatusColor(entry.status),
        isDragging && 'opacity-50 z-50',
        draggable && 'hover:shadow-md'
      )}
      onClick={() => onClick?.(entry)}
    >
      {draggable && (
        <div
          {...listeners}
          {...attributes}
          className="absolute left-0 top-0 bottom-0 w-6 flex items-center justify-center cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <GripVertical className="h-3 w-3" />
        </div>
      )}
      <div className={cn('truncate', draggable && 'pl-6')}>
        <p className="font-medium">{entry.notes || 'Untitled Entry'}</p>
      </div>
    </div>
  );
}
