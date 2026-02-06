import React, { useState } from 'react';
import { Upload, Trash2, FileIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import EmptyState from '@/components/shared/EmptyState';
import { uploadBrandAsset, deleteBrandAsset } from '@/lib/brandKits';
import type { BrandAsset, NewBrandAsset } from '@/types/features';
import { logger } from '@/lib/logger';

interface AssetUploaderProps {
  brandKitId: string;
  assets: BrandAsset[];
  onAssetsChange: () => void;
}

const ASSET_TYPES = [
  { value: 'logo', label: 'Logo' },
  { value: 'watermark', label: 'Watermark' },
  { value: 'intro', label: 'Intro Video' },
  { value: 'outro', label: 'Outro Video' },
  { value: 'music', label: 'Music' },
  { value: 'font', label: 'Font File' },
  { value: 'graphic', label: 'Graphic' },
  { value: 'overlay', label: 'Overlay' },
] as const;

/**
 * Asset Uploader component
 * Manages brand assets like logos, watermarks, intro/outro videos
 */
export default function AssetUploader({
  brandKitId,
  assets,
  onAssetsChange,
}: AssetUploaderProps) {
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [assetName, setAssetName] = useState('');
  const [assetType, setAssetType] = useState<BrandAsset['asset_type'] | ''>('');
  const [assetUrl, setAssetUrl] = useState('');

  const handleUpload = async () => {
    if (!assetName.trim() || !assetType || !assetUrl.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please fill in all asset fields.',
        variant: 'destructive',
      });
      return;
    }

    setUploading(true);
    try {
      const newAsset: NewBrandAsset = {
        brand_kit_id: brandKitId,
        asset_type: assetType,
        asset_name: assetName.trim(),
        storage_path: assetUrl.trim(),
        metadata: {},
      };

      await uploadBrandAsset(newAsset);

      setAssetName('');
      setAssetType('');
      setAssetUrl('');
      onAssetsChange();

      toast({
        title: 'Asset Uploaded',
        description: 'Brand asset has been added successfully.',
      });
    } catch (error) {
      toast({
        title: 'Upload Error',
        description: (error as Error).message,
        variant: 'destructive',
      });
      logger.error('Error uploading brand asset', { error });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (assetId: string) => {
    try {
      await deleteBrandAsset(assetId);
      onAssetsChange();
      toast({
        title: 'Asset Deleted',
        description: 'Brand asset has been removed.',
      });
    } catch (error) {
      toast({
        title: 'Delete Error',
        description: (error as Error).message,
        variant: 'destructive',
      });
      logger.error('Error deleting brand asset', { error });
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'Unknown size';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(2)} MB`;
  };

  return (
    <div className="space-y-4">
      {/* Upload Form */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="asset-name">Asset Name</Label>
                <Input
                  id="asset-name"
                  placeholder="e.g., Main Logo"
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="asset-type">Asset Type</Label>
                <Select value={assetType} onValueChange={(v) => setAssetType(v as any)}>
                  <SelectTrigger id="asset-type">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {ASSET_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="asset-url">Asset URL</Label>
                <Input
                  id="asset-url"
                  placeholder="https://..."
                  value={assetUrl}
                  onChange={(e) => setAssetUrl(e.target.value)}
                />
              </div>
            </div>
            <Button onClick={handleUpload} disabled={uploading} className="w-full">
              <Upload className="h-4 w-4 mr-2" />
              {uploading ? 'Uploading...' : 'Add Asset'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Assets List */}
      {assets.length === 0 ? (
        <EmptyState
          title="No Assets Yet"
          description="Upload brand assets to use them in your projects."
          icon={FileIcon}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assets.map((asset) => (
            <Card key={asset.id}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-semibold">{asset.asset_name}</h4>
                    <p className="text-sm text-muted-foreground capitalize">
                      {asset.asset_type.replace('_', ' ')}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatFileSize(asset.file_size_bytes)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(asset.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
