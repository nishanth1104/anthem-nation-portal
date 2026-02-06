import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Download, History, FileText } from 'lucide-react';
import { getRevisionHistory } from '@/lib/deliverableReviews';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorDisplay from '@/components/shared/ErrorDisplay';
import EmptyState from '@/components/shared/EmptyState';
import type { DeliverableRevision } from '@/types/features';

interface RevisionHistoryProps {
  deliverableId: string;
}

/**
 * RevisionHistory component displays all versions of a deliverable
 * Shows version number, date, notes, and download links
 */
export default function RevisionHistory({ deliverableId }: RevisionHistoryProps) {
  const [revisions, setRevisions] = useState<DeliverableRevision[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    fetchRevisions();
  }, [deliverableId]);

  const fetchRevisions = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getRevisionHistory(deliverableId);
      setRevisions(data);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (revision: DeliverableRevision) => {
    // In a real implementation, this would get a signed URL from Supabase Storage
    window.open(revision.storage_path, '_blank');
  };

  if (loading) {
    return <LoadingSpinner text="Loading revision history..." />;
  }

  if (error) {
    return <ErrorDisplay error={error} onRetry={fetchRevisions} />;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <History className="h-5 w-5" />
          <div>
            <CardTitle>Revision History</CardTitle>
            <CardDescription>All versions of this deliverable</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {revisions.length > 0 ? (
          <div className="space-y-3">
            {revisions.map((revision, index) => (
              <div
                key={revision.id}
                className="border rounded-lg p-4 space-y-3 hover:bg-accent transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium">Version {revision.version_number}</h4>
                        {index === 0 && (
                          <Badge variant="secondary">Latest</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {new Date(revision.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownload(revision)}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>

                {revision.notes && (
                  <p className="text-sm text-muted-foreground pl-8">
                    {revision.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No Revisions Yet"
            description="No previous versions are available for this deliverable."
            icon={History}
          />
        )}
      </CardContent>
    </Card>
  );
}
