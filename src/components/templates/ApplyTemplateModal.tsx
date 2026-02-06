import React, { useState, useEffect } from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { applyTemplate, getTemplateParameters } from '@/lib/templates';
import { supabase } from '@/lib/supabaseClient';
import type { VideoTemplate, TemplateParameter } from '@/types/features';
import { logger } from '@/lib/logger';

interface ApplyTemplateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: VideoTemplate;
  accountId: string;
}

/**
 * Apply Template Modal component
 * Dialog to apply a template to a project with parameter configuration
 */
export default function ApplyTemplateModal({
  open,
  onOpenChange,
  template,
  accountId,
}: ApplyTemplateModalProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [projects, setProjects] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [parameters, setParameters] = useState<TemplateParameter[]>([]);

  useEffect(() => {
    if (open) {
      loadProjects();
      loadParameters();
    }
  }, [open, template.id]);

  const loadProjects = async () => {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('id, name')
        .eq('account_id', accountId)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setProjects(data || []);
    } catch (error) {
      logger.error('Error loading projects', { error });
    }
  };

  const loadParameters = async () => {
    try {
      const params = await getTemplateParameters(template.id);
      setParameters(params);
    } catch (error) {
      logger.error('Error loading template parameters', { error });
    }
  };

  const handleApply = async () => {
    if (!selectedProject) {
      toast({
        title: 'Select Project',
        description: 'Please select a project to apply this template to.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      await applyTemplate(selectedProject, template.id);

      toast({
        title: 'Template Applied',
        description: `${template.name} has been applied to your project.`,
      });

      onOpenChange(false);
    } catch (error) {
      toast({
        title: 'Error',
        description: (error as Error).message,
        variant: 'destructive',
      });
      logger.error('Error applying template', { error });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Apply Template: {template.name}</DialogTitle>
          <DialogDescription>
            Select a project and configure template parameters
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Project Selection */}
          <div className="space-y-2">
            <Label htmlFor="project">Select Project</Label>
            <Select value={selectedProject} onValueChange={setSelectedProject}>
              <SelectTrigger id="project">
                <SelectValue placeholder="Choose a project" />
              </SelectTrigger>
              <SelectContent>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Template Preview */}
          {template.preview_video_url && (
            <div className="space-y-2">
              <Label>Template Preview</Label>
              <div className="aspect-video bg-muted rounded-lg overflow-hidden">
                <video
                  src={template.preview_video_url}
                  controls
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}

          {/* Template Info */}
          <div className="space-y-2">
            <Label>About This Template</Label>
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm">{template.description || 'No description available.'}</p>
              <div className="mt-3 flex items-center gap-4 text-sm text-muted-foreground">
                <span>{template.usage_count.toLocaleString()} uses</span>
                {template.average_rating && (
                  <span>{template.average_rating.toFixed(1)} / 5.0 rating</span>
                )}
              </div>
            </div>
          </div>

          {/* Parameters (if any) */}
          {parameters.length > 0 && (
            <div className="space-y-2">
              <Label>Template Parameters</Label>
              <p className="text-sm text-muted-foreground">
                This template has {parameters.length} configurable parameter
                {parameters.length !== 1 ? 's' : ''}
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleApply} disabled={loading}>
            <Check className="h-4 w-4 mr-2" />
            {loading ? 'Applying...' : 'Apply Template'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
