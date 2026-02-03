export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      accounts: {
        Row: {
          id: string
          company_name: string
          email: string
          plan: string
          helcim_customer_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          company_name: string
          email: string
          plan: string
          helcim_customer_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          company_name?: string
          email?: string
          plan?: string
          helcim_customer_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      profiles: {
        Row: {
          id: string
          user_id: string
          account_id: string
          full_name: string | null
          display_name: string | null
          company_name: string | null
          timezone: string
          role: string
          avatar_url: string | null
          email_notifications: boolean
          marketing_emails: boolean
          weekly_digest: boolean
          clips_per_week: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          account_id: string
          full_name?: string | null
          display_name?: string | null
          company_name?: string | null
          timezone?: string
          role?: string
          avatar_url?: string | null
          email_notifications?: boolean
          marketing_emails?: boolean
          weekly_digest?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          account_id?: string
          full_name?: string | null
          display_name?: string | null
          company_name?: string | null
          timezone?: string
          role?: string
          avatar_url?: string | null
          email_notifications?: boolean
          marketing_emails?: boolean
          weekly_digest?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      projects: {
        Row: {
          id: string
          account_id: string
          name: string
          content_type: string
          frequency: string
          primary_format: string
          topic: string
          primary_goal: string
          audience: string | null
          hook_style: string | null
          ingestion_method: string
          drive_link: string | null
          deliverables_dest: string | null
          has_archive: boolean
          archive_hours: number | null
          est_minutes_per_week: number
          avg_session_length: number | null
          rush_short_enabled: boolean
          rush_long_enabled: boolean
          dist_mode: string
          dist_platforms: string[]
          distribution_status: string | null
          oauth_connected: boolean
          pending_access: boolean
          calendar_enabled: boolean
          status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          account_id: string
          name: string
          content_type: string
          frequency: string
          primary_format: string
          topic: string
          primary_goal: string
          audience?: string | null
          hook_style?: string | null
          ingestion_method: string
          drive_link?: string | null
          deliverables_dest?: string | null
          has_archive?: boolean
          archive_hours?: number | null
          est_minutes_per_week: number
          avg_session_length?: number | null
          rush_short_enabled?: boolean
          rush_long_enabled?: boolean
          dist_mode: string
          dist_platforms?: string[]
          distribution_status?: string | null
          oauth_connected?: boolean
          pending_access?: boolean
          calendar_enabled?: boolean
          status?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          account_id?: string
          name?: string
          content_type?: string
          frequency?: string
          primary_format?: string
          topic?: string
          primary_goal?: string
          audience?: string | null
          hook_style?: string | null
          ingestion_method?: string
          drive_link?: string | null
          deliverables_dest?: string | null
          has_archive?: boolean
          archive_hours?: number | null
          est_minutes_per_week?: number
          avg_session_length?: number | null
          rush_short_enabled?: boolean
          rush_long_enabled?: boolean
          dist_mode?: string
          dist_platforms?: string[]
          distribution_status?: string | null
          oauth_connected?: boolean
          pending_access?: boolean
          calendar_enabled?: boolean
          status?: string
          created_at?: string
          updated_at?: string
        }
      }
      media_sources: {
        Row: {
          id: string
          account_id: string
          project_id: string
          filename: string
          storage_path: string
          file_type: string | null
          duration_seconds: number | null
          size_bytes: number | null
          status: string
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          account_id: string
          project_id: string
          filename: string
          storage_path: string
          file_type?: string | null
          duration_seconds?: number | null
          size_bytes?: number | null
          status?: string
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          account_id?: string
          project_id?: string
          filename?: string
          storage_path?: string
          file_type?: string | null
          duration_seconds?: number | null
          size_bytes?: number | null
          status?: string
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      media_deliverables: {
        Row: {
          id: string
          account_id: string
          project_id: string
          source_id: string | null
          title: string
          type: string
          storage_path: string
          thumbnail_path: string | null
          caption: string | null
          duration_seconds: number | null
          status: string
          published_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          account_id: string
          project_id: string
          source_id?: string | null
          title: string
          type: string
          storage_path: string
          thumbnail_path?: string | null
          caption?: string | null
          duration_seconds?: number | null
          status?: string
          published_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          account_id?: string
          project_id?: string
          source_id?: string | null
          title?: string
          type?: string
          storage_path?: string
          thumbnail_path?: string | null
          caption?: string | null
          duration_seconds?: number | null
          status?: string
          published_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      subscriptions: {
        Row: {
          id: string
          account_id: string
          plan: string
          status: string
          current_period_start: string
          current_period_end: string
          price_monthly: number
          provider: string
          helcim_subscription_id: string | null
          payment_link_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          account_id: string
          plan: string
          status: string
          current_period_start: string
          current_period_end: string
          price_monthly: number
          provider?: string
          helcim_subscription_id?: string | null
          payment_link_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          account_id?: string
          plan?: string
          status?: string
          current_period_start?: string
          current_period_end?: string
          price_monthly?: number
          provider?: string
          helcim_subscription_id?: string | null
          payment_link_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      invoices: {
        Row: {
          id: string
          account_id: string
          invoice_number: string
          period_start: string
          period_end: string
          due_date: string
          subtotal: number
          taxes: number
          total: number
          status: string
          paid_at: string | null
          helcim_transaction_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          account_id: string
          invoice_number: string
          period_start: string
          period_end: string
          due_date: string
          subtotal: number
          taxes?: number
          total: number
          status?: string
          paid_at?: string | null
          helcim_transaction_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          account_id?: string
          invoice_number?: string
          period_start?: string
          period_end?: string
          due_date?: string
          subtotal?: number
          taxes?: number
          total?: number
          status?: string
          paid_at?: string | null
          helcim_transaction_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      invoice_line_items: {
        Row: {
          id: string
          invoice_id: string
          label: string
          notes: string | null
          qty: number
          unit_price: number
          amount: number
          created_at: string
        }
        Insert: {
          id?: string
          invoice_id: string
          label: string
          notes?: string | null
          qty: number
          unit_price: number
          amount: number
          created_at?: string
        }
        Update: {
          id?: string
          invoice_id?: string
          label?: string
          notes?: string | null
          qty?: number
          unit_price?: number
          amount?: number
          created_at?: string
        }
      }
      usage_ledger: {
        Row: {
          id: string
          account_id: string
          event_type: string
          qty: number
          unit_price: number
          total: number
          meta: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          account_id: string
          event_type: string
          qty?: number
          unit_price: number
          total: number
          meta?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          account_id?: string
          event_type?: string
          qty?: number
          unit_price?: number
          total?: number
          meta?: Json | null
          created_at?: string
        }
      }
      payments: {
        Row: {
          id: string
          account_id: string
          amount_cents: number
          currency: string
          provider: string
          provider_transaction_id: string | null
          invoice_id: string | null
          status: string
          meta: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          account_id: string
          amount_cents: number
          currency?: string
          provider?: string
          provider_transaction_id?: string | null
          invoice_id?: string | null
          status?: string
          meta?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          account_id?: string
          amount_cents?: number
          currency?: string
          provider?: string
          provider_transaction_id?: string | null
          invoice_id?: string | null
          status?: string
          meta?: Json | null
          created_at?: string
        }
      }
      billing_customers: {
        Row: {
          id: string
          account_id: string
          provider_customer_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          account_id: string
          provider_customer_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          account_id?: string
          provider_customer_id?: string | null
          created_at?: string
        }
      }
      billing_transactions: {
        Row: {
          id: string
          account_id: string
          provider_transaction_id: string | null
          amount_cents: number
          currency: string
          status: string
          raw_response_json: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          account_id: string
          provider_transaction_id?: string | null
          amount_cents: number
          currency?: string
          status?: string
          raw_response_json?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          account_id?: string
          provider_transaction_id?: string | null
          amount_cents?: number
          currency?: string
          status?: string
          raw_response_json?: Json | null
          created_at?: string
        }
      }
      project_milestones: {
        Row: {
          id: string
          project_id: string
          title: string
          description: string | null
          target_date: string | null
          completed_at: string | null
          status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          project_id: string
          title: string
          description?: string | null
          target_date?: string | null
          completed_at?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          project_id?: string
          title?: string
          description?: string | null
          target_date?: string | null
          completed_at?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
      }
      webhooks: {
        Row: {
          id: string
          url: string
          event_type: string
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          url: string
          event_type: string
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          url?: string
          event_type?: string
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_account_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      user_account_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
