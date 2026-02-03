import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { RealtimeChannel } from '@supabase/supabase-js';

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string | null;
  metadata: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}

interface UseNotificationsOptions {
  userId?: string;
  showToastOnNew?: boolean;
}

export function useNotifications(options: UseNotificationsOptions = {}) {
  const { userId, showToastOnNew = true } = options;
  const { toast } = useToast();
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Map database row to Notification type
  const mapNotification = (row: Record<string, unknown>): Notification => ({
    id: row.id as string,
    userId: row.user_id as string,
    type: row.type as string,
    title: row.title as string,
    message: row.message as string | null,
    metadata: (row.metadata as Record<string, unknown>) || {},
    readAt: row.read_at as string | null,
    createdAt: row.created_at as string,
  });

  // Fetch initial notifications
  const fetchNotifications = useCallback(async () => {
    if (!userId) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      const mapped = (data || []).map(mapNotification);
      setNotifications(mapped);
      setUnreadCount(mapped.filter(n => !n.readAt).length);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Mark notifications as read
  const markAsRead = useCallback(async (notificationIds?: string[]) => {
    if (!userId) return;

    try {
      if (notificationIds && notificationIds.length > 0) {
        // Mark specific notifications as read
        await supabase
          .from('notifications')
          .update({ read_at: new Date().toISOString() })
          .eq('user_id', userId)
          .in('id', notificationIds)
          .is('read_at', null);
      } else {
        // Mark all as read
        await supabase
          .from('notifications')
          .update({ read_at: new Date().toISOString() })
          .eq('user_id', userId)
          .is('read_at', null);
      }

      // Update local state
      setNotifications(prev => 
        prev.map(n => 
          (!notificationIds || notificationIds.includes(n.id)) && !n.readAt
            ? { ...n, readAt: new Date().toISOString() }
            : n
        )
      );
      setUnreadCount(prev => 
        notificationIds 
          ? Math.max(0, prev - notificationIds.length)
          : 0
      );
    } catch (error) {
      console.error('Failed to mark notifications as read:', error);
    }
  }, [userId]);

  // Mark single notification as read
  const markOneAsRead = useCallback((notificationId: string) => {
    return markAsRead([notificationId]);
  }, [markAsRead]);

  // Clear all notifications (mark as read)
  const clearAll = useCallback(() => {
    return markAsRead();
  }, [markAsRead]);

  // Subscribe to real-time notifications
  useEffect(() => {
    if (!userId) return;

    fetchNotifications();

    // Set up real-time subscription
    const channel: RealtimeChannel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          console.log('New notification received:', payload);
          const newNotification = mapNotification(payload.new as Record<string, unknown>);
          
          // Add to state
          setNotifications(prev => [newNotification, ...prev]);
          setUnreadCount(prev => prev + 1);

          // Show toast notification
          if (showToastOnNew) {
            toast({
              title: newNotification.title,
              description: newNotification.message || undefined,
            });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const updated = mapNotification(payload.new as Record<string, unknown>);
          setNotifications(prev =>
            prev.map(n => n.id === updated.id ? updated : n)
          );
          // Recalculate unread count
          setNotifications(prev => {
            setUnreadCount(prev.filter(n => !n.readAt).length);
            return prev;
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, showToastOnNew, toast, fetchNotifications]);

  return {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markOneAsRead,
    clearAll,
    refresh: fetchNotifications,
  };
}

// Standalone function to get notification icon based on type
export function getNotificationIcon(type: string): string {
  const icons: Record<string, string> = {
    payment_success: '💳',
    subscription_activated: '✅',
    project_created: '🎬',
    project_completed: '🎉',
    revision_requested: '📝',
    clip_ready: '🎞️',
    welcome: '👋',
  };
  return icons[type] || '🔔';
}

// Format notification time as relative string
export function formatNotificationTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
