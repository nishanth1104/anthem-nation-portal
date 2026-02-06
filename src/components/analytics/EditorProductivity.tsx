import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { getEditorStats } from '@/lib/analytics';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorDisplay from '@/components/shared/ErrorDisplay';
import EmptyState from '@/components/shared/EmptyState';
import { Users } from 'lucide-react';
import type { DateRange, EditorStats } from '@/types/features';

interface EditorProductivityProps {
  dateRange?: DateRange;
}

/**
 * EditorProductivity component displays productivity metrics for each editor
 * Shows clips edited, average turnaround time, and more in a bar chart
 */
export default function EditorProductivity({ dateRange }: EditorProductivityProps) {
  const [stats, setStats] = useState<EditorStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    fetchStats();
  }, [dateRange]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getEditorStats(dateRange);
      setStats(data);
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
          <LoadingSpinner text="Loading editor stats..." />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <ErrorDisplay error={error} onRetry={fetchStats} />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Editor Productivity</CardTitle>
        <CardDescription>Clips edited and turnaround times by editor</CardDescription>
      </CardHeader>
      <CardContent>
        {stats.length > 0 ? (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={stats}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="editor_name"
                angle={-45}
                textAnchor="end"
                height={100}
              />
              <YAxis yAxisId="left" orientation="left" stroke="#8884d8" />
              <YAxis yAxisId="right" orientation="right" stroke="#82ca9d" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px'
                }}
              />
              <Legend />
              <Bar
                yAxisId="left"
                dataKey="clips_edited"
                fill="#8884d8"
                name="Clips Edited"
                radius={[8, 8, 0, 0]}
              />
              <Bar
                yAxisId="right"
                dataKey="avg_turnaround_hours"
                fill="#82ca9d"
                name="Avg Turnaround (hrs)"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <EmptyState
            title="No Editor Data"
            description="No editor productivity data available for the selected date range."
            icon={Users}
          />
        )}
      </CardContent>
    </Card>
  );
}
