import React from 'react';
import { Edit, Check, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { deleteBrandKit } from '@/lib/brandKits';
import type { BrandKit } from '@/types/features';
import { logger } from '@/lib/logger';

interface BrandKitListProps {
  brandKits: BrandKit[];
  activeBrandKitId?: string;
  onEdit: (kit: BrandKit) => void;
  onSetActive: (kit: BrandKit) => void;
  onRefresh: () => void;
}

/**
 * Brand Kit List component
 * Displays a list of brand kits with active indicator and actions
 */
export default function BrandKitList({
  brandKits,
  activeBrandKitId,
  onEdit,
  onSetActive,
  onRefresh,
}: BrandKitListProps) {
  const { toast } = useToast();

  const handleDelete = async (kitId: string, kitName: string) => {
    try {
      await deleteBrandKit(kitId);
      onRefresh();
      toast({
        title: 'Brand Kit Deleted',
        description: `${kitName} has been removed.`,
      });
    } catch (error) {
      toast({
        title: 'Delete Error',
        description: (error as Error).message,
        variant: 'destructive',
      });
      logger.error('Error deleting brand kit', { error });
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {brandKits.map((kit) => {
        const isActive = kit.id === activeBrandKitId;

        return (
          <Card key={kit.id} className={isActive ? 'border-primary' : ''}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <CardTitle>{kit.name}</CardTitle>
                    {isActive && (
                      <Badge variant="default" className="flex items-center gap-1">
                        <Check className="h-3 w-3" />
                        Active
                      </Badge>
                    )}
                  </div>
                  <CardDescription>
                    Created {new Date(kit.created_at).toLocaleDateString()}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Logo Preview */}
              {kit.logo_url && (
                <div className="p-4 border rounded-lg bg-muted flex items-center justify-center">
                  <img
                    src={kit.logo_url}
                    alt={`${kit.name} logo`}
                    className="max-h-16 object-contain"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              )}

              {/* Color Swatches */}
              <div className="space-y-2">
                <p className="text-sm font-medium">Brand Colors</p>
                <div className="flex gap-2">
                  {kit.primary_color && (
                    <div
                      className="h-10 w-10 rounded-md border shadow-sm"
                      style={{ backgroundColor: kit.primary_color }}
                      title={`Primary: ${kit.primary_color}`}
                    />
                  )}
                  {kit.secondary_color && (
                    <div
                      className="h-10 w-10 rounded-md border shadow-sm"
                      style={{ backgroundColor: kit.secondary_color }}
                      title={`Secondary: ${kit.secondary_color}`}
                    />
                  )}
                  {kit.accent_color && (
                    <div
                      className="h-10 w-10 rounded-md border shadow-sm"
                      style={{ backgroundColor: kit.accent_color }}
                      title={`Accent: ${kit.accent_color}`}
                    />
                  )}
                </div>
              </div>

              {/* Font Family */}
              {kit.font_family && (
                <div className="space-y-1">
                  <p className="text-sm font-medium">Font Family</p>
                  <p className="text-sm text-muted-foreground">{kit.font_family}</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => onEdit(kit)}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
                {!isActive && (
                  <Button
                    variant="default"
                    size="sm"
                    className="flex-1"
                    onClick={() => onSetActive(kit)}
                  >
                    <Check className="h-4 w-4 mr-2" />
                    Set Active
                  </Button>
                )}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Brand Kit?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete &quot;{kit.name}&quot; and all associated
                        assets. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => handleDelete(kit.id, kit.name)}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
