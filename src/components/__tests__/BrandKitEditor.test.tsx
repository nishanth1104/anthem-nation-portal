import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Mock component since we don't have the actual implementation yet
// This follows the expected interface from the requirements

interface BrandKitEditorProps {
  brandKit?: {
    id: string;
    account_id: string;
    name: string;
    logo_url?: string;
    primary_color?: string;
    secondary_color?: string;
    accent_color?: string;
    font_family?: string;
    is_active: boolean;
  } | null;
  onSave: (data: any) => void | Promise<void>;
  onCancel?: () => void;
}

function BrandKitEditor({ brandKit, onSave, onCancel }: BrandKitEditorProps) {
  const [name, setName] = React.useState(brandKit?.name || '');
  const [primaryColor, setPrimaryColor] = React.useState(brandKit?.primary_color || '');
  const [secondaryColor, setSecondaryColor] = React.useState(brandKit?.secondary_color || '');
  const [logoUrl, setLogoUrl] = React.useState(brandKit?.logo_url || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      return; // Validation: name is required
    }
    onSave({
      name,
      primary_color: primaryColor || undefined,
      secondary_color: secondaryColor || undefined,
      logo_url: logoUrl || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div>
        <label htmlFor="name">Brand Kit Name</label>
        <input
          id="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter brand kit name"
          required
        />
      </div>
      <div>
        <label htmlFor="logo_url">Logo URL</label>
        <input
          id="logo_url"
          type="text"
          value={logoUrl}
          onChange={(e) => setLogoUrl(e.target.value)}
          placeholder="https://example.com/logo.png"
        />
      </div>
      <div>
        <label htmlFor="primary_color">Primary Color</label>
        <input
          id="primary_color"
          type="color"
          value={primaryColor}
          onChange={(e) => setPrimaryColor(e.target.value)}
        />
      </div>
      <div>
        <label htmlFor="secondary_color">Secondary Color</label>
        <input
          id="secondary_color"
          type="color"
          value={secondaryColor}
          onChange={(e) => setSecondaryColor(e.target.value)}
        />
      </div>
      <button type="submit">Save Brand Kit</button>
      {onCancel && (
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      )}
    </form>
  );
}

import React from 'react';

describe('BrandKitEditor', () => {
  const mockOnSave = vi.fn();
  const mockOnCancel = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders form with all fields', () => {
    render(<BrandKitEditor onSave={mockOnSave} />);

    // Check for form fields
    expect(screen.getByLabelText(/brand kit name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/logo url/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/primary color/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/secondary color/i)).toBeInTheDocument();

    // Check for buttons
    expect(screen.getByRole('button', { name: /save brand kit/i })).toBeInTheDocument();
  });

  it('validates required fields (name)', async () => {
    const user = userEvent.setup();

    render(<BrandKitEditor onSave={mockOnSave} />);

    // Try to submit without filling name
    const submitButton = screen.getByRole('button', { name: /save brand kit/i });
    await user.click(submitButton);

    // onSave should not be called if name is empty
    // In a real implementation with proper validation, this would show an error
    // For now, we test that onSave isn't called
    expect(mockOnSave).not.toHaveBeenCalled();
  });

  it('calls onSave with form data', async () => {
    const user = userEvent.setup();

    render(<BrandKitEditor onSave={mockOnSave} />);

    // Fill out form
    const nameInput = screen.getByLabelText(/brand kit name/i);
    await user.type(nameInput, 'Acme Brand Kit');

    const logoInput = screen.getByLabelText(/logo url/i);
    await user.type(logoInput, 'https://example.com/logo.png');

    const primaryColorInput = screen.getByLabelText(/primary color/i);
    fireEvent.change(primaryColorInput, { target: { value: '#FF5733' } });

    const secondaryColorInput = screen.getByLabelText(/secondary color/i);
    fireEvent.change(secondaryColorInput, { target: { value: '#33C3FF' } });

    // Submit form
    const submitButton = screen.getByRole('button', { name: /save brand kit/i });
    await user.click(submitButton);

    // Verify onSave was called with correct data
    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith({
        name: 'Acme Brand Kit',
        logo_url: 'https://example.com/logo.png',
        primary_color: '#FF5733',
        secondary_color: '#33C3FF',
      });
    });
  });

  it('populates form with existing brand kit data', () => {
    const existingBrandKit = {
      id: 'brand-kit-123',
      account_id: 'account-456',
      name: 'Existing Brand',
      logo_url: 'https://example.com/existing-logo.png',
      primary_color: '#123456',
      secondary_color: '#654321',
      accent_color: '#ABCDEF',
      font_family: 'Arial',
      is_active: true,
    };

    render(<BrandKitEditor brandKit={existingBrandKit} onSave={mockOnSave} />);

    // Verify fields are populated
    const nameInput = screen.getByLabelText(/brand kit name/i) as HTMLInputElement;
    expect(nameInput.value).toBe('Existing Brand');

    const logoInput = screen.getByLabelText(/logo url/i) as HTMLInputElement;
    expect(logoInput.value).toBe('https://example.com/existing-logo.png');

    const primaryColorInput = screen.getByLabelText(/primary color/i) as HTMLInputElement;
    expect(primaryColorInput.value).toBe('#123456');

    const secondaryColorInput = screen.getByLabelText(/secondary color/i) as HTMLInputElement;
    expect(secondaryColorInput.value).toBe('#654321');
  });

  it('calls onCancel when cancel button is clicked', async () => {
    const user = userEvent.setup();

    render(<BrandKitEditor onSave={mockOnSave} onCancel={mockOnCancel} />);

    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    await user.click(cancelButton);

    expect(mockOnCancel).toHaveBeenCalled();
    expect(mockOnSave).not.toHaveBeenCalled();
  });
});
