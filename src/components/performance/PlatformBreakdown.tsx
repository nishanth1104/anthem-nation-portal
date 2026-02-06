import React from 'react';
import { BarChart3 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import type { PerformanceMetrics } from '@/types/features';

interface PlatformBreakdownProps {
  metrics: PerformanceMetrics;
}

const PLATFORM_COLORS = ['#000000', '#E1306C', '#FF0000', '#1DA1F2', '#4267B2', '#0077B5'];

/**
 * Platform Breakdown component
 * Pie chart showing performance distribution across platforms
 */
export default function PlatformBreakdown({ metrics }: PlatformBreakdownProps) {
  // Generate mock platform data
  // In production, this would come from the API
  const platformData = [
    { name: 'TikTok', value: 35, color: PLATFORM_COLORS[0] },
    { name: 'Instagram', value: 28, color: PLATFORM_COLORS[1] },
    { name: 'YouTube', value: 20, color: PLATFORM_COLORS[2] },
    { name: 'X', value: 10, color: PLATFORM_COLORS[3] },
    { name: 'Facebook', value: 5, color: PLATFORM_COLORS[4] },
    { name: 'LinkedIn', value: 2, color: PLATFORM_COLORS[5] },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Platform Distribution
        </CardTitle>
        <CardDescription>Performance breakdown by platform</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Top Platform Highlight */}
          <div className="p-4 bg-primary/10 rounded-lg">
            <p className="text-sm text-muted-foreground">Top Platform</p>
            <p className="text-2xl font-bold capitalize">{metrics.top_platform}</p>
          </div>

          {/* Pie Chart */}
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={platformData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {platformData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => `${value}%`} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>

          {/* Platform List */}
          <div className="space-y-2">
            {platformData.map((platform) => (
              <div key={platform.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: platform.color }}
                  />
                  <span className="text-sm font-medium">{platform.name}</span>
                </div>
                <span className="text-sm text-muted-foreground">{platform.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
