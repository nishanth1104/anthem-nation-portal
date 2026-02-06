import React, { useState, useEffect } from 'react';
import { Plus, Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import BrandKitList from '@/components/brand/BrandKitList';
import BrandKitEditor from '@/components/brand/BrandKitEditor';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorDisplay from '@/components/shared/ErrorDisplay';
import EmptyState from '@/components/shared/EmptyState';
import { getBrandKits, getActiveBrandKit, updateBrandKit } from '@/lib/brandKits';
import type { BrandKit } from '@/types/features';
import { logger } from '@/lib/logger';

/**
 * Brand Kit Management page
 * Allows users to create and manage brand kits with logos, colors, and style guides
 */
export default function BrandKitPage() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [brandKits, setBrandKits] = useState<BrandKit[]>([]);
  const [activeBrandKit, setActiveBrandKit] = useState<BrandKit | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [editingKit, setEditingKit] = useState<BrandKit | null>(null);

  useEffect(() => {
    if (profile?.account_id) {
      loadBrandKits();
    }
  }, [profile]);

  const loadBrandKits = async () => {
    if (!profile?.account_id) return;

    try {
      setLoading(true);
      setError(null);
      const [kits, activeKit] = await Promise.all([
        getBrandKits(profile.account_id),
        getActiveBrandKit(profile.account_id),
      ]);
      setBrandKits(kits);
      setActiveBrandKit(activeKit);
    } catch (err) {
      setError(err as Error);
      logger.error('Error loading brand kits', { error: err });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNew = () => {
    setEditingKit(null);
    setShowEditor(true);
  };

  const handleEdit = (kit: BrandKit) => {
    setEditingKit(kit);
    setShowEditor(true);
  };

  const handleSave = async () => {
    setShowEditor(false);
    setEditingKit(null);
    await loadBrandKits();
    toast({
      title: 'Brand Kit Saved',
      description: 'Your brand kit has been saved successfully.',
    });
  };

  const handleSetActive = async (kit: BrandKit) => {
    try {
      await updateBrandKit(kit.id, { is_active: true });
      await loadBrandKits();
      toast({
        title: 'Active Brand Kit Updated',
        description: `${kit.name} is now your active brand kit.`,
      });
    } catch (err) {
      toast({
        title: 'Error',
        description: (err as Error).message,
        variant: 'destructive',
      });
      logger.error('Error setting active brand kit', { error: err });
    }
  };

  const handleCancel = () => {
    setShowEditor(false);
    setEditingKit(null);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Palette className="h-8 w-8" />
              Brand Kits
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage your brand assets, colors, and style guides
            </p>
          </div>
          {!showEditor && (
            <Button onClick={handleCreateNew}>
              <Plus className="h-4 w-4 mr-2" />
              Create Brand Kit
            </Button>
          )}
        </div>

        {loading ? (
          <LoadingSpinner text="Loading brand kits..." />
        ) : error ? (
          <ErrorDisplay error={error} onRetry={loadBrandKits} />
        ) : showEditor ? (
          <BrandKitEditor
            accountId={profile?.account_id || ''}
            brandKit={editingKit}
            onSave={handleSave}
            onCancel={handleCancel}
          />
        ) : brandKits.length === 0 ? (
          <EmptyState
            title="No Brand Kits Yet"
            description="Create your first brand kit to maintain consistent branding across all your content."
            icon={Palette}
            action={{
              label: 'Create Brand Kit',
              onClick: handleCreateNew,
            }}
          />
        ) : (
          <Tabs defaultValue="all" className="space-y-6">
            <TabsList>
              <TabsTrigger value="all">All Brand Kits</TabsTrigger>
              <TabsTrigger value="active">Active Kit</TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="space-y-4">
              <BrandKitList
                brandKits={brandKits}
                activeBrandKitId={activeBrandKit?.id}
                onEdit={handleEdit}
                onSetActive={handleSetActive}
                onRefresh={loadBrandKits}
              />
            </TabsContent>

            <TabsContent value="active" className="space-y-4">
              {activeBrandKit ? (
                <BrandKitList
                  brandKits={[activeBrandKit]}
                  activeBrandKitId={activeBrandKit.id}
                  onEdit={handleEdit}
                  onSetActive={handleSetActive}
                  onRefresh={loadBrandKits}
                />
              ) : (
                <EmptyState
                  title="No Active Brand Kit"
                  description="Set one of your brand kits as active to use it in your projects."
                  icon={Palette}
                />
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </DashboardLayout>
  );
}
