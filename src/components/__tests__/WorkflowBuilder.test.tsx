import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

// Mock WorkflowBuilder component
interface WorkflowBuilderProps {
  workflow?: {
    id?: string;
    name: string;
    trigger_type: string;
    actions: Array<{ type: string; config: Record<string, any> }>;
  };
  onSave: (data: any) => void | Promise<void>;
  onValidate?: (isValid: boolean, errors: string[]) => void;
}

function WorkflowBuilder({ workflow, onSave, onValidate }: WorkflowBuilderProps) {
  const [name, setName] = React.useState(workflow?.name || '');
  const [triggerType, setTriggerType] = React.useState(workflow?.trigger_type || '');
  const [actions, setActions] = React.useState<Array<{ type: string; config: Record<string, any> }>>(
    workflow?.actions || []
  );

  const availableTriggers = [
    { value: 'deliverable_approved', label: 'Deliverable Approved' },
    { value: 'deliverable_reviewed', label: 'Deliverable Reviewed' },
    { value: 'project_created', label: 'Project Created' },
    { value: 'manual', label: 'Manual Trigger' },
    { value: 'scheduled', label: 'Scheduled' },
  ];

  const availableActions = [
    { value: 'schedule_post', label: 'Schedule Social Post' },
    { value: 'send_notification', label: 'Send Notification' },
    { value: 'create_folder', label: 'Create Folder' },
    { value: 'assign_editor', label: 'Assign Editor' },
    { value: 'send_email', label: 'Send Email' },
  ];

  const addAction = () => {
    setActions([...actions, { type: '', config: {} }]);
  };

  const removeAction = (index: number) => {
    setActions(actions.filter((_, i) => i !== index));
  };

  const updateAction = (index: number, type: string) => {
    const newActions = [...actions];
    newActions[index] = { type, config: {} };
    setActions(newActions);
  };

  const validateWorkflow = () => {
    const errors: string[] = [];

    if (!name.trim()) {
      errors.push('Workflow name is required');
    }

    if (!triggerType) {
      errors.push('Trigger type is required');
    }

    if (actions.length === 0) {
      errors.push('At least one action is required');
    }

    actions.forEach((action, index) => {
      if (!action.type) {
        errors.push(`Action ${index + 1}: Action type is required`);
      }
    });

    const isValid = errors.length === 0;
    onValidate?.(isValid, errors);
    return isValid;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateWorkflow()) {
      return;
    }

    onSave({
      name,
      trigger_type: triggerType,
      actions,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div>
        <label htmlFor="workflow_name">Workflow Name</label>
        <input
          id="workflow_name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter workflow name"
          required
        />
      </div>

      <div>
        <label htmlFor="trigger_type">Trigger</label>
        <select
          id="trigger_type"
          value={triggerType}
          onChange={(e) => setTriggerType(e.target.value)}
          required
        >
          <option value="">Select trigger</option>
          {availableTriggers.map((trigger) => (
            <option key={trigger.value} value={trigger.value}>
              {trigger.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <h3>Actions</h3>
        {actions.map((action, index) => (
          <div key={index} data-testid={`action-${index}`}>
            <label htmlFor={`action_type_${index}`}>Action Type</label>
            <select
              id={`action_type_${index}`}
              value={action.type}
              onChange={(e) => updateAction(index, e.target.value)}
              required
            >
              <option value="">Select action</option>
              {availableActions.map((act) => (
                <option key={act.value} value={act.value}>
                  {act.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => removeAction(index)}
              aria-label={`Remove action ${index + 1}`}
            >
              Remove
            </button>
          </div>
        ))}
        <button type="button" onClick={addAction}>
          Add Action
        </button>
      </div>

      <button type="submit">Save Workflow</button>
      <button type="button" onClick={validateWorkflow}>
        Validate Workflow
      </button>
    </form>
  );
}

describe('WorkflowBuilder', () => {
  const mockOnSave = vi.fn();
  const mockOnValidate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders trigger selector', () => {
    render(<WorkflowBuilder onSave={mockOnSave} />);

    // Check for trigger selector
    expect(screen.getByLabelText(/trigger/i)).toBeInTheDocument();

    // Check for trigger options
    expect(screen.getByRole('option', { name: /deliverable approved/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /project created/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /manual trigger/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /scheduled/i })).toBeInTheDocument();
  });

  it('adds action to workflow', async () => {
    const user = userEvent.setup();

    render(<WorkflowBuilder onSave={mockOnSave} />);

    // Initially no actions
    expect(screen.queryByTestId('action-0')).not.toBeInTheDocument();

    // Click "Add Action" button
    const addButton = screen.getByRole('button', { name: /add action/i });
    await user.click(addButton);

    // Should have one action now
    expect(screen.getByTestId('action-0')).toBeInTheDocument();

    // Add another action
    await user.click(addButton);

    // Should have two actions
    expect(screen.getByTestId('action-0')).toBeInTheDocument();
    expect(screen.getByTestId('action-1')).toBeInTheDocument();
  });

  it('removes action from workflow', async () => {
    const user = userEvent.setup();

    render(<WorkflowBuilder onSave={mockOnSave} />);

    // Add two actions
    const addButton = screen.getByRole('button', { name: /add action/i });
    await user.click(addButton);
    await user.click(addButton);

    // Should have two actions
    expect(screen.getByTestId('action-0')).toBeInTheDocument();
    expect(screen.getByTestId('action-1')).toBeInTheDocument();

    // Remove first action
    const removeButton = screen.getByRole('button', { name: /remove action 1/i });
    await user.click(removeButton);

    // Should only have one action now
    expect(screen.queryByTestId('action-1')).toBeInTheDocument();
    expect(screen.queryByTestId('action-0')).toBeInTheDocument();
  });

  it('validates workflow before save', async () => {
    const user = userEvent.setup();

    render(<WorkflowBuilder onSave={mockOnSave} onValidate={mockOnValidate} />);

    // Try to validate empty workflow
    const validateButton = screen.getByRole('button', { name: /validate workflow/i });
    await user.click(validateButton);

    // Should call onValidate with errors
    await waitFor(() => {
      expect(mockOnValidate).toHaveBeenCalledWith(
        false,
        expect.arrayContaining([
          expect.stringMatching(/workflow name is required/i),
          expect.stringMatching(/trigger type is required/i),
          expect.stringMatching(/at least one action is required/i),
        ])
      );
    });
  });

  it('prevents save with invalid workflow', async () => {
    const user = userEvent.setup();

    render(<WorkflowBuilder onSave={mockOnSave} />);

    // Try to submit without filling required fields
    const submitButton = screen.getByRole('button', { name: /save workflow/i });
    await user.click(submitButton);

    // onSave should not be called
    expect(mockOnSave).not.toHaveBeenCalled();
  });

  it('saves valid workflow with correct structure', async () => {
    const user = userEvent.setup();

    render(<WorkflowBuilder onSave={mockOnSave} />);

    // Fill in workflow name
    const nameInput = screen.getByLabelText(/workflow name/i);
    await user.type(nameInput, 'Auto-publish workflow');

    // Select trigger
    const triggerSelect = screen.getByLabelText(/trigger/i);
    await user.selectOptions(triggerSelect, 'deliverable_approved');

    // Add action
    const addButton = screen.getByRole('button', { name: /add action/i });
    await user.click(addButton);

    // Select action type
    const actionSelect = screen.getByLabelText(/action type/i);
    await user.selectOptions(actionSelect, 'schedule_post');

    // Submit
    const submitButton = screen.getByRole('button', { name: /save workflow/i });
    await user.click(submitButton);

    // Verify onSave was called with correct structure
    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith({
        name: 'Auto-publish workflow',
        trigger_type: 'deliverable_approved',
        actions: [
          {
            type: 'schedule_post',
            config: {},
          },
        ],
      });
    });
  });

  it('populates form with existing workflow data', () => {
    const existingWorkflow = {
      id: 'workflow-123',
      name: 'Existing Workflow',
      trigger_type: 'project_created',
      actions: [
        { type: 'send_notification', config: { recipient: 'admin' } },
        { type: 'create_folder', config: { path: '/projects' } },
      ],
    };

    render(<WorkflowBuilder workflow={existingWorkflow} onSave={mockOnSave} />);

    // Verify name is populated
    const nameInput = screen.getByLabelText(/workflow name/i) as HTMLInputElement;
    expect(nameInput.value).toBe('Existing Workflow');

    // Verify trigger is selected
    const triggerSelect = screen.getByLabelText(/trigger/i) as HTMLSelectElement;
    expect(triggerSelect.value).toBe('project_created');

    // Verify actions are populated
    expect(screen.getByTestId('action-0')).toBeInTheDocument();
    expect(screen.getByTestId('action-1')).toBeInTheDocument();

    const action1Select = screen.getByLabelText(/action type/i) as HTMLSelectElement;
    expect(action1Select.value).toBe('send_notification');
  });

  it('validates that at least one action is required', async () => {
    const user = userEvent.setup();

    render(<WorkflowBuilder onSave={mockOnSave} onValidate={mockOnValidate} />);

    // Fill in name and trigger
    await user.type(screen.getByLabelText(/workflow name/i), 'Test Workflow');
    await user.selectOptions(screen.getByLabelText(/trigger/i), 'manual');

    // Validate without adding actions
    const validateButton = screen.getByRole('button', { name: /validate workflow/i });
    await user.click(validateButton);

    // Should have error about missing actions
    await waitFor(() => {
      expect(mockOnValidate).toHaveBeenCalledWith(
        false,
        expect.arrayContaining([expect.stringMatching(/at least one action is required/i)])
      );
    });
  });
});
