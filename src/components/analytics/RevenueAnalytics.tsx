import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { DollarSign } from 'lucide-react';
import { getRevenueMetrics } from '@/lib/analytics';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorDisplay from '@/components/shared/ErrorDisplay';
import type { DateRange, RevenueMetrics } from '@/types/features';

interface RevenueAnalyticsProps {
  dateRange?: DateRange;
}

/**
 * RevenueAnalytics component displays revenue metrics and trends
 * Shows MRR, ARR, ARPU, and churn rate with line chart for trends
 */
export default function RevenueAnalytics({ dateRange }: RevenueAnalyticsProps) {
  const [metrics, setMetrics] = useState<RevenueMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    fetchMetrics();
  }, [dateRange]);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getRevenueMetrics(dateRange);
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
          <LoadingSpinner text="Loading revenue metrics..." />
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

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const kpis = [
    {
      label: 'Monthly Recurring Revenue',
      value: formatCurrency(metrics.mrr),
      icon: DollarSign,
      color: 'text-green-500'
    },
    {
      label: 'Annual Recurring Revenue',
      value: formatCurrency(metrics.arr),
      icon: DollarSign,
      color: 'text-blue-500'
    },
    {
      label: 'Average Revenue Per User',
      value: formatCurrency(metrics.arpu),
      icon: DollarSign,
      color: 'text-purple-500'
    },
    {
      label: 'Churn Rate',
      value: `${(metrics.churn_rate * 100).toFixed(2)}%`,
      icon: DollarSign,
      color: metrics.churn_rate > 0.05 ? 'text-red-500' : 'text-green-500'
    }
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Revenue Analytics</CardTitle>
        <CardDescription>MRR, ARR, ARPU, and churn metrics</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* KPI Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((kpi) => (
            <Card key={kpi.label}>
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
                    <p className="text-xs font-medium text-muted-foreground">
                      {kpi.label}
                    </p>
                  </div>
                  <p className="text-2xl font-bold">{kpi.value}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* MRR Trend Chart */}
        {metrics.mrr_trend && metrics.mrr_trend.length > 0 && (
          <div>
            <h4 className="text-sm font-medium mb-4">MRR Trend</h4>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={metrics.mrr_trend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="mrr"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ fill: '#10b981' }}
                  name="MRR"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
