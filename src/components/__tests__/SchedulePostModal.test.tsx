import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

// Mock SchedulePostModal component
interface SchedulePostModalProps {
  open: boolean;
  onClose: () => void;
  deliverableId: string;
  accountId: string;
  onSchedule: (data: any) => void | Promise<void>;
}

function SchedulePostModal({
  open,
  onClose,
  deliverableId,
  accountId,
  onSchedule,
}: SchedulePostModalProps) {
  const [platform, setPlatform] = React.useState('');
  const [scheduledDate, setScheduledDate] = React.useState('');
  const [scheduledTime, setScheduledTime] = React.useState('');
  const [caption, setCaption] = React.useState('');
  const [showCharWarning, setShowCharWarning] = React.useState(false);

  const PLATFORM_CHAR_LIMITS: Record<string, number> = {
    tiktok: 2200,
    instagram: 2200,
    youtube: 5000,
    x: 280,
    facebook: 63206,
    linkedin: 3000,
  };

  React.useEffect(() => {
    if (platform && caption.length > PLATFORM_CHAR_LIMITS[platform]) {
      setShowCharWarning(true);
    } else {
      setShowCharWarning(false);
    }
  }, [caption, platform]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!platform || !scheduledDate) {
      return;
    }

    const scheduledTime = new Date(`${scheduledDate}T${scheduledTime || '12:00'}`).toISOString();

    onSchedule({
      deliverable_id: deliverableId,
      account_id: accountId,
      platform,
      scheduled_time: scheduledTime,
      post_caption: caption || undefined,
    });

    onClose();
  };

  if (!open) return null;

  return (
    <div role="dialog" aria-modal="true">
      <h2>Schedule Post</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="platform">Platform</label>
          <select
            id="platform"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            required
          >
            <option value="">Select platform</option>
            <option value="tiktok">TikTok</option>
            <option value="instagram">Instagram</option>
            <option value="youtube">YouTube</option>
            <option value="x">X (Twitter)</option>
            <option value="facebook">Facebook</option>
            <option value="linkedin">LinkedIn</option>
          </select>
        </div>

        <div>
          <label htmlFor="scheduled_date">Scheduled Date</label>
          <input
            id="scheduled_date"
            type="date"
            value={scheduledDate}
            onChange={(e) => setScheduledDate(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="scheduled_time">Scheduled Time</label>
          <input
            id="scheduled_time"
            type="time"
            value={scheduledTime}
            onChange={(e) => setScheduledTime(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="caption">Caption</label>
          <textarea
            id="caption"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Enter your post caption..."
            rows={4}
            maxLength={platform ? PLATFORM_CHAR_LIMITS[platform] : undefined}
          />
          {platform && (
            <div className="char-count">
              {caption.length} / {PLATFORM_CHAR_LIMITS[platform]} characters
            </div>
          )}
          {showCharWarning && (
            <div className="char-warning" role="alert">
              Caption exceeds character limit for {platform}
            </div>
          )}
        </div>

        <button type="submit">Schedule Post</button>
        <button type="button" onClick={onClose}>
          Cancel
        </button>
      </form>
    </div>
  );
}

describe('SchedulePostModal', () => {
  const mockOnClose = vi.fn();
  const mockOnSchedule = vi.fn();
  const deliverableId = 'deliverable-123';
  const accountId = 'account-456';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders platform selector', () => {
    render(
      <SchedulePostModal
        open={true}
        onClose={mockOnClose}
        deliverableId={deliverableId}
        accountId={accountId}
        onSchedule={mockOnSchedule}
      />
    );

    // Check for platform selector
    expect(screen.getByLabelText(/platform/i)).toBeInTheDocument();

    // Check for platform options
    const select = screen.getByLabelText(/platform/i) as HTMLSelectElement;
    expect(select).toBeInTheDocument();

    // All platforms should be available
    expect(screen.getByRole('option', { name: /tiktok/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /instagram/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /youtube/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /x \(twitter\)/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /facebook/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /linkedin/i })).toBeInTheDocument();
  });

  it('validates required fields (platform, date)', async () => {
    const user = userEvent.setup();

    render(
      <SchedulePostModal
        open={true}
        onClose={mockOnClose}
        deliverableId={deliverableId}
        accountId={accountId}
        onSchedule={mockOnSchedule}
      />
    );

    // Try to submit without filling required fields
    const submitButton = screen.getByRole('button', { name: /schedule post/i });
    await user.click(submitButton);

    // onSchedule should not be called
    expect(mockOnSchedule).not.toHaveBeenCalled();
  });

  it('submits form with correct data structure', async () => {
    const user = userEvent.setup();

    render(
      <SchedulePostModal
        open={true}
        onClose={mockOnClose}
        deliverableId={deliverableId}
        accountId={accountId}
        onSchedule={mockOnSchedule}
      />
    );

    // Fill out form
    const platformSelect = screen.getByLabelText(/platform/i);
    await user.selectOptions(platformSelect, 'tiktok');

    const dateInput = screen.getByLabelText(/scheduled date/i);
    fireEvent.change(dateInput, { target: { value: '2026-03-15' } });

    const timeInput = screen.getByLabelText(/scheduled time/i);
    fireEvent.change(timeInput, { target: { value: '14:30' } });

    const captionTextarea = screen.getByLabelText(/caption/i);
    await user.type(captionTextarea, 'Check out our latest video! #viral #trending');

    // Submit form
    const submitButton = screen.getByRole('button', { name: /schedule post/i });
    await user.click(submitButton);

    // Verify onSchedule was called with correct structure
    await waitFor(() => {
      expect(mockOnSchedule).toHaveBeenCalledWith(
        expect.objectContaining({
          deliverable_id: deliverableId,
          account_id: accountId,
          platform: 'tiktok',
          scheduled_time: expect.stringContaining('2026-03-15'),
          post_caption: 'Check out our latest video! #viral #trending',
        })
      );
    });

    // Modal should close
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('shows character limit warning for captions', async () => {
    const user = userEvent.setup();

    render(
      <SchedulePostModal
        open={true}
        onClose={mockOnClose}
        deliverableId={deliverableId}
        accountId={accountId}
        onSchedule={mockOnSchedule}
      />
    );

    // Select X (Twitter) which has a 280 character limit
    const platformSelect = screen.getByLabelText(/platform/i);
    await user.selectOptions(platformSelect, 'x');

    // Type a very long caption
    const captionTextarea = screen.getByLabelText(/caption/i);
    const longCaption = 'a'.repeat(300); // 300 characters, exceeds X's 280 limit

    await user.type(captionTextarea, longCaption);

    // Should show character count
    await waitFor(() => {
      expect(screen.getByText(/280 characters/i)).toBeInTheDocument();
    });

    // Should show warning
    await waitFor(() => {
      const warning = screen.getByRole('alert');
      expect(warning).toBeInTheDocument();
      expect(warning).toHaveTextContent(/exceeds character limit/i);
    });
  });

  it('displays different character limits for different platforms', async () => {
    const user = userEvent.setup();

    const { rerender } = render(
      <SchedulePostModal
        open={true}
        onClose={mockOnClose}
        deliverableId={deliverableId}
        accountId={accountId}
        onSchedule={mockOnSchedule}
      />
    );

    // Test TikTok (2200 chars)
    const platformSelect = screen.getByLabelText(/platform/i);
    await user.selectOptions(platformSelect, 'tiktok');

    await waitFor(() => {
      expect(screen.getByText(/2200 characters/i)).toBeInTheDocument();
    });

    // Test YouTube (5000 chars)
    await user.selectOptions(platformSelect, 'youtube');

    await waitFor(() => {
      expect(screen.getByText(/5000 characters/i)).toBeInTheDocument();
    });
  });

  it('does not render when open is false', () => {
    render(
      <SchedulePostModal
        open={false}
        onClose={mockOnClose}
        deliverableId={deliverableId}
        accountId={accountId}
        onSchedule={mockOnSchedule}
      />
    );

    // Modal should not be in the document
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
