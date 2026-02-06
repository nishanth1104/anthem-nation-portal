import React, { useState, useEffect } from 'react';
import { Save, X, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import ColorPicker from '@/components/brand/ColorPicker';
import AssetUploader from '@/components/brand/AssetUploader';
import { createBrandKit, updateBrandKit, getBrandAssets } from '@/lib/brandKits';
import type { BrandKit, NewBrandKit, BrandAsset } from '@/types/features';
import { logger } from '@/lib/logger';

interface BrandKitEditorProps {
  accountId: string;
  brandKit?: BrandKit | null;
  onSave: () => void;
  onCancel: () => void;
}

/**
 * Brand Kit Editor component
 * Form to create or edit a brand kit with colors, fonts, and assets
 */
export default function BrandKitEditor({
  accountId,
  brandKit,
  onSave,
  onCancel,
}: BrandKitEditorProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState(brandKit?.name || '');
  const [logoUrl, setLogoUrl] = useState(brandKit?.logo_url || '');
  const [primaryColor, setPrimaryColor] = useState(brandKit?.primary_color || '#000000');
  const [secondaryColor, setSecondaryColor] = useState(brandKit?.secondary_color || '#FFFFFF');
  const [accentColor, setAccentColor] = useState(brandKit?.accent_color || '#FF5722');
  const [fontFamily, setFontFamily] = useState(brandKit?.font_family || 'Inter');
  const [fontUrl, setFontUrl] = useState(brandKit?.font_url || '');
  const [styleGuideUrl, setStyleGuideUrl] = useState(brandKit?.style_guide_url || '');
  const [isActive, setIsActive] = useState(brandKit?.is_active || false);
  const [assets, setAssets] = useState<BrandAsset[]>([]);

  useEffect(() => {
    if (brandKit?.id) {
      loadAssets();
    }
  }, [brandKit?.id]);

  const loadAssets = async () => {
    if (!brandKit?.id) return;
    try {
      const loadedAssets = await getBrandAssets(brandKit.id);
      setAssets(loadedAssets);
    } catch (error) {
      logger.error('Error loading brand assets', { error });
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please enter a name for your brand kit.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const brandKitData: NewBrandKit = {
        account_id: accountId,
        name: name.trim(),
        logo_url: logoUrl || undefined,
        primary_color: primaryColor,
        secondary_color: secondaryColor,
        accent_color: accentColor,
        font_family: fontFamily,
        font_url: fontUrl || undefined,
        style_guide_url: styleGuideUrl || undefined,
        template_preferences: {},
        is_active: isActive,
      };

      if (brandKit?.id) {
        await updateBrandKit(brandKit.id, brandKitData);
      } else {
        await createBrandKit(brandKitData);
      }

      onSave();
    } catch (error) {
      toast({
        title: 'Error',
        description: (error as Error).message,
        variant: 'destructive',
      });
      logger.error('Error saving brand kit', { error });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{brandKit ? 'Edit Brand Kit' : 'Create Brand Kit'}</CardTitle>
              <CardDescription>
                Define your brand colors, fonts, and assets
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onCancel} disabled={loading}>
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={loading}>
                <Save className="h-4 w-4 mr-2" />
                {loading ? 'Saving...' : 'Save Brand Kit'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Brand Kit Name</Label>
              <Input
                id="name"
                placeholder="e.g., Main Brand, Holiday Campaign"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="is-active"
                checked={isActive}
                onCheckedChange={setIsActive}
              />
              <Label htmlFor="is-active">Set as active brand kit</Label>
            </div>
          </div>

          {/* Logo */}
          <div className="space-y-2">
            <Label htmlFor="logo">Logo URL</Label>
            <Input
              id="logo"
              placeholder="https://..."
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
            />
            {logoUrl && (
              <div className="mt-2 p-4 border rounded-lg bg-muted flex items-center justify-center">
                <img
                  src={logoUrl}
                  alt="Logo preview"
                  className="max-h-20 object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
            )}
          </div>

          {/* Colors */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Brand Colors</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <ColorPicker
                label="Primary Color"
                value={primaryColor}
                onChange={setPrimaryColor}
              />
              <ColorPicker
                label="Secondary Color"
                value={secondaryColor}
                onChange={setSecondaryColor}
              />
              <ColorPicker
                label="Accent Color"
                value={accentColor}
                onChange={setAccentColor}
              />
            </div>
          </div>

          {/* Typography */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Typography</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="font-family">Font Family</Label>
                <Input
                  id="font-family"
                  placeholder="Inter, Roboto, etc."
                  value={fontFamily}
                  onChange={(e) => setFontFamily(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="font-url">Font URL (optional)</Label>
                <Input
                  id="font-url"
                  placeholder="Google Fonts URL"
                  value={fontUrl}
                  onChange={(e) => setFontUrl(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Style Guide */}
          <div className="space-y-2">
            <Label htmlFor="style-guide">Style Guide URL (optional)</Label>
            <Input
              id="style-guide"
              placeholder="Link to your brand style guide"
              value={styleGuideUrl}
              onChange={(e) => setStyleGuideUrl(e.target.value)}
            />
          </div>

          {/* Assets */}
          {brandKit?.id && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Brand Assets</h3>
              <AssetUploader
                brandKitId={brandKit.id}
                assets={assets}
                onAssetsChange={loadAssets}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
