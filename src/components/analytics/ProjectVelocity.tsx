import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { getProjectVelocity } from '@/lib/analytics';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorDisplay from '@/components/shared/ErrorDisplay';
import type { DateRange, VelocityMetrics } from '@/types/features';

interface ProjectVelocityProps {
  dateRange?: DateRange;
}

/**
 * ProjectVelocity component shows funnel/pipeline visualization
 * Displays project stages and identifies bottlenecks
 */
export default function ProjectVelocity({ dateRange }: ProjectVelocityProps) {
  const [metrics, setMetrics] = useState<VelocityMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    fetchMetrics();
  }, [dateRange]);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getProjectVelocity(dateRange);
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
          <LoadingSpinner text="Loading project velocity..." />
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

  const stages = [
    {
      name: 'Total Projects',
      count: metrics.total_projects,
      icon: TrendingUp,
      color: 'bg-blue-500'
    },
    {
      name: 'In Pipeline',
      count: metrics.in_pipeline,
      icon: Clock,
      color: 'bg-amber-500'
    },
    {
      name: 'Completed',
      count: metrics.completed_count,
      icon: CheckCircle2,
      color: 'bg-green-500'
    }
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Project Velocity</CardTitle>
        <CardDescription>Pipeline flow and completion metrics</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {stages.map((stage) => (
            <Card key={stage.name}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      {stage.name}
                    </p>
                    <p className="text-3xl font-bold">{stage.count}</p>
                  </div>
                  <div className={`p-3 rounded-full ${stage.color} bg-opacity-10`}>
                    <stage.icon className={`h-6 w-6 ${stage.color.replace('bg-', 'text-')}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Bottleneck Indicators */}
        {metrics.bottleneck_stages && metrics.bottleneck_stages.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Bottlenecks Detected
            </h4>
            <div className="space-y-2">
              {metrics.bottleneck_stages.map((stage) => (
                <div
                  key={stage}
                  className="border border-amber-200 bg-amber-50 dark:bg-amber-950 dark:border-amber-800 rounded-lg p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{stage}</span>
                    <Badge variant="destructive">Attention Needed</Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Average Time Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border rounded-lg p-4">
            <p className="text-sm text-muted-foreground">Avg Days in Pipeline</p>
            <p className="text-2xl font-bold">
              {metrics.avg_days_in_pipeline?.toFixed(1) || 0}
            </p>
          </div>
          <div className="border rounded-lg p-4">
            <p className="text-sm text-muted-foreground">Completion Rate</p>
            <p className="text-2xl font-bold">
              {metrics.total_projects > 0
                ? ((metrics.completed_count / metrics.total_projects) * 100).toFixed(1)
                : 0}
              %
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
