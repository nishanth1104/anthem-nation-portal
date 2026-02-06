import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  createWorkflow,
  executeWorkflow,
  getWorkflowExecutions,
  updateExecutionStatus,
  addExecutionLog,
  testWorkflow,
  getWorkflow,
} from '../../workflows';
import type { NewAutomationWorkflow, WorkflowExecution } from '../../../types/features';

// Mock logger
vi.mock('../../logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  },
}));

// Mock Supabase client
vi.mock('../../supabaseClient', () => {
  const mockDatabase: {
    automation_workflows: any[];
    workflow_executions: any[];
  } = {
    automation_workflows: [],
    workflow_executions: [],
  };

  const mockSupabase = {
    from: (table: string) => ({
      insert: (data: any) => ({
        select: () => ({
          single: async () => {
            const id = `${table}-${Date.now()}-${Math.random()}`;
            const record = Array.isArray(data)
              ? {
                  ...data[0],
                  id,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                  execution_count: 0,
                  started_at: new Date().toISOString(),
                }
              : {
                  ...data,
                  id,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                  execution_count: 0,
                  started_at: new Date().toISOString(),
                };
            mockDatabase[table as keyof typeof mockDatabase].push(record);
            return { data: record, error: null };
          },
        }),
      }),
      select: () => ({
        eq: (column: string, value: any) => ({
          maybeSingle: async () => {
            const record = mockDatabase[table as keyof typeof mockDatabase].find(
              (r: any) => r[column] === value
            );
            return { data: record || null, error: null };
          },
          order: (column: string, options: any) => ({
            limit: (count: number) => ({
              async then(resolve: any) {
                const filtered = mockDatabase[table as keyof typeof mockDatabase].filter(
                  (r: any) => r[column] === value
                );
                resolve({ data: filtered.slice(0, count), error: null });
              },
            }),
          }),
        }),
      }),
      update: (data: any) => ({
        eq: (column: string, value: any) => ({
          select: () => ({
            single: async () => {
              const records = mockDatabase[table as keyof typeof mockDatabase];
              const index = records.findIndex((r: any) => r[column] === value);
              if (index === -1) {
                return { data: null, error: null };
              }
              records[index] = { ...records[index], ...data };
              return { data: records[index], error: null };
            },
          }),
        }),
      }),
    }),
  };

  return {
    supabase: mockSupabase,
  };
});

