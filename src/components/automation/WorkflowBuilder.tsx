import React, { useState } from 'react';
import { Save, X, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import TriggerSelector from '@/components/automation/TriggerSelector';
import ActionConfigurator from '@/components/automation/ActionConfigurator';
import { createWorkflow, updateWorkflow } from '@/lib/workflows';
import type { AutomationWorkflow, NewAutomationWorkflow } from '@/types/features';
import { logger } from '@/lib/logger';

interface WorkflowBuilderProps {
  accountId: string;
  workflow?: AutomationWorkflow | null;
  onSave: () => void;
  onCancel: () => void;
}

/**
 * Workflow Builder component
 * Visual workflow builder with trigger and action configuration
 */
export default function WorkflowBuilder({
  accountId,
  workflow,
  onSave,
  onCancel,
}: WorkflowBuilderProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState(workflow?.name || '');
  const [description, setDescription] = useState(workflow?.description || '');
  const [triggerType, setTriggerType] = useState(workflow?.trigger_type || '');
  const [isActive, setIsActive] = useState(workflow?.is_active || false);
  const [actions, setActions] = useState<Array<{ type: string; config: Record<string, unknown> }>>(
    workflow?.actions || [{ type: '', config: {} }]
  );

  const handleAddAction = () => {
    setActions([...actions, { type: '', config: {} }]);
  };

  const handleRemoveAction = (index: number) => {
    setActions(actions.filter((_, i) => i !== index));
  };

  const handleActionChange = (
    index: number,
    actionType: string,
    config: Record<string, unknown>
  ) => {
    const updated = [...actions];
    updated[index] = { type: actionType, config };
    setActions(updated);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please enter a workflow name.',
        variant: 'destructive',
      });
      return;
    }

    if (!triggerType) {
      toast({
        title: 'Validation Error',
        description: 'Please select a trigger type.',
        variant: 'destructive',
      });
      return;
    }

    if (actions.length === 0 || !actions[0].type) {
      toast({
        title: 'Validation Error',
        description: 'Please add at least one action.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const workflowData: NewAutomationWorkflow = {
        account_id: accountId,
        name: name.trim(),
        description: description.trim() || undefined,
        trigger_type: triggerType,
        trigger_conditions: {},
        actions: actions.filter((a) => a.type),
        is_active: isActive,
      };

      if (workflow?.id) {
        await updateWorkflow(workflow.id, workflowData);
      } else {
        await createWorkflow(workflowData);
      }

      toast({
        title: workflow ? 'Workflow Updated' : 'Workflow Created',
        description: 'Your workflow has been saved successfully.',
      });

      onSave();
    } catch (error) {
      toast({
        title: 'Error',
        description: (error as Error).message,
        variant: 'destructive',
      });
      logger.error('Error saving workflow', { error });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>{workflow ? 'Edit Workflow' : 'Create Workflow'}</CardTitle>
            <CardDescription>Design an automated workflow for your content</CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onCancel} disabled={loading}>
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={loading}>
              <Save className="h-4 w-4 mr-2" />
              {loading ? 'Saving...' : 'Save Workflow'}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Basic Information */}
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Workflow Name</Label>
            <Input
              id="name"
              placeholder="e.g., Auto-publish to TikTok"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Describe what this workflow does..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[80px]"
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="is-active">Active Workflow</Label>
              <p className="text-sm text-muted-foreground">
                Enable this workflow to run automatically
              </p>
            </div>
            <Switch id="is-active" checked={isActive} onCheckedChange={setIsActive} />
          </div>
        </div>

        {/* Trigger Section */}
        <div className="space-y-4 pt-4 border-t">
          <div>
            <h3 className="text-lg font-semibold mb-2">Trigger</h3>
            <p className="text-sm text-muted-foreground mb-4">
              What event should start this workflow?
            </p>
            <TriggerSelector value={triggerType} onChange={setTriggerType} />
          </div>
        </div>

        {/* Actions Section */}
        <div className="space-y-4 pt-4 border-t">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Actions</h3>
              <p className="text-sm text-muted-foreground">
                What should happen when this workflow is triggered?
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleAddAction}>
              <Plus className="h-4 w-4 mr-2" />
              Add Action
            </Button>
          </div>

          <div className="space-y-3">
            {actions.map((action, index) => (
              <Card key={index}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <ActionConfigurator
                        actionType={action.type}
                        config={action.config}
                        onChange={(type, config) => handleActionChange(index, type, config)}
                      />
                    </div>
                    {actions.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveAction(index)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
