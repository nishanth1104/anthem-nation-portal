import React, { useState } from 'react';
import { Save, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { createTemplate } from '@/lib/templates';
import type { NewVideoTemplate } from '@/types/features';
import { logger } from '@/lib/logger';

interface TemplateEditorProps {
  userId: string;
  onSave: () => void;
  onCancel: () => void;
}

/**
 * Template Editor component
 * Form to create or edit video templates
 */
export default function TemplateEditor({ userId, onSave, onCancel }: TemplateEditorProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [previewVideoUrl, setPreviewVideoUrl] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [isPremium, setIsPremium] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please enter a template name.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const templateData: NewVideoTemplate = {
        name: name.trim(),
        category: category.trim() || undefined,
        description: description.trim() || undefined,
        thumbnail_url: thumbnailUrl.trim() || undefined,
        preview_video_url: previewVideoUrl.trim() || undefined,
        template_data: {}, // This would contain actual template configuration
        is_public: isPublic,
        is_premium: isPremium,
        created_by: userId,
      };

      await createTemplate(templateData);

      toast({
        title: 'Template Created',
        description: 'Your template has been saved successfully.',
      });

      onSave();
    } catch (error) {
      toast({
        title: 'Error',
        description: (error as Error).message,
        variant: 'destructive',
      });
      logger.error('Error creating template', { error });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Create Template</CardTitle>
            <CardDescription>Design a reusable video editing template</CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onCancel} disabled={loading}>
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={loading}>
              <Save className="h-4 w-4 mr-2" />
              {loading ? 'Saving...' : 'Save Template'}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Basic Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="name">Template Name</Label>
            <Input
              id="name"
              placeholder="e.g., Podcast Intro Template"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Input
              id="category"
              placeholder="e.g., Intro, Outro, Full Edit"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            placeholder="Describe what makes this template useful..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="min-h-[100px]"
          />
        </div>

        {/* Media URLs */}
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="thumbnail">Thumbnail URL</Label>
            <Input
              id="thumbnail"
              placeholder="https://..."
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="preview">Preview Video URL</Label>
            <Input
              id="preview"
              placeholder="https://..."
              value={previewVideoUrl}
              onChange={(e) => setPreviewVideoUrl(e.target.value)}
            />
          </div>
        </div>

        {/* Settings */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="is-public">Public Template</Label>
              <p className="text-sm text-muted-foreground">
                Make this template available to all users
              </p>
            </div>
            <Switch
              id="is-public"
              checked={isPublic}
              onCheckedChange={setIsPublic}
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="is-premium">Premium Template</Label>
              <p className="text-sm text-muted-foreground">
                Restrict access to premium users
              </p>
            </div>
            <Switch
              id="is-premium"
              checked={isPremium}
              onCheckedChange={setIsPremium}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