describe('Workflow Execution Integration Tests', () => {
  const testAccountId = 'account-123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Full workflow: Create workflow → Trigger → Execute actions → Log completion', () => {
    it('completes full workflow execution', async () => {
      // Step 1: Create workflow
      const newWorkflow: NewAutomationWorkflow = {
        account_id: testAccountId,
        name: 'Auto-publish workflow',
        description: 'Automatically publish approved videos',
        trigger_type: 'deliverable_approved',
        trigger_conditions: { status: 'approved' },
        actions: [
          {
            type: 'schedule_post',
            config: { platform: 'tiktok', delay_hours: 1 },
          },
          {
            type: 'send_notification',
            config: { recipients: ['client@example.com'], message: 'Video published' },
          },
        ],
        is_active: true,
      };

      const workflow = await createWorkflow(newWorkflow);

      expect(workflow).toBeDefined();
      expect(workflow.name).toBe('Auto-publish workflow');
      expect(workflow.actions).toHaveLength(2);
      expect(workflow.is_active).toBe(true);

      // Step 2: Trigger workflow
      const execution = await executeWorkflow(workflow.id, {
        deliverable_id: 'deliverable-123',
        approved_by: 'user-456',
      });

      expect(execution).toBeDefined();
      expect(execution.workflow_id).toBe(workflow.id);
      expect(execution.status).toBe('running');
      expect(execution.trigger_data).toEqual({
        deliverable_id: 'deliverable-123',
        approved_by: 'user-456',
      });

      // Step 3: Log action execution
      const withLog1 = await addExecutionLog(execution.id, {
        timestamp: new Date().toISOString(),
        action: 'schedule_post',
        status: 'completed',
        message: 'Post scheduled to TikTok',
      });

      expect(withLog1.execution_log).toHaveLength(1);
      expect(withLog1.execution_log[0].action).toBe('schedule_post');

      // Step 4: Log second action
      const withLog2 = await addExecutionLog(execution.id, {
        timestamp: new Date().toISOString(),
        action: 'send_notification',
        status: 'completed',
        message: 'Email sent to client@example.com',
      });

      expect(withLog2.execution_log).toHaveLength(2);

      // Step 5: Mark as completed
      const completed = await updateExecutionStatus(execution.id, 'completed');

      expect(completed.status).toBe('completed');
      expect(completed.completed_at).toBeDefined();

      // Step 6: Verify execution history
      const executions = await getWorkflowExecutions(workflow.id);
      expect(executions).toHaveLength(1);
      expect(executions[0].status).toBe('completed');
    });
  });

  describe('Test workflow with multiple actions executes in order', () => {
    it('executes multiple actions sequentially', async () => {
      // Create workflow with 4 actions
      const workflow = await createWorkflow({
        account_id: testAccountId,
        name: 'Multi-step workflow',
        trigger_type: 'project_created',
        actions: [
          { type: 'create_folder', config: { name: 'project-assets' } },
          { type: 'send_welcome_email', config: { template: 'client_welcome' } },
          { type: 'assign_editor', config: { strategy: 'round_robin' } },
          { type: 'create_calendar_entry', config: { days_ahead: 7 } },
        ],
        is_active: true,
      });

      // Execute workflow
      const execution = await executeWorkflow(workflow.id);

      // Log each action in order
      const actions = [
        'create_folder',
        'send_welcome_email',
        'assign_editor',
        'create_calendar_entry',
      ];

      let currentExecution = execution;
      for (const action of actions) {
        currentExecution = await addExecutionLog(currentExecution.id, {
          timestamp: new Date().toISOString(),
          action,
          status: 'completed',
          message: `${action} completed successfully`,
        });
      }

      // Verify execution log
      expect(currentExecution.execution_log).toHaveLength(4);

      // Verify order
      currentExecution.execution_log.forEach((log, index) => {
        expect(log.action).toBe(actions[index]);
        expect(log.status).toBe('completed');
      });

      // Mark as completed
      const completed = await updateExecutionStatus(currentExecution.id, 'completed');
      expect(completed.status).toBe('completed');
    });
  });

  describe('Test workflow error handling', () => {
    it('handles action failures gracefully', async () => {
      // Create workflow
      const workflow = await createWorkflow({
        account_id: testAccountId,
        name: 'Workflow with failure',
        trigger_type: 'manual',
        actions: [
          { type: 'action_1', config: {} },
          { type: 'action_2', config: {} },
          { type: 'action_3', config: {} },
        ],
        is_active: true,
      });

      // Execute
      const execution = await executeWorkflow(workflow.id);

      // First action succeeds
      let current = await addExecutionLog(execution.id, {
        timestamp: new Date().toISOString(),
        action: 'action_1',
        status: 'completed',
      });

      // Second action fails
      current = await addExecutionLog(current.id, {
        timestamp: new Date().toISOString(),
        action: 'action_2',
        status: 'failed',
        message: 'API error: Connection timeout',
      });

      // Mark execution as failed
      const failed = await updateExecutionStatus(
        current.id,
        'failed',
        'Workflow stopped: action_2 failed'
      );

      expect(failed.status).toBe('failed');
      expect(failed.error_message).toBe('Workflow stopped: action_2 failed');
      expect(failed.execution_log).toHaveLength(2);
      expect(failed.execution_log[1].status).toBe('failed');
    });
  });

  describe('Test workflow execution history tracking', () => {
    it('tracks multiple executions of same workflow', async () => {
      // Create workflow
      const workflow = await createWorkflow({
        account_id: testAccountId,
        name: 'Repeatable workflow',
        trigger_type: 'scheduled',
        actions: [{ type: 'send_report', config: {} }],
        is_active: true,
      });

      // Execute multiple times
      const execution1 = await executeWorkflow(workflow.id, { run: 1 });
      await addExecutionLog(execution1.id, {
        timestamp: new Date().toISOString(),
        action: 'send_report',
        status: 'completed',
      });
      await updateExecutionStatus(execution1.id, 'completed');

      const execution2 = await executeWorkflow(workflow.id, { run: 2 });
      await addExecutionLog(execution2.id, {
        timestamp: new Date().toISOString(),
        action: 'send_report',
        status: 'completed',
      });
      await updateExecutionStatus(execution2.id, 'completed');

      const execution3 = await executeWorkflow(workflow.id, { run: 3 });
      await addExecutionLog(execution3.id, {
        timestamp: new Date().toISOString(),
        action: 'send_report',
        status: 'completed',
      });
      await updateExecutionStatus(execution3.id, 'completed');

      // Get execution history
      const executions = await getWorkflowExecutions(workflow.id);

      expect(executions.length).toBeGreaterThanOrEqual(3);

      // Verify all are completed
      executions.forEach((exec) => {
        expect(exec.status).toBe('completed');
        expect(exec.workflow_id).toBe(workflow.id);
      });
    });
  });

  describe('Test conditional workflow logic', () => {
    it('validates workflow with conditions', async () => {
      // Create workflow with conditional logic
      const workflow = await createWorkflow({
        account_id: testAccountId,
        name: 'Conditional workflow',
        trigger_type: 'deliverable_reviewed',
        trigger_conditions: {
          status: 'approved',
          rating: { gte: 4 },
        },
        actions: [
          {
            type: 'schedule_post',
            config: {
              condition: { field: 'rating', operator: 'gte', value: 4 },
              platform: 'all',
            },
          },
          {
            type: 'send_celebration',
            config: {
              condition: { field: 'rating', operator: 'eq', value: 5 },
              message: 'Perfect score!',
            },
          },
        ],
        is_active: true,
      });

      // Test workflow validation
      const testResult = await testWorkflow(workflow.id);

      expect(testResult.success).toBe(true);
      expect(testResult.errors).toHaveLength(0);

      // Execute with high rating
      const execution = await executeWorkflow(workflow.id, {
        deliverable_id: 'del-123',
        status: 'approved',
        rating: 5,
      });

      // Both actions should execute
      let current = await addExecutionLog(execution.id, {
        timestamp: new Date().toISOString(),
        action: 'schedule_post',
        status: 'completed',
        message: 'Condition met: rating >= 4',
      });

      current = await addExecutionLog(current.id, {
        timestamp: new Date().toISOString(),
        action: 'send_celebration',
        status: 'completed',
        message: 'Condition met: rating == 5',
      });

      expect(current.execution_log).toHaveLength(2);

      const completed = await updateExecutionStatus(current.id, 'completed');
      expect(completed.status).toBe('completed');
    });

    it('validates workflow and catches configuration errors', async () => {
      // Create workflow with missing action type
      const workflow = await createWorkflow({
        account_id: testAccountId,
        name: 'Invalid workflow',
        trigger_type: 'manual',
        actions: [
          { type: '', config: {} }, // Invalid: empty type
          { type: 'valid_action', config: {} },
        ],
        is_active: false,
      });

      // Test workflow
      const testResult = await testWorkflow(workflow.id);

      expect(testResult.success).toBe(false);
      expect(testResult.errors.length).toBeGreaterThan(0);
      expect(testResult.errors[0]).toContain('Missing action type');
    });
  });
});
