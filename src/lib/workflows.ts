import { supabase } from './supabaseClient';
import type {
  AutomationWorkflow,
  NewAutomationWorkflow,
  WorkflowExecution,
  NewWorkflowExecution,
} from '../types/features';
import { AppError, handleDatabaseError } from './errorHandling';
import { logger } from './logger';

/**
 * Get all workflows for an account
 */
export async function getWorkflows(accountId: string): Promise<AutomationWorkflow[]> {
  try {
    logger.info('Fetching workflows', { accountId });

    const { data, error } = await supabase
      .from('automation_workflows')
      .select('*')
      .eq('account_id', accountId)
      .order('created_at', { ascending: false });

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching workflows', { error, accountId });
    throw error;
  }
}

/**
 * Get active workflows for an account
 */
export async function getActiveWorkflows(accountId: string): Promise<AutomationWorkflow[]> {
  try {
    const { data, error } = await supabase
      .from('automation_workflows')
      .select('*')
      .eq('account_id', accountId)
      .eq('is_active', true)
      .order('created_at', { ascending: false});

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching active workflows', { error, accountId });
    throw error;
  }
}

/**
 * Get a single workflow by ID
 */
export async function getWorkflow(id: string): Promise<AutomationWorkflow | null> {
  try {
    const { data, error } = await supabase
      .from('automation_workflows')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw handleDatabaseError(error);
    return data;
  } catch (error) {
    logger.error('Error fetching workflow', { error, id });
    throw error;
  }
}

/**
 * Create a new workflow
 */
export async function createWorkflow(workflow: NewAutomationWorkflow): Promise<AutomationWorkflow> {
  try {
    logger.info('Creating workflow', { name: workflow.name });

    // Validate actions array
    if (!Array.isArray(workflow.actions) || workflow.actions.length === 0) {
      throw new AppError('Workflow must have at least one action', 'INVALID_ACTIONS', 400);
    }

    const { data, error } = await supabase
      .from('automation_workflows')
      .insert(workflow)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Failed to create workflow', 'WORKFLOW_CREATE_FAILED', 500);
    }

    logger.info('Workflow created', { id: data.id });
    return data;
  } catch (error) {
    logger.error('Error creating workflow', { error, workflow });
    throw error;
  }
}

/**
 * Update a workflow
 */
export async function updateWorkflow(
  id: string,
  updates: Partial<Omit<AutomationWorkflow, 'id' | 'account_id' | 'created_at' | 'execution_count' | 'last_executed_at'>>
): Promise<AutomationWorkflow> {
  try {
    logger.info('Updating workflow', { id });

    const { data, error } = await supabase
      .from('automation_workflows')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Workflow not found', 'WORKFLOW_NOT_FOUND', 404);
    }

    logger.info('Workflow updated', { id });
    return data;
  } catch (error) {
    logger.error('Error updating workflow', { error, id });
    throw error;
  }
}

/**
 * Delete a workflow
 */
export async function deleteWorkflow(id: string): Promise<void> {
  try {
    logger.info('Deleting workflow', { id });

    const { error } = await supabase.from('automation_workflows').delete().eq('id', id);

    if (error) throw handleDatabaseError(error);

    logger.info('Workflow deleted', { id });
  } catch (error) {
    logger.error('Error deleting workflow', { error, id });
    throw error;
  }
}

/**
 * Toggle workflow active status
 */
export async function toggleWorkflowStatus(id: string, isActive: boolean): Promise<AutomationWorkflow> {
  return updateWorkflow(id, { is_active: isActive });
}

/**
 * Execute a workflow
 */
export async function executeWorkflow(
  workflowId: string,
  triggerData?: Record<string, unknown>
): Promise<WorkflowExecution> {
  try {
    logger.info('Executing workflow', { workflowId, triggerData });

    // Get workflow
    const workflow = await getWorkflow(workflowId);
    if (!workflow) {
      throw new AppError('Workflow not found', 'WORKFLOW_NOT_FOUND', 404);
    }

    if (!workflow.is_active) {
      throw new AppError('Workflow is not active', 'WORKFLOW_INACTIVE', 400);
    }

    // Create execution record
    const { data: execution, error } = await supabase
      .from('workflow_executions')
      .insert({
        workflow_id: workflowId,
        trigger_data: triggerData,
        status: 'pending',
        execution_log: [],
      })
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!execution) {
      throw new AppError('Failed to create execution', 'EXECUTION_CREATE_FAILED', 500);
    }

    // Start execution (this would typically be handled by a worker)
    // For now, we'll just mark it as running and return
    await updateExecutionStatus(execution.id, 'running');

    logger.info('Workflow execution started', { executionId: execution.id });
    return execution;
  } catch (error) {
    logger.error('Error executing workflow', { error, workflowId });
    throw error;
  }
}

