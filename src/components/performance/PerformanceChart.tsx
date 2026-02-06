import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import type { DateRange } from '@/types/features';
import { logger } from '@/lib/logger';

interface PerformanceChartProps {
  accountId: string;
  dateRange: DateRange;
}

interface ChartData {
  date: string;
  views: number;
  engagement: number;
  posts: number;
}

/**
 * Performance Chart component
 * Line chart displaying performance metrics over time using recharts
 */
export default function PerformanceChart({ accountId, dateRange }: PerformanceChartProps) {
  const [data, setData] = useState<ChartData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadChartData();
  }, [accountId, dateRange]);

  const loadChartData = async () => {
    setLoading(true);
    try {
      // Generate mock data for demonstration
      // In production, this would fetch real data from the API
      const days = Math.ceil(
        (dateRange.end.getTime() - dateRange.start.getTime()) / (1000 * 60 * 60 * 24)
      );

      const chartData: ChartData[] = [];
      for (let i = 0; i <= days; i++) {
        const date = new Date(dateRange.start);
        date.setDate(date.getDate() + i);

        chartData.push({
          date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          views: Math.floor(Math.random() * 5000) + 1000,
          engagement: Math.floor(Math.random() * 500) + 100,
          posts: Math.floor(Math.random() * 5) + 1,
        });
      }

      setData(chartData);
    } catch (error) {
      logger.error('Error loading chart data', { error });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Performance Trends</CardTitle>
        <CardDescription>Views, engagement, and posts over time</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="h-[400px] flex items-center justify-center">
            <LoadingSpinner text="Loading chart..." />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis yAxisId="left" />
              <YAxis yAxisId="right" orientation="right" />
              <Tooltip />
              <Legend />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="views"
                stroke="#8884d8"
                strokeWidth={2}
                name="Views"
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="engagement"
                stroke="#82ca9d"
                strokeWidth={2}
                name="Engagement"
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="posts"
                stroke="#ffc658"
                strokeWidth={2}
                name="Posts"
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
