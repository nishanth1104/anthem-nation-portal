import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, Clock } from 'lucide-react';
import { getSLACompliance } from '@/lib/analytics';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorDisplay from '@/components/shared/ErrorDisplay';
import type { DateRange, SLAMetrics } from '@/types/features';

interface SLATrackingProps {
  dateRange?: DateRange;
}

/**
 * SLATracking component displays SLA compliance metrics
 * Shows on-time delivery percentage, average turnaround time, and compliance breakdown
 */
export default function SLATracking({ dateRange }: SLATrackingProps) {
  const [metrics, setMetrics] = useState<SLAMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    fetchMetrics();
  }, [dateRange]);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getSLACompliance(dateRange);
      setMetrics(data);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <LoadingSpinner text="Loading SLA metrics..." />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <ErrorDisplay error={error} onRetry={fetchMetrics} />
        </CardContent>
      </Card>
    );
  }

  if (!metrics) return null;

  const compliancePercentage = (metrics.compliance_percentage * 100).toFixed(1);
  const isCompliant = metrics.compliance_percentage >= 0.9; // 90% threshold

  return (
    <Card>
      <CardHeader>
        <CardTitle>SLA Compliance</CardTitle>
        <CardDescription>On-time delivery tracking and turnaround metrics</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Overall Compliance */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">Overall Compliance</h4>
            <Badge variant={isCompliant ? 'default' : 'destructive'}>
              {compliancePercentage}%
            </Badge>
          </div>
          <Progress value={metrics.compliance_percentage * 100} className="h-3" />
          <p className="text-xs text-muted-foreground">
            {isCompliant
              ? 'Meeting SLA targets consistently'
              : 'Below target - improvement needed'}
          </p>
        </div>

        {/* Delivery Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    <p className="text-sm font-medium text-muted-foreground">
                      On Time
                    </p>
                  </div>
                  <p className="text-2xl font-bold">{metrics.on_time_count}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <XCircle className="h-4 w-4 text-red-500" />
                    <p className="text-sm font-medium text-muted-foreground">
                      Late
                    </p>
                  </div>
                  <p className="text-2xl font-bold">{metrics.late_count}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Turnaround Time */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Average Turnaround Time
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border rounded-lg p-4">
              <p className="text-sm text-muted-foreground mb-1">Actual</p>
              <p className="text-xl font-bold">
                {metrics.avg_turnaround_hours.toFixed(1)} hrs
              </p>
            </div>
            <div className="border rounded-lg p-4">
              <p className="text-sm text-muted-foreground mb-1">Target</p>
              <p className="text-xl font-bold">
                {metrics.target_turnaround_hours.toFixed(1)} hrs
              </p>
            </div>
          </div>
          {metrics.avg_turnaround_hours > metrics.target_turnaround_hours && (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              ⚠ Average turnaround time exceeds target
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
