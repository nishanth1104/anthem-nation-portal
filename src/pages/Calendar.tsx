import React, { useState, useEffect } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from 'date-fns';
import { DndContext, DragEndEvent, closestCenter } from '@dnd-kit/core';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import CalendarGrid from '@/components/calendar/CalendarGrid';
import ScheduleModal from '@/components/calendar/ScheduleModal';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorDisplay from '@/components/shared/ErrorDisplay';
import { getCalendarEntries, createCalendarEntry, updateCalendarEntry, deleteCalendarEntry } from '@/lib/calendar';
import { CalendarIcon, Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import type { CalendarEntry } from '@/types/features';
import { logger } from '@/lib/logger';

/**
 * Calendar page - Content calendar with drag-and-drop scheduling
 * Allows users to plan and schedule content across all platforms
 */
export default function Calendar() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [entries, setEntries] = useState<CalendarEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<CalendarEntry | null>(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  useEffect(() => {
    if (profile?.account_id) {
      loadCalendarEntries();
    }
  }, [currentDate, profile]);

  const loadCalendarEntries = async () => {
    try {
      setLoading(true);
      setError(null);
      const start = startOfMonth(currentDate);
      const end = endOfMonth(currentDate);
      const data = await getCalendarEntries(start, end);
      setEntries(data);
    } catch (err) {
      setError(err as Error);
      logger.error('Error loading calendar entries', { error: err });
    } finally {
      setLoading(false);
    }
  };

  const monthDays = eachDayOfInterval({
    start: startOfMonth(currentDate),
    end: endOfMonth(currentDate),
  });

  const getEntriesForDate = (date: Date) => {
    return entries.filter((entry) =>
      isSameDay(new Date(entry.scheduled_date), date)
    );
  };

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    setShowScheduleModal(true);
  };

  const handleEntryClick = (entry: CalendarEntry) => {
    setSelectedEntry(entry);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const entryId = active.id as string;
    const newDateStr = over.id as string;
    const newDate = new Date(newDateStr);

    try {
      await updateCalendarEntry(entryId, {
        scheduled_date: format(newDate, 'yyyy-MM-dd')
      });

      // Update local state
      setEntries(entries.map(entry =>
        entry.id === entryId
          ? { ...entry, scheduled_date: format(newDate, 'yyyy-MM-dd') }
          : entry
      ));

      toast({
        title: 'Entry Rescheduled',
        description: `Moved to ${format(newDate, 'MMM d, yyyy')}`
      });
    } catch (err) {
      toast({
        title: 'Error Rescheduling',
        description: (err as Error).message,
        variant: 'destructive'
      });
    }
  };

  const handleSchedule = async (entry: any) => {
    try {
      const newEntry = await createCalendarEntry(entry);
      setEntries([...entries, newEntry]);
      toast({
        title: 'Content Scheduled',
        description: `Scheduled for ${format(new Date(entry.scheduled_date), 'MMM d, yyyy')}`
      });
    } catch (err) {
      toast({
        title: 'Error Scheduling',
        description: (err as Error).message,
        variant: 'destructive'
      });
      throw err;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <CalendarIcon className="h-8 w-8" />
              Content Calendar
            </h1>
            <p className="text-muted-foreground mt-1">
              Plan and schedule your content across all platforms
            </p>
          </div>
          <Button onClick={() => setShowScheduleModal(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Schedule Content
          </Button>
        </div>

        {/* Calendar Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl">
                {format(currentDate, 'MMMM yyyy')}
              </CardTitle>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={goToPreviousMonth}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="default" size="sm" onClick={goToToday}>
                  Today
                </Button>
                <Button variant="outline" size="sm" onClick={goToNextMonth}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <LoadingSpinner text="Loading calendar..." />
            ) : error ? (
              <ErrorDisplay error={error} onRetry={loadCalendarEntries} />
            ) : (
              <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <CalendarGrid
                  days={monthDays}
                  currentMonth={currentDate}
                  entries={entries}
                  onDateClick={handleDateClick}
                  onEntryClick={handleEntryClick}
                  getEntriesForDate={getEntriesForDate}
                />
              </DndContext>
            )}
          </CardContent>
        </Card>

        {/* Selected Entry Details */}
        {selectedEntry && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Entry Details</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedEntry(null)}
                >
                  Close
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">Scheduled Date</p>
                  <p className="font-medium">
                    {format(new Date(selectedEntry.scheduled_date), 'MMMM d, yyyy')}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <p className="font-medium capitalize">{selectedEntry.status}</p>
                </div>
                {selectedEntry.notes && (
                  <div>
                    <p className="text-sm text-muted-foreground">Notes</p>
                    <p className="font-medium">{selectedEntry.notes}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Schedule Modal */}
        <ScheduleModal
          open={showScheduleModal}
          onOpenChange={setShowScheduleModal}
          initialDate={selectedDate || undefined}
          accountId={profile?.account_id || ''}
          onSchedule={handleSchedule}
        />
      </div>
    </DashboardLayout>
  );
}
