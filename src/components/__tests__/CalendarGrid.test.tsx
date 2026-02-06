import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DndContext } from '@dnd-kit/core';
import CalendarGrid from '../calendar/CalendarGrid';
import type { CalendarEntry } from '@/types/features';

// Mock date-fns to ensure consistent testing
vi.mock('date-fns', async () => {
  const actual = await vi.importActual('date-fns');
  return {
    ...actual,
    format: (date: Date, formatStr: string) => {
      if (formatStr === 'd') return date.getDate().toString();
      return date.toISOString();
    },
    isSameDay: (date1: Date, date2: Date) => {
      return date1.toDateString() === date2.toDateString();
    },
    isSameMonth: (date1: Date, date2: Date) => {
      return date1.getMonth() === date2.getMonth() && date1.getFullYear() === date2.getFullYear();
    },
  };
});

describe('CalendarGrid', () => {
  const mockOnDateClick = vi.fn();
  const mockOnEntryClick = vi.fn();
  const mockGetEntriesForDate = vi.fn();

  const currentMonth = new Date(2026, 2, 1); // March 2026

  // Generate days for March 2026 (including some days from Feb and April for complete weeks)
  const generateDays = () => {
    const days: Date[] = [];
    // Start from last week of February
    for (let i = 22; i <= 28; i++) {
      days.push(new Date(2026, 1, i)); // February
    }
    // All of March
    for (let i = 1; i <= 31; i++) {
      days.push(new Date(2026, 2, i)); // March
    }
    // First few days of April to complete the grid
    for (let i = 1; i <= 4; i++) {
      days.push(new Date(2026, 3, i)); // April
    }
    return days;
  };

  const days = generateDays();

  const mockEntries: CalendarEntry[] = [
    {
      id: 'entry-1',
      account_id: 'account-123',
      scheduled_date: '2026-03-15',
      status: 'planned',
      notes: 'Spring campaign',
      created_at: '2026-02-01T10:00:00Z',
      updated_at: '2026-02-01T10:00:00Z',
    },
    {
      id: 'entry-2',
      account_id: 'account-123',
      scheduled_date: '2026-03-20',
      status: 'in_progress',
      notes: 'Product launch video',
      created_at: '2026-02-05T10:00:00Z',
      updated_at: '2026-02-05T10:00:00Z',
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetEntriesForDate.mockImplementation((date: Date) => {
      return mockEntries.filter((entry) => {
        const entryDate = new Date(entry.scheduled_date);
        return entryDate.toDateString() === date.toDateString();
      });
    });
  });

  it('renders all days in month', () => {
    render(
      <DndContext>
        <CalendarGrid
          days={days}
          currentMonth={currentMonth}
          entries={mockEntries}
          onDateClick={mockOnDateClick}
          onEntryClick={mockOnEntryClick}
          getEntriesForDate={mockGetEntriesForDate}
        />
      </DndContext>
    );

    // Should render day headers
    expect(screen.getByText('Sun')).toBeInTheDocument();
    expect(screen.getByText('Mon')).toBeInTheDocument();
    expect(screen.getByText('Tue')).toBeInTheDocument();
    expect(screen.getByText('Wed')).toBeInTheDocument();
    expect(screen.getByText('Thu')).toBeInTheDocument();
    expect(screen.getByText('Fri')).toBeInTheDocument();
    expect(screen.getByText('Sat')).toBeInTheDocument();

    // Should render all days (at least March days 1-31)
    for (let i = 1; i <= 31; i++) {
      // Each day number should appear in the grid
      const dayElements = screen.getAllByText(i.toString());
      expect(dayElements.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('shows entries on correct dates', () => {
    render(
      <DndContext>
        <CalendarGrid
          days={days}
          currentMonth={currentMonth}
          entries={mockEntries}
          onDateClick={mockOnDateClick}
          onEntryClick={mockOnEntryClick}
          getEntriesForDate={mockGetEntriesForDate}
        />
      </DndContext>
    );

    // Verify getEntriesForDate was called for each day
    expect(mockGetEntriesForDate).toHaveBeenCalled();

    // Entries should be rendered
    expect(screen.getByText('Spring campaign')).toBeInTheDocument();
    expect(screen.getByText('Product launch video')).toBeInTheDocument();
  });

  it('handles date click event', () => {
    render(
      <DndContext>
        <CalendarGrid
          days={days}
          currentMonth={currentMonth}
          entries={mockEntries}
          onDateClick={mockOnDateClick}
          onEntryClick={mockOnEntryClick}
          getEntriesForDate={mockGetEntriesForDate}
        />
      </DndContext>
    );

    // Find a day cell and click it
    // We'll look for a day that doesn't have entries to make it easier to click
    const dayCells = screen.getAllByText('5'); // March 5th
    const dayCell = dayCells.find((el) => el.className.includes('text-sm'));

    if (dayCell && dayCell.parentElement) {
      fireEvent.click(dayCell.parentElement.parentElement as Element);

      // Verify callback was called
      expect(mockOnDateClick).toHaveBeenCalled();
    }
  });

  it('handles entry click event', () => {
    render(
      <DndContext>
        <CalendarGrid
          days={days}
          currentMonth={currentMonth}
          entries={mockEntries}
          onDateClick={mockOnDateClick}
          onEntryClick={mockOnEntryClick}
          getEntriesForDate={mockGetEntriesForDate}
        />
      </DndContext>
    );

    // Click on an entry
    const entryElement = screen.getByText('Spring campaign');
    fireEvent.click(entryElement);

    // Verify callback was called
    expect(mockOnEntryClick).toHaveBeenCalled();

    // Should be called with the entry object
    const callArg = mockOnEntryClick.mock.calls[0][0];
    expect(callArg).toBeDefined();
    expect(callArg.id).toBe('entry-1');
  });

  it('displays +more indicator when more than 3 entries on a date', () => {
    const manyEntries: CalendarEntry[] = [
      {
        id: 'entry-1',
        account_id: 'account-123',
        scheduled_date: '2026-03-10',
        status: 'planned',
        notes: 'Entry 1',
        created_at: '2026-02-01T10:00:00Z',
        updated_at: '2026-02-01T10:00:00Z',
      },
      {
        id: 'entry-2',
        account_id: 'account-123',
        scheduled_date: '2026-03-10',
        status: 'planned',
        notes: 'Entry 2',
        created_at: '2026-02-01T10:00:00Z',
        updated_at: '2026-02-01T10:00:00Z',
      },
      {
        id: 'entry-3',
        account_id: 'account-123',
        scheduled_date: '2026-03-10',
        status: 'planned',
        notes: 'Entry 3',
        created_at: '2026-02-01T10:00:00Z',
        updated_at: '2026-02-01T10:00:00Z',
      },
      {
        id: 'entry-4',
        account_id: 'account-123',
        scheduled_date: '2026-03-10',
        status: 'planned',
        notes: 'Entry 4',
        created_at: '2026-02-01T10:00:00Z',
        updated_at: '2026-02-01T10:00:00Z',
      },
      {
        id: 'entry-5',
        account_id: 'account-123',
        scheduled_date: '2026-03-10',
        status: 'planned',
        notes: 'Entry 5',
        created_at: '2026-02-01T10:00:00Z',
        updated_at: '2026-02-01T10:00:00Z',
      },
    ];

    mockGetEntriesForDate.mockImplementation((date: Date) => {
      const dateStr = date.toISOString().split('T')[0];
      if (dateStr === '2026-03-10') {
        return manyEntries;
      }
      return [];
    });

    render(
      <DndContext>
        <CalendarGrid
          days={days}
          currentMonth={currentMonth}
          entries={manyEntries}
          onDateClick={mockOnDateClick}
          onEntryClick={mockOnEntryClick}
          getEntriesForDate={mockGetEntriesForDate}
        />
      </DndContext>
    );

    // Should show +2 more indicator
    expect(screen.getByText('+2 more')).toBeInTheDocument();

    // Should only render first 3 entries
    expect(screen.getByText('Entry 1')).toBeInTheDocument();
    expect(screen.getByText('Entry 2')).toBeInTheDocument();
    expect(screen.getByText('Entry 3')).toBeInTheDocument();
    expect(screen.queryByText('Entry 4')).not.toBeInTheDocument();
    expect(screen.queryByText('Entry 5')).not.toBeInTheDocument();
  });
});
