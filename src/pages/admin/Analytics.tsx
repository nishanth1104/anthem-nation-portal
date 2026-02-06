import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import DateRangePicker from '@/components/analytics/DateRangePicker';
import EditorProductivity from '@/components/analytics/EditorProductivity';
import ProjectVelocity from '@/components/analytics/ProjectVelocity';
import RevenueAnalytics from '@/components/analytics/RevenueAnalytics';
import SLATracking from '@/components/analytics/SLATracking';
import { BarChart3 } from 'lucide-react';
import type { DateRange } from '@/types/features';

/**
 * Analytics page - Advanced analytics dashboard for admins
 * Displays editor productivity, project velocity, revenue metrics, and SLA compliance
 */
export default function Analytics() {
  const [dateRange, setDateRange] = useState<DateRange>({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
    end: new Date()
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <BarChart3 className="h-8 w-8" />
              Analytics Dashboard
            </h1>
            <p className="text-muted-foreground mt-1">
              Comprehensive performance metrics and insights
            </p>
          </div>
          <DateRangePicker value={dateRange} onChange={setDateRange} />
        </div>

        {/* Analytics Tabs */}
        <Tabs defaultValue="productivity" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
            <TabsTrigger value="productivity">Editor Stats</TabsTrigger>
            <TabsTrigger value="velocity">Velocity</TabsTrigger>
            <TabsTrigger value="revenue">Revenue</TabsTrigger>
            <TabsTrigger value="sla">SLA</TabsTrigger>
          </TabsList>

          <TabsContent value="productivity" className="space-y-4">
            <EditorProductivity dateRange={dateRange} />
          </TabsContent>

          <TabsContent value="velocity" className="space-y-4">
            <ProjectVelocity dateRange={dateRange} />
          </TabsContent>

          <TabsContent value="revenue" className="space-y-4">
            <RevenueAnalytics dateRange={dateRange} />
          </TabsContent>

          <TabsContent value="sla" className="space-y-4">
            <SLATracking dateRange={dateRange} />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
