import React, { useState, useEffect } from 'react';
import { TrendingUp } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import DateRangePicker from '@/components/analytics/DateRangePicker';
import MetricsOverview from '@/components/performance/MetricsOverview';
import PerformanceChart from '@/components/performance/PerformanceChart';
import TopPerformers from '@/components/performance/TopPerformers';
import PlatformBreakdown from '@/components/performance/PlatformBreakdown';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorDisplay from '@/components/shared/ErrorDisplay';
import { getAccountPerformance, getTopPerformers } from '@/lib/performanceTracking';
import type { DateRange, PerformanceMetrics, TopPerformer } from '@/types/features';
import { logger } from '@/lib/logger';

/**
 * Performance page
 * Displays social media performance metrics and analytics
 */
export default function PerformancePage() {
  const { profile } = useAuth();
  const [dateRange, setDateRange] = useState<DateRange>({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
    end: new Date(),
  });
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const [topPerformers, setTopPerformers] = useState<TopPerformer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (profile?.account_id) {
      loadPerformanceData();
    }
  }, [profile, dateRange]);

  const loadPerformanceData = async () => {
    if (!profile?.account_id) return;

    try {
      setLoading(true);
      setError(null);
      const [performanceMetrics, topContent] = await Promise.all([
        getAccountPerformance(profile.account_id, dateRange),
        getTopPerformers(profile.account_id, 10, dateRange),
      ]);
      setMetrics(performanceMetrics);
      setTopPerformers(topContent);
    } catch (err) {
      setError(err as Error);
      logger.error('Error loading performance data', { error: err });
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <TrendingUp className="h-8 w-8" />
              Performance Tracking
            </h1>
            <p className="text-muted-foreground mt-1">
              Monitor your social media performance across all platforms
            </p>
          </div>
          <DateRangePicker value={dateRange} onChange={setDateRange} />
        </div>

        {loading ? (
          <LoadingSpinner text="Loading performance data..." />
        ) : error ? (
          <ErrorDisplay error={error} onRetry={loadPerformanceData} />
        ) : (
          <div className="space-y-6">
            {/* Metrics Overview */}
            {metrics && <MetricsOverview metrics={metrics} />}

            {/* Performance Chart */}
            <PerformanceChart accountId={profile?.account_id || ''} dateRange={dateRange} />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Performers */}
              <TopPerformers performers={topPerformers} />

              {/* Platform Breakdown */}
              {metrics && <PlatformBreakdown metrics={metrics} />}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
