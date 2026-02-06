import React from 'react';
import { format, isSameDay, isSameMonth } from 'date-fns';
import { useDroppable } from '@dnd-kit/core';
import { cn } from '@/lib/utils';
import CalendarEntry from './CalendarEntry';
import type { CalendarEntry as CalendarEntryType } from '@/types/features';

interface CalendarGridProps {
  days: Date[];
  currentMonth: Date;
  entries: CalendarEntryType[];
  onDateClick: (date: Date) => void;
  onEntryClick: (entry: CalendarEntryType) => void;
  getEntriesForDate: (date: Date) => CalendarEntryType[];
}

/**
 * CalendarGrid component - Displays the month grid with drag-and-drop support
 * Handles date clicks and entry rendering with color-coded status
 */
export default function CalendarGrid({
  days,
  currentMonth,
  entries,
  onDateClick,
  onEntryClick,
  getEntriesForDate
}: CalendarGridProps) {
  const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="grid grid-cols-7 gap-2">
      {/* Day Headers */}
      {dayHeaders.map((day) => (
        <div key={day} className="text-center font-semibold text-muted-foreground py-2">
          {day}
        </div>
      ))}

      {/* Calendar Days */}
      {days.map((day) => {
        const dayEntries = getEntriesForDate(day);
        const isToday = isSameDay(day, new Date());
        const isCurrentMonth = isSameMonth(day, currentMonth);

        return (
          <CalendarDay
            key={day.toISOString()}
            day={day}
            isToday={isToday}
            isCurrentMonth={isCurrentMonth}
            entries={dayEntries}
            onDateClick={onDateClick}
            onEntryClick={onEntryClick}
          />
        );
      })}
    </div>
  );
}

interface CalendarDayProps {
  day: Date;
  isToday: boolean;
  isCurrentMonth: boolean;
  entries: CalendarEntryType[];
  onDateClick: (date: Date) => void;
  onEntryClick: (entry: CalendarEntryType) => void;
}

function CalendarDay({
  day,
  isToday,
  isCurrentMonth,
  entries,
  onDateClick,
  onEntryClick
}: CalendarDayProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: day.toISOString(),
    data: { date: day }
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'min-h-[100px] border rounded-lg p-2 cursor-pointer transition-all',
        isToday && 'border-primary bg-primary/5 ring-2 ring-primary/20',
        !isToday && 'border-border hover:bg-accent',
        !isCurrentMonth && 'bg-muted/50 text-muted-foreground',
        isOver && 'bg-primary/10 border-primary'
      )}
      onClick={() => onDateClick(day)}
    >
      <div className="text-right mb-1">
        <span
          className={cn(
            'text-sm',
            isToday && 'font-bold text-primary'
          )}
        >
          {format(day, 'd')}
        </span>
      </div>

      {/* Entry Pills */}
      <div className="space-y-1" onClick={(e) => e.stopPropagation()}>
        {entries.slice(0, 3).map((entry) => (
          <CalendarEntry
            key={entry.id}
            entry={entry}
            draggable={true}
            onClick={onEntryClick}
          />
        ))}
        {entries.length > 3 && (
          <div className="text-xs text-muted-foreground px-2">
            +{entries.length - 3} more
          </div>
        )}
      </div>
    </div>
  );
}