/**
 * Get workflow executions
 */
export async function getWorkflowExecutions(
  workflowId: string,
  limit = 50
): Promise<WorkflowExecution[]> {
  try {
    const { data, error } = await supabase
      .from('workflow_executions')
      .select('*')
      .eq('workflow_id', workflowId)
      .order('started_at', { ascending: false })
      .limit(limit);

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching workflow executions', { error, workflowId });
    throw error;
  }
}

/**
 * Get a single execution
 */
export async function getExecution(id: string): Promise<WorkflowExecution | null> {
  try {
    const { data, error } = await supabase
      .from('workflow_executions')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw handleDatabaseError(error);
    return data;
  } catch (error) {
    logger.error('Error fetching execution', { error, id });
    throw error;
  }
}

/**
 * Update execution status
 */
export async function updateExecutionStatus(
  id: string,
  status: WorkflowExecution['status'],
  errorMessage?: string
): Promise<WorkflowExecution> {
  try {
    const updates: any = { status };

    if (status === 'completed' || status === 'failed' || status === 'cancelled') {
      updates.completed_at = new Date().toISOString();
    }

    if (errorMessage) {
      updates.error_message = errorMessage;
    }

    const { data, error } = await supabase
      .from('workflow_executions')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Execution not found', 'EXECUTION_NOT_FOUND', 404);
    }

    return data;
  } catch (error) {
    logger.error('Error updating execution status', { error, id, status });
    throw error;
  }
}

/**
 * Add log entry to execution
 */
export async function addExecutionLog(
  id: string,
  logEntry: {
    timestamp: string;
    action: string;
    status: string;
    message?: string;
  }
): Promise<WorkflowExecution> {
  try {
    const execution = await getExecution(id);
    if (!execution) {
      throw new AppError('Execution not found', 'EXECUTION_NOT_FOUND', 404);
    }

    const updatedLog = [...execution.execution_log, logEntry];

    const { data, error } = await supabase
      .from('workflow_executions')
      .update({ execution_log: updatedLog })
      .eq('id', id)
      .select()
      .single();

    if (error) throw handleDatabaseError(error);
    if (!data) {
      throw new AppError('Execution not found', 'EXECUTION_NOT_FOUND', 404);
    }

    return data;
  } catch (error) {
    logger.error('Error adding execution log', { error, id });
    throw error;
  }
}

/**
 * Get workflows by trigger type
 */
export async function getWorkflowsByTrigger(
  triggerType: string,
  accountId?: string
): Promise<AutomationWorkflow[]> {
  try {
    let query = supabase
      .from('automation_workflows')
      .select('*')
      .eq('trigger_type', triggerType)
      .eq('is_active', true);

    if (accountId) {
      query = query.eq('account_id', accountId);
    }

    const { data, error } = await query;

    if (error) throw handleDatabaseError(error);
    return data || [];
  } catch (error) {
    logger.error('Error fetching workflows by trigger', { error, triggerType });
    throw error;
  }
}

/**
 * Test a workflow (dry run without actually executing actions)
 */
export async function testWorkflow(
  workflowId: string,
  testData?: Record<string, unknown>
): Promise<{ success: boolean; errors: string[] }> {
  try {
    logger.info('Testing workflow', { workflowId });

    const workflow = await getWorkflow(workflowId);
    if (!workflow) {
      throw new AppError('Workflow not found', 'WORKFLOW_NOT_FOUND', 404);
    }

    const errors: string[] = [];

    // Validate trigger conditions
    if (!workflow.trigger_type) {
      errors.push('Missing trigger type');
    }

    // Validate actions
    if (!Array.isArray(workflow.actions) || workflow.actions.length === 0) {
      errors.push('Workflow must have at least one action');
    }

    workflow.actions.forEach((action, index) => {
      if (!action.type) {
        errors.push(`Action ${index + 1}: Missing action type`);
      }
      if (!action.config) {
        errors.push(`Action ${index + 1}: Missing action configuration`);
      }
    });

    return {
      success: errors.length === 0,
      errors,
    };
  } catch (error) {
    logger.error('Error testing workflow', { error, workflowId });
    throw error;
  }
}
