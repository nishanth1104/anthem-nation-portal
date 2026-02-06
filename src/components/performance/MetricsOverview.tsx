import React from 'react';
import { TrendingUp, Eye, Heart, Share2, BarChart3 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { PerformanceMetrics } from '@/types/features';

interface MetricsOverviewProps {
  metrics: PerformanceMetrics;
}

/**
 * Metrics Overview component
 * Displays KPI cards for performance metrics
 */
export default function MetricsOverview({ metrics }: MetricsOverviewProps) {
  const metricCards = [
    {
      title: 'Total Views',
      value: metrics.total_views.toLocaleString(),
      icon: Eye,
      change: metrics.growth_rate,
    },
    {
      title: 'Total Engagement',
      value: metrics.total_engagement.toLocaleString(),
      icon: Heart,
      change: metrics.growth_rate * 1.2, // Slightly higher for demo
    },
    {
      title: 'Avg. Engagement Rate',
      value: `${metrics.average_engagement_rate.toFixed(2)}%`,
      icon: TrendingUp,
      change: metrics.growth_rate * 0.8,
    },
    {
      title: 'Total Posts',
      value: metrics.total_posts.toString(),
      icon: BarChart3,
      change: metrics.growth_rate * 0.5,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {metricCards.map((metric) => {
        const Icon = metric.icon;
        const isPositive = metric.change >= 0;

        return (
          <Card key={metric.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{metric.title}</CardTitle>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metric.value}</div>
              <p
                className={`text-xs mt-1 flex items-center gap-1 ${
                  isPositive ? 'text-green-600' : 'text-red-600'
                }`}
              >
                <TrendingUp
                  className={`h-3 w-3 ${!isPositive && 'rotate-180'}`}
                />
                {isPositive ? '+' : ''}
                {metric.change.toFixed(1)}% from last period
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
