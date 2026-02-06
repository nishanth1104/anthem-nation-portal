import { supabase } from './supabaseClient';
import type {
  DateRange,
  EditorStats,
  VelocityMetrics,
  RevenueMetrics,
  SLAMetrics,
} from '../types/features';
import { handleDatabaseError } from './errorHandling';
import { logger } from './logger';

/**
 * Get editor productivity statistics
 */
export async function getEditorStats(dateRange?: DateRange): Promise<EditorStats[]> {
  try {
    logger.info('Fetching editor statistics', { dateRange });

    const query = supabase
      .from('profiles')
      .select(`
        user_id,
        full_name,
        projects!editor_id (
          id,
          created_at,
          updated_at,
          status,
          media_deliverables (count)
        )
      `)
      .eq('role', 'editor');

    if (dateRange) {
      query.gte('projects.created_at', dateRange.start.toISOString());
      query.lte('projects.created_at', dateRange.end.toISOString());
    }

    const { data, error } = await query;

    if (error) throw handleDatabaseError(error);

    // Transform data into editor stats
    const stats: EditorStats[] = (data || []).map((editor: any) => {
      const projects = editor.projects || [];
      const completedProjects = projects.filter((p: any) => p.status === 'completed');
      const totalClips = projects.reduce(
        (sum: number, p: any) => sum + (p.media_deliverables?.count || 0),
        0
      );

      // Calculate average editing time (simplified - would need actual time tracking)
      const avgEditingTime = completedProjects.length > 0
        ? completedProjects.reduce((sum: number, p: any) => {
            const start = new Date(p.created_at);
            const end = new Date(p.updated_at);
            return sum + (end.getTime() - start.getTime()) / (1000 * 60 * 60);
          }, 0) / completedProjects.length
        : 0;

      return {
        editor_id: editor.user_id,
        editor_name: editor.full_name || 'Unknown',
        clips_edited: totalClips,
        average_editing_time_hours: Math.round(avgEditingTime * 100) / 100,
        projects_completed: completedProjects.length,
        quality_score: 4.5, // Placeholder - would calculate from reviews
      };
    });

    return stats;
  } catch (error) {
    logger.error('Error fetching editor stats', { error, dateRange });
    throw error;
  }
}

/**
 * Get project velocity metrics
 */
