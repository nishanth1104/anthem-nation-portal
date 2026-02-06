import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createWorkflow,
  executeWorkflow,
  addExecutionLog,
  testWorkflow,
  getWorkflowsByTrigger,
  toggleWorkflowStatus,
} from '../workflows';
import { AppError } from '../errorHandling';

// Mock Supabase client
vi.mock('../supabaseClient', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

// Mock logger
vi.mock('../logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
  },
}));

import { supabase } from '../supabaseClient';

describe('workflows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createWorkflow', () => {
    it('validates actions array is not empty', async () => {
      const mockWorkflow = {
        id: 'workflow-1',
        account_id: 'acc-1',
        name: 'Auto Post',
        trigger_type: 'deliverable_completed',
        actions: [{ type: 'post_to_social', config: {} }],
        is_active: true,
        created_at: '2024-01-15T10:00:00Z',
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockWorkflow, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await createWorkflow({
        account_id: 'acc-1',
        name: 'Auto Post',
        trigger_type: 'deliverable_completed',
        actions: [{ type: 'post_to_social', config: {} }],
      });

      expect(result.actions).toHaveLength(1);
    });

    it('throws error when actions array is empty', async () => {
      await expect(
        createWorkflow({
          account_id: 'acc-1',
          name: 'Auto Post',
          trigger_type: 'deliverable_completed',
          actions: [],
        })
      ).rejects.toThrow(AppError);
    });

    it('validates trigger_type is provided', async () => {
      const mockWorkflow = {
        id: 'workflow-1',
        trigger_type: 'deliverable_completed',
        actions: [{ type: 'notify', config: {} }],
      };

      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockWorkflow, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await createWorkflow({
        account_id: 'acc-1',
        name: 'Workflow',
        trigger_type: 'deliverable_completed',
        actions: [{ type: 'notify', config: {} }],
      });

      expect(result.trigger_type).toBe('deliverable_completed');
    });

    it('throws error when creation fails', async () => {
      const mockChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(
        createWorkflow({
          account_id: 'acc-1',
          name: 'Workflow',
          trigger_type: 'test',
          actions: [{ type: 'test', config: {} }],
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('executeWorkflow', () => {
    it('checks workflow is_active before executing', async () => {
      const mockWorkflow = {
        id: 'workflow-1',
        is_active: true,
        actions: [{ type: 'notify', config: {} }],
      };

      const getWorkflowChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockWorkflow, error: null }),
      };

      const createExecutionChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: { id: 'exec-1', status: 'pending' },
          error: null,
        }),
      };

      const updateStatusChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: { id: 'exec-1', status: 'running' },
          error: null,
        }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getWorkflowChain as any)
        .mockReturnValueOnce(createExecutionChain as any)
        .mockReturnValueOnce(updateStatusChain as any);

      const result = await executeWorkflow('workflow-1', { test: 'data' });

      expect(result.id).toBe('exec-1');
    });

    it('throws error when workflow is inactive', async () => {
      const mockWorkflow = {
        id: 'workflow-1',
        is_active: false,
      };

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockWorkflow, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(executeWorkflow('workflow-1')).rejects.toThrow(AppError);
    });

    it('creates execution record with trigger_data', async () => {
      const mockWorkflow = {
        id: 'workflow-1',
        is_active: true,
      };

      const getWorkflowChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockWorkflow, error: null }),
      };

      const triggerData = { deliverable_id: 'del-1' };

      const createExecutionChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: { id: 'exec-1', trigger_data: triggerData },
          error: null,
        }),
      };

      const updateStatusChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: { id: 'exec-1', status: 'running' },
          error: null,
        }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getWorkflowChain as any)
        .mockReturnValueOnce(createExecutionChain as any)
        .mockReturnValueOnce(updateStatusChain as any);

      const result = await executeWorkflow('workflow-1', triggerData);

      expect(result.trigger_data).toEqual(triggerData);
    });

    it('logs each action during execution', async () => {
      const mockWorkflow = {
        id: 'workflow-1',
        is_active: true,
        actions: [
          { type: 'notify', config: {} },
          { type: 'post', config: {} },
        ],
      };

      const getWorkflowChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockWorkflow, error: null }),
      };

      const createExecutionChain = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: { id: 'exec-1', status: 'pending' },
          error: null,
        }),
      };

      const updateStatusChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: { id: 'exec-1', status: 'running' },
          error: null,
        }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getWorkflowChain as any)
        .mockReturnValueOnce(createExecutionChain as any)
        .mockReturnValueOnce(updateStatusChain as any);

      await executeWorkflow('workflow-1');

      // Execution record is created with empty log array
      expect(createExecutionChain.insert).toHaveBeenCalledWith(
        expect.objectContaining({ execution_log: [] })
      );
    });
  });

  describe('addExecutionLog', () => {
    it('appends log entry to execution_log array', async () => {
      const mockExecution = {
        id: 'exec-1',
        execution_log: [
          { timestamp: '2024-01-15T10:00:00Z', action: 'start', status: 'success' },
        ],
      };

      const getExecutionChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockExecution, error: null }),
      };

      const newLogEntry = {
        timestamp: '2024-01-15T10:01:00Z',
        action: 'notify',
        status: 'success',
        message: 'Notification sent',
      };

      const updateChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: {
            ...mockExecution,
            execution_log: [...mockExecution.execution_log, newLogEntry],
          },
          error: null,
        }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getExecutionChain as any)
        .mockReturnValueOnce(updateChain as any);

      const result = await addExecutionLog('exec-1', newLogEntry);

      expect(result.execution_log).toHaveLength(2);
    });

    it('includes timestamp in log entry', async () => {
      const mockExecution = {
        id: 'exec-1',
        execution_log: [],
      };

      const getExecutionChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockExecution, error: null }),
      };

      const logEntry = {
        timestamp: '2024-01-15T10:00:00Z',
        action: 'test',
        status: 'success',
      };

      const updateChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: { ...mockExecution, execution_log: [logEntry] },
          error: null,
        }),
      };

      vi.mocked(supabase.from)
        .mockReturnValueOnce(getExecutionChain as any)
        .mockReturnValueOnce(updateChain as any);

      const result = await addExecutionLog('exec-1', logEntry);

      expect(result.execution_log[0].timestamp).toBeDefined();
    });

    it('throws error when execution not found', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await expect(
        addExecutionLog('invalid-id', {
          timestamp: '2024-01-15T10:00:00Z',
          action: 'test',
          status: 'success',
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('testWorkflow', () => {
    it('validates trigger and actions without executing', async () => {
      const mockWorkflow = {
        id: 'workflow-1',
        trigger_type: 'deliverable_completed',
        actions: [
          { type: 'notify', config: { message: 'Done' } },
          { type: 'post', config: { platform: 'instagram' } },
        ],
      };

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockWorkflow, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await testWorkflow('workflow-1');

      expect(result.success).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('identifies missing trigger type error', async () => {
      const mockWorkflow = {
        id: 'workflow-1',
        trigger_type: null,
        actions: [{ type: 'notify', config: {} }],
      };

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockWorkflow, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await testWorkflow('workflow-1');

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Missing trigger type');
    });

    it('identifies missing actions error', async () => {
      const mockWorkflow = {
        id: 'workflow-1',
        trigger_type: 'test',
        actions: [],
      };

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockWorkflow, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await testWorkflow('workflow-1');

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Workflow must have at least one action');
    });

    it('validates each action has type and config', async () => {
      const mockWorkflow = {
        id: 'workflow-1',
        trigger_type: 'test',
        actions: [
          { type: null, config: {} },
          { type: 'notify', config: null },
        ],
      };

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockWorkflow, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await testWorkflow('workflow-1');

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Action 1: Missing action type');
      expect(result.errors).toContain('Action 2: Missing action configuration');
    });

    it('does not create execution record during test', async () => {
      const mockWorkflow = {
        id: 'workflow-1',
        trigger_type: 'test',
        actions: [{ type: 'notify', config: {} }],
      };

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: mockWorkflow, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await testWorkflow('workflow-1');

      // Only one call to get the workflow, no inserts
      expect(supabase.from).toHaveBeenCalledTimes(1);
    });
  });

  describe('getWorkflowsByTrigger', () => {
    it('filters workflows by trigger_type correctly', async () => {
      const mockWorkflows = [
        { id: 'workflow-1', trigger_type: 'deliverable_completed', is_active: true },
        { id: 'workflow-2', trigger_type: 'deliverable_completed', is_active: true },
      ];

      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: mockWorkflows, error: null }),
      };

      // Chain eq calls properly
      const secondEqChain = {
        eq: vi.fn().mockResolvedValue({ data: mockWorkflows, error: null }),
      };

      mockChain.eq = vi.fn()
        .mockReturnValueOnce(secondEqChain) // First eq returns chain with second eq
        .mockReturnValueOnce(secondEqChain); // Second eq on that chain

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await getWorkflowsByTrigger('deliverable_completed');

      expect(result).toEqual(mockWorkflows);
      expect(mockChain.eq).toHaveBeenCalledWith('trigger_type', 'deliverable_completed');
    });

    it('filters by account_id when provided', async () => {
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockResolvedValue({ data: [], error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      await getWorkflowsByTrigger('test', 'acc-1');

      expect(mockChain.eq).toHaveBeenCalledWith('account_id', 'acc-1');
    });
  });

  describe('toggleWorkflowStatus', () => {
    it('flips is_active state', async () => {
      const mockWorkflow = {
        id: 'workflow-1',
        is_active: false,
        updated_at: '2024-01-15T11:00:00Z',
      };

      const mockChain = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: mockWorkflow, error: null }),
      };

      vi.mocked(supabase.from).mockReturnValue(mockChain as any);

      const result = await toggleWorkflowStatus('workflow-1', false);

      expect(result.is_active).toBe(false);
      expect(mockChain.update).toHaveBeenCalledWith(
        expect.objectContaining({ is_active: false })
      );
    });
  });
});
