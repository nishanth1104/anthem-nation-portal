import React, { useState, useEffect } from 'react';
import { Layout, Search, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import TemplateCard from '@/components/templates/TemplateCard';
import TemplateEditor from '@/components/templates/TemplateEditor';
import ApplyTemplateModal from '@/components/templates/ApplyTemplateModal';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorDisplay from '@/components/shared/ErrorDisplay';
import EmptyState from '@/components/shared/EmptyState';
import { getTemplates } from '@/lib/templates';
import type { VideoTemplate } from '@/types/features';
import { logger } from '@/lib/logger';

/**
 * Templates page
 * Browse and manage video editing templates
 */
export default function TemplatesPage() {
  const { profile } = useAuth();
  const [templates, setTemplates] = useState<VideoTemplate[]>([]);
  const [filteredTemplates, setFilteredTemplates] = useState<VideoTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showEditor, setShowEditor] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<VideoTemplate | null>(null);
  const [showApplyModal, setShowApplyModal] = useState(false);

  useEffect(() => {
    loadTemplates();
  }, [profile]);

  useEffect(() => {
    filterTemplates();
  }, [templates, searchQuery, categoryFilter]);

  const loadTemplates = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getTemplates(undefined, profile?.id);
      setTemplates(data);
    } catch (err) {
      setError(err as Error);
      logger.error('Error loading templates', { error: err });
    } finally {
      setLoading(false);
    }
  };

  const filterTemplates = () => {
    let filtered = templates;

    if (categoryFilter && categoryFilter !== 'all') {
      filtered = filtered.filter((t) => t.category === categoryFilter);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.name.toLowerCase().includes(query) ||
          t.description?.toLowerCase().includes(query)
      );
    }

    setFilteredTemplates(filtered);
  };

  const handleApplyTemplate = (template: VideoTemplate) => {
    setSelectedTemplate(template);
    setShowApplyModal(true);
  };

  const categories = ['all', ...new Set(templates.map((t) => t.category).filter(Boolean))];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Layout className="h-8 w-8" />
              Template Library
            </h1>
            <p className="text-muted-foreground mt-1">
              Browse and apply professional video editing templates
            </p>
          </div>
          <Button onClick={() => setShowEditor(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Template
          </Button>
        </div>

        {/* Filters */}
        {!showEditor && (
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search templates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category === 'all' ? 'All Categories' : category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {loading ? (
          <LoadingSpinner text="Loading templates..." />
        ) : error ? (
          <ErrorDisplay error={error} onRetry={loadTemplates} />
        ) : showEditor ? (
          <TemplateEditor
            userId={profile?.id || ''}
            onSave={() => {
              setShowEditor(false);
              loadTemplates();
            }}
            onCancel={() => setShowEditor(false)}
          />
        ) : filteredTemplates.length === 0 ? (
          <EmptyState
            title="No Templates Found"
            description={
              searchQuery || categoryFilter !== 'all'
                ? 'Try adjusting your filters.'
                : 'Create your first template to get started.'
            }
            icon={Layout}
            action={
              !searchQuery && categoryFilter === 'all'
                ? {
                    label: 'Create Template',
                    onClick: () => setShowEditor(true),
                  }
                : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTemplates.map((template) => (
              <TemplateCard
                key={template.id}
                template={template}
                onApply={handleApplyTemplate}
                onRefresh={loadTemplates}
              />
            ))}
          </div>
        )}

        {selectedTemplate && (
          <ApplyTemplateModal
            open={showApplyModal}
            onOpenChange={setShowApplyModal}
            template={selectedTemplate}
            accountId={profile?.account_id || ''}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