export async function getProjectVelocity(dateRange?: DateRange): Promise<VelocityMetrics> {
  try {
    logger.info('Fetching project velocity metrics', { dateRange });

    let query = supabase.from('projects').select('id, status, created_at, updated_at');

    if (dateRange) {
      query = query.gte('created_at', dateRange.start.toISOString());
      query = query.lte('created_at', dateRange.end.toISOString());
    }

    const { data, error } = await query;

    if (error) throw handleDatabaseError(error);

    const projects = data || [];
    const completed = projects.filter((p) => p.status === 'completed');
    const inPipeline = projects.filter((p) => p.status !== 'completed' && p.status !== 'cancelled');

    // Calculate average days to complete
    const completionTimes = completed.map((p) => {
      const start = new Date(p.created_at);
      const end = new Date(p.updated_at);
      return (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
    });

    const avgDaysToComplete =
      completionTimes.length > 0
        ? completionTimes.reduce((sum, days) => sum + days, 0) / completionTimes.length
        : 0;

    // Identify bottlenecks (simplified - would analyze actual workflow stages)
    const bottlenecks = [
      { stage: 'editing', count: inPipeline.filter((p) => p.status === 'editing').length },
      { stage: 'review', count: inPipeline.filter((p) => p.status === 'in_review').length },
    ].filter((b) => b.count > 0);

    return {
      total_projects: projects.length,
      in_pipeline: inPipeline.length,
      completed_this_period: completed.length,
      average_days_to_complete: Math.round(avgDaysToComplete * 100) / 100,
      bottlenecks,
    };
  } catch (error) {
    logger.error('Error fetching project velocity', { error, dateRange });
    throw error;
  }
}

/**
 * Get revenue metrics
 */
export async function getRevenueMetrics(dateRange?: DateRange): Promise<RevenueMetrics> {
  try {
    logger.info('Fetching revenue metrics', { dateRange });

    // Get subscription data
    let query = supabase
      .from('subscriptions')
      .select('price_per_clip, clips_per_month, billing_cycle, created_at, status');

    if (dateRange) {
      query = query.gte('created_at', dateRange.start.toISOString());
      query = query.lte('created_at', dateRange.end.toISOString());
    }

    const { data, error } = await query;

    if (error) throw handleDatabaseError(error);

    const subscriptions = data || [];
    const activeSubscriptions = subscriptions.filter((s) => s.status === 'active');
    const churnedSubscriptions = subscriptions.filter((s) => s.status === 'cancelled');

    // Calculate MRR (Monthly Recurring Revenue)
    const mrr = activeSubscriptions.reduce((sum, sub) => {
      const monthlyRevenue = sub.price_per_clip * sub.clips_per_month;
      return sum + monthlyRevenue;
    }, 0);

    // Calculate ARR (Annual Recurring Revenue)
    const arr = mrr * 12;

    // Calculate churn rate
    const totalSubscriptions = subscriptions.length;
    const churnRate =
      totalSubscriptions > 0 ? (churnedSubscriptions.length / totalSubscriptions) * 100 : 0;

    // Calculate ARPU (Average Revenue Per User)
    const arpu = activeSubscriptions.length > 0 ? mrr / activeSubscriptions.length : 0;

    return {
      mrr: Math.round(mrr * 100) / 100,
      arr: Math.round(arr * 100) / 100,
      churn_rate: Math.round(churnRate * 100) / 100,
      arpu: Math.round(arpu * 100) / 100,
      new_customers: subscriptions.filter((s) => {
        if (!dateRange) return false;
        const createdAt = new Date(s.created_at);
        return createdAt >= dateRange.start && createdAt <= dateRange.end;
      }).length,
      churned_customers: churnedSubscriptions.length,
    };
  } catch (error) {
    logger.error('Error fetching revenue metrics', { error, dateRange });
    throw error;
  }
}

/**
 * Get SLA compliance metrics
 */
export async function getSLACompliance(dateRange?: DateRange): Promise<SLAMetrics> {
  try {
    logger.info('Fetching SLA compliance metrics', { dateRange });

    let query = supabase
      .from('projects')
      .select('id, created_at, updated_at, status, turnaround_hours');

    if (dateRange) {
      query = query.gte('created_at', dateRange.start.toISOString());
      query = query.lte('created_at', dateRange.end.toISOString());
    }

    const { data, error } = await query;

    if (error) throw handleDatabaseError(error);

    const projects = data || [];
    const completedProjects = projects.filter((p) => p.status === 'completed');

    // Calculate turnaround times
    const turnaroundTimes = completedProjects.map((p) => {
      const start = new Date(p.created_at);
      const end = new Date(p.updated_at);
      return (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    });

    const avgTurnaround =
      turnaroundTimes.length > 0
        ? turnaroundTimes.reduce((sum, hours) => sum + hours, 0) / turnaroundTimes.length
        : 0;

    // SLA target (default 48 hours)
    const targetHours = 48;

    // Count on-time vs late deliveries
    const onTimeDeliveries = turnaroundTimes.filter((hours) => hours <= targetHours).length;
    const lateDeliveries = turnaroundTimes.filter((hours) => hours > targetHours).length;

    const compliancePercentage =
      completedProjects.length > 0 ? (onTimeDeliveries / completedProjects.length) * 100 : 100;

    return {
      on_time_deliveries: onTimeDeliveries,
      late_deliveries: lateDeliveries,
      average_turnaround_hours: Math.round(avgTurnaround * 100) / 100,
      target_turnaround_hours: targetHours,
      compliance_percentage: Math.round(compliancePercentage * 100) / 100,
    };
  } catch (error) {
    logger.error('Error fetching SLA compliance', { error, dateRange });
    throw error;
  }
}
