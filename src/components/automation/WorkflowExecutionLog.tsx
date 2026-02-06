import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import EmptyState from '@/components/shared/EmptyState';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import { getWorkflowExecutions } from '@/lib/workflows';
import type { AutomationWorkflow, WorkflowExecution } from '@/types/features';
import { logger } from '@/lib/logger';

interface WorkflowExecutionLogProps {
  workflows: AutomationWorkflow[];
}

/**
 * Workflow Execution Log component
 * Displays execution history table with status and details
 */
export default function WorkflowExecutionLog({ workflows }: WorkflowExecutionLogProps) {
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>('all');
  const [executions, setExecutions] = useState<WorkflowExecution[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (selectedWorkflowId !== 'all') {
      loadExecutions(selectedWorkflowId);
    }
  }, [selectedWorkflowId]);

  const loadExecutions = async (workflowId: string) => {
    setLoading(true);
    try {
      const data = await getWorkflowExecutions(workflowId, 50);
      setExecutions(data);
    } catch (error) {
      logger.error('Error loading executions', { error });
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: WorkflowExecution['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'running':
        return <Clock className="h-4 w-4 text-blue-500 animate-pulse" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-gray-500" />;
      case 'cancelled':
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
      default:
        return null;
    }
  };

  const getStatusBadge = (status: WorkflowExecution['status']) => {
    const variants: Record<WorkflowExecution['status'], 'default' | 'secondary' | 'destructive'> = {
      pending: 'secondary',
      running: 'default',
      completed: 'default',
      failed: 'destructive',
      cancelled: 'secondary',
    };

    return (
      <Badge variant={variants[status]} className="flex items-center gap-1">
        {getStatusIcon(status)}
        <span className="capitalize">{status}</span>
      </Badge>
    );
  };

  const formatDuration = (started: string, completed?: string) => {
    if (!completed) return 'In progress';
    const duration = new Date(completed).getTime() - new Date(started).getTime();
    const seconds = Math.floor(duration / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m ${seconds % 60}s`;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <CardTitle>Execution Log</CardTitle>
            <CardDescription>View workflow execution history and status</CardDescription>
          </div>
          <Select value={selectedWorkflowId} onValueChange={setSelectedWorkflowId}>
            <SelectTrigger className="w-full md:w-[300px]">
              <SelectValue placeholder="Select workflow" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Workflows</SelectItem>
              {workflows.map((workflow) => (
                <SelectItem key={workflow.id} value={workflow.id}>
                  {workflow.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {selectedWorkflowId === 'all' ? (
          <EmptyState
            title="Select a Workflow"
            description="Choose a workflow from the dropdown to view its execution history."
            icon={Clock}
          />
        ) : loading ? (
          <LoadingSpinner text="Loading executions..." />
        ) : executions.length === 0 ? (
          <EmptyState
            title="No Executions Yet"
            description="This workflow hasn't been executed yet."
            icon={Clock}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Status</TableHead>
                <TableHead>Started</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Actions</TableHead>
                <TableHead>Result</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {executions.map((execution) => (
                <TableRow key={execution.id}>
                  <TableCell>{getStatusBadge(execution.status)}</TableCell>
                  <TableCell>
                    {new Date(execution.started_at).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    {formatDuration(execution.started_at, execution.completed_at)}
                  </TableCell>
                  <TableCell>
                    {execution.execution_log.length} step{execution.execution_log.length !== 1 ? 's' : ''}
                  </TableCell>
                  <TableCell className="max-w-md">
                    {execution.error_message ? (
                      <span className="text-sm text-destructive">{execution.error_message}</span>
                    ) : execution.status === 'completed' ? (
                      <span className="text-sm text-muted-foreground">Success</span>
                    ) : (
                      <span className="text-sm text-muted-foreground">-</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
