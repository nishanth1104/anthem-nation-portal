import { supabase } from './supabaseClient';
import type { CalendarEntry, NewCalendarEntry } from '../types/features';
import { AppError, handleDatabaseError } from './errorHandling';
import { logger } from './logger';

/**
 * Get calendar entries for a date range
 */
export async function getCalendarEntries(
  startDate: Date,
  endDate: Date,
  accountId?: string
): Promise<CalendarEntry[]> {
  try {
    logger.info('Fetching calendar entries', { startDate, endDate, accountId });

    let query = supabase
      .from('content_calendar_entries')
      .select('*')
      .gte('scheduled_date', startDate.toISOString().split('T')[0])
      .lte('scheduled_date', endDate.toISOString().split('T')[0])
      .order('scheduled_date', { ascending: true });

    if (accountId) {
      query = query.eq('account_id', accountId);
    }

    const { data, error } = await query;

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching calendar entries', { error, startDate, endDate });
    throw error;
  }
}

/**
 * Create a new calendar entry
 */
export async function createCalendarEntry(entry: NewCalendarEntry): Promise<CalendarEntry> {
  try {
    logger.info('Creating calendar entry', entry);

    const { data, error } = await supabase
      .from('content_calendar_entries')
      .insert(entry)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Failed to create calendar entry', 'CALENDAR_CREATE_FAILED', 500);
    }

    logger.info('Calendar entry created', { id: data.id });
    return data;
  } catch (error) {
    logger.error('Error creating calendar entry', { error, entry });
    throw error;
  }
}

/**
 * Update a calendar entry
 */
export async function updateCalendarEntry(
  id: string,
  updates: Partial<Omit<CalendarEntry, 'id' | 'created_at'>>
): Promise<CalendarEntry> {
  try {
    logger.info('Updating calendar entry', { id, updates });

    const { data, error } = await supabase
      .from('content_calendar_entries')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Calendar entry not found', 'CALENDAR_NOT_FOUND', 404);
    }

    logger.info('Calendar entry updated', { id });
    return data;
  } catch (error) {
    logger.error('Error updating calendar entry', { error, id });
    throw error;
  }
}

/**
 * Delete a calendar entry
 */
export async function deleteCalendarEntry(id: string): Promise<void> {
  try {
    logger.info('Deleting calendar entry', { id });

    const { error } = await supabase.from('content_calendar_entries').delete().eq('id', id);

    if (error) throw handleDatabaseError(error);

    logger.info('Calendar entry deleted', { id });
  } catch (error) {
    logger.error('Error deleting calendar entry', { error, id });
    throw error;
  }
}

/**
 * Get entries for a specific month
 */
export async function getMonthEntries(
  year: number,
  month: number,
  accountId?: string
): Promise<CalendarEntry[]> {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0);
  return getCalendarEntries(startDate, endDate, accountId);
}

/**
 * Get entries for a specific week
 */
export async function getWeekEntries(
  startDate: Date,
  accountId?: string
): Promise<CalendarEntry[]> {
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 6);
  return getCalendarEntries(startDate, endDate, accountId);
}
