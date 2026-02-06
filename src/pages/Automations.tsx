import React, { useState, useEffect } from 'react';
import { Zap, Plus, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import WorkflowBuilder from '@/components/automation/WorkflowBuilder';
import WorkflowExecutionLog from '@/components/automation/WorkflowExecutionLog';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorDisplay from '@/components/shared/ErrorDisplay';
import EmptyState from '@/components/shared/EmptyState';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { getWorkflows, toggleWorkflowStatus, executeWorkflow } from '@/lib/workflows';
import type { AutomationWorkflow } from '@/types/features';
import { logger } from '@/lib/logger';

/**
 * Automations page
 * Manage and execute automated workflows
 */
export default function AutomationsPage() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [workflows, setWorkflows] = useState<AutomationWorkflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingWorkflow, setEditingWorkflow] = useState<AutomationWorkflow | null>(null);

  useEffect(() => {
    if (profile?.account_id) {
      loadWorkflows();
    }
  }, [profile]);

  const loadWorkflows = async () => {
    if (!profile?.account_id) return;

    try {
      setLoading(true);
      setError(null);
      const data = await getWorkflows(profile.account_id);
      setWorkflows(data);
    } catch (err) {
      setError(err as Error);
      logger.error('Error loading workflows', { error: err });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (workflow: AutomationWorkflow) => {
    try {
      await toggleWorkflowStatus(workflow.id, !workflow.is_active);
      await loadWorkflows();
      toast({
        title: workflow.is_active ? 'Workflow Deactivated' : 'Workflow Activated',
        description: `${workflow.name} has been ${workflow.is_active ? 'deactivated' : 'activated'}.`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: (error as Error).message,
        variant: 'destructive',
      });
      logger.error('Error toggling workflow', { error });
    }
  };

  const handleExecute = async (workflow: AutomationWorkflow) => {
    try {
      await executeWorkflow(workflow.id);
      toast({
        title: 'Workflow Executing',
        description: `${workflow.name} has been started.`,
      });
    } catch (error) {
      toast({
        title: 'Execution Error',
        description: (error as Error).message,
        variant: 'destructive',
      });
      logger.error('Error executing workflow', { error });
    }
  };

  const activeWorkflows = workflows.filter((w) => w.is_active);
  const inactiveWorkflows = workflows.filter((w) => !w.is_active);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Zap className="h-8 w-8" />
              Automated Workflows
            </h1>
            <p className="text-muted-foreground mt-1">
              Create and manage automation workflows for your content
            </p>
          </div>
          <Button onClick={() => setShowBuilder(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Workflow
          </Button>
        </div>

        {loading ? (
          <LoadingSpinner text="Loading workflows..." />
        ) : error ? (
          <ErrorDisplay error={error} onRetry={loadWorkflows} />
        ) : showBuilder ? (
          <WorkflowBuilder
            accountId={profile?.account_id || ''}
            workflow={editingWorkflow}
            onSave={() => {
              setShowBuilder(false);
              setEditingWorkflow(null);
              loadWorkflows();
            }}
            onCancel={() => {
              setShowBuilder(false);
              setEditingWorkflow(null);
            }}
          />
        ) : workflows.length === 0 ? (
          <EmptyState
            title="No Workflows Yet"
            description="Create your first automation workflow to streamline your content production."
            icon={Zap}
            action={{
              label: 'Create Workflow',
              onClick: () => setShowBuilder(true),
            }}
          />
        ) : (
          <Tabs defaultValue="active" className="space-y-6">
            <TabsList>
              <TabsTrigger value="active" className="flex items-center gap-2">
                Active
                {activeWorkflows.length > 0 && (
                  <Badge variant="secondary">{activeWorkflows.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="inactive" className="flex items-center gap-2">
                Inactive
                {inactiveWorkflows.length > 0 && (
                  <Badge variant="secondary">{inactiveWorkflows.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="logs">Execution Logs</TabsTrigger>
            </TabsList>

            <TabsContent value="active" className="space-y-4">
              {activeWorkflows.length === 0 ? (
                <EmptyState
                  title="No Active Workflows"
                  description="Activate a workflow to start automating your content production."
                  icon={Zap}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activeWorkflows.map((workflow) => (
                    <Card key={workflow.id}>
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle>{workflow.name}</CardTitle>
                            <CardDescription>{workflow.description}</CardDescription>
                          </div>
                          <Badge variant="default">Active</Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="text-sm text-muted-foreground">
                          <p>Trigger: {workflow.trigger_type}</p>
                          <p>Actions: {workflow.actions.length}</p>
                          <p>Executions: {workflow.execution_count}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleExecute(workflow)}
                            className="flex-1"
                          >
                            <Play className="h-4 w-4 mr-2" />
                            Run Now
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleToggleActive(workflow)}
                          >
                            Deactivate
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="inactive" className="space-y-4">
              {inactiveWorkflows.length === 0 ? (
                <EmptyState
                  title="No Inactive Workflows"
                  description="All your workflows are currently active."
                  icon={Zap}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {inactiveWorkflows.map((workflow) => (
                    <Card key={workflow.id} className="opacity-75">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle>{workflow.name}</CardTitle>
                            <CardDescription>{workflow.description}</CardDescription>
                          </div>
                          <Badge variant="secondary">Inactive</Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="text-sm text-muted-foreground">
                          <p>Trigger: {workflow.trigger_type}</p>
                          <p>Actions: {workflow.actions.length}</p>
                          <p>Executions: {workflow.execution_count}</p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleToggleActive(workflow)}
                          className="w-full"
                        >
                          Activate
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="logs" className="space-y-4">
              <WorkflowExecutionLog workflows={workflows} />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </DashboardLayout>
  );
}
