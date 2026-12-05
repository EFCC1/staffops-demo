// Generated from the Supabase database (project kljismcvfpjzavyomvcg). Do not edit by hand:
// regenerate after every migration.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          after: Json | null
          before: Json | null
          created_at: string
          id: string
          record_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          record_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          record_id?: string | null
          table_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_runs: {
        Row: {
          automation_key: string
          created_at: string
          duration_ms: number | null
          error_message: string | null
          finished_at: string | null
          id: string
          input: Json | null
          items_failed: number
          items_processed: number
          n8n_execution_id: string | null
          output: Json | null
          retry_of: string | null
          started_at: string
          status: Database["public"]["Enums"]["run_status"]
          trigger: Database["public"]["Enums"]["run_trigger"]
        }
        ComputedFields: never
        Insert: {
          automation_key: string
          created_at?: string
          duration_ms?: never
          error_message?: string | null
          finished_at?: string | null
          id?: string
          input?: Json | null
          items_failed?: number
          items_processed?: number
          n8n_execution_id?: string | null
          output?: Json | null
          retry_of?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["run_status"]
          trigger: Database["public"]["Enums"]["run_trigger"]
        }
        Update: {
          automation_key?: string
          created_at?: string
          duration_ms?: never
          error_message?: string | null
          finished_at?: string | null
          id?: string
          input?: Json | null
          items_failed?: number
          items_processed?: number
          n8n_execution_id?: string | null
          output?: Json | null
          retry_of?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["run_status"]
          trigger?: Database["public"]["Enums"]["run_trigger"]
        }
        Relationships: [
          {
            foreignKeyName: "automation_runs_automation_key_fkey"
            columns: ["automation_key"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "automation_runs_retry_of_fkey"
            columns: ["retry_of"]
            isOneToOne: false
            referencedRelation: "automation_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      automations: {
        Row: {
          description: string
          enabled: boolean
          key: string
          minutes_saved_per_success: number
          n8n_workflow_id: string | null
          name: string
          schedule_label: string | null
          trigger: Database["public"]["Enums"]["run_trigger"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          description: string
          enabled?: boolean
          key: string
          minutes_saved_per_success?: number
          n8n_workflow_id?: string | null
          name: string
          schedule_label?: string | null
          trigger: Database["public"]["Enums"]["run_trigger"]
          updated_at?: string
        }
        Update: {
          description?: string
          enabled?: boolean
          key?: string
          minutes_saved_per_success?: number
          n8n_workflow_id?: string | null
          name?: string
          schedule_label?: string | null
          trigger?: Database["public"]["Enums"]["run_trigger"]
          updated_at?: string
        }
        Relationships: []
      }
      clients: {
        Row: {
          address_line1: string
          address_line2: string | null
          billing_email: string
          billing_frequency: Database["public"]["Enums"]["billing_frequency"]
          business_name: string
          city: string
          contact_email: string
          contact_name: string
          country: string
          created_at: string
          id: string
          notes: string | null
          paused_from: string | null
          payment_terms_days: number
          phone: string | null
          postcode: string
          status: Database["public"]["Enums"]["client_status"]
          stripe_customer_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_line1: string
          address_line2?: string | null
          billing_email: string
          billing_frequency?: Database["public"]["Enums"]["billing_frequency"]
          business_name: string
          city: string
          contact_email: string
          contact_name: string
          country?: string
          created_at?: string
          id?: string
          notes?: string | null
          paused_from?: string | null
          payment_terms_days?: number
          phone?: string | null
          postcode: string
          status?: Database["public"]["Enums"]["client_status"]
          stripe_customer_id?: string | null
          updated_at?: string
        }
        Update: {
          address_line1?: string
          address_line2?: string | null
          billing_email?: string
          billing_frequency?: Database["public"]["Enums"]["billing_frequency"]
          business_name?: string
          city?: string
          contact_email?: string
          contact_name?: string
          country?: string
          created_at?: string
          id?: string
          notes?: string | null
          paused_from?: string | null
          payment_terms_days?: number
          phone?: string | null
          postcode?: string
          status?: Database["public"]["Enums"]["client_status"]
          stripe_customer_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      invoice_lines: {
        Row: {
          amount: number
          created_at: string
          description: string
          hours: number | null
          id: string
          invoice_id: string
          line_type: Database["public"]["Enums"]["invoice_line_type"]
          period_end: string
          period_start: string
          placement_id: string | null
          rate: number | null
          staff_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          description: string
          hours?: number | null
          id?: string
          invoice_id: string
          line_type: Database["public"]["Enums"]["invoice_line_type"]
          period_end: string
          period_start: string
          placement_id?: string | null
          rate?: number | null
          staff_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string
          hours?: number | null
          id?: string
          invoice_id?: string
          line_type?: Database["public"]["Enums"]["invoice_line_type"]
          period_end?: string
          period_start?: string
          placement_id?: string | null
          rate?: number | null
          staff_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoice_lines_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_lines_placement_id_fkey"
            columns: ["placement_id"]
            isOneToOne: false
            referencedRelation: "placements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_lines_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount_paid: number
          balance_due: number | null
          cancel_reason: string | null
          cancelled_at: string | null
          client_id: string
          created_at: string
          created_by: string | null
          due_date: string | null
          id: string
          invoice_number: string
          issue_date: string | null
          pay_token: string
          pdf_path: string | null
          period_end: string
          period_start: string
          sent_at: string | null
          status: Database["public"]["Enums"]["invoice_status"]
          subtotal: number
          total: number
          updated_at: string
          vat_amount: number
          vat_rate: number
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number
          balance_due?: never
          cancel_reason?: string | null
          cancelled_at?: string | null
          client_id: string
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          invoice_number?: string
          issue_date?: string | null
          pay_token?: string
          pdf_path?: string | null
          period_end: string
          period_start: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          subtotal?: number
          total?: number
          updated_at?: string
          vat_amount?: number
          vat_rate: number
        }
        Update: {
          amount_paid?: number
          balance_due?: never
          cancel_reason?: string | null
          cancelled_at?: string | null
          client_id?: string
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          invoice_number?: string
          issue_date?: string | null
          pay_token?: string
          pdf_path?: string | null
          period_end?: string
          period_start?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          subtotal?: number
          total?: number
          updated_at?: string
          vat_amount?: number
          vat_rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          attempt_count: number
          body: string
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at: string
          delivered_at: string | null
          escalated: boolean
          id: string
          last_error: string | null
          link_path: string | null
          next_attempt_at: string | null
          provider_message_id: string | null
          read_at: string | null
          recipient_email: string | null
          recipient_profile_id: string | null
          related_id: string | null
          related_table: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["notification_status"]
          subject: string
          type: Database["public"]["Enums"]["notification_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          body: string
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          delivered_at?: string | null
          escalated?: boolean
          id?: string
          last_error?: string | null
          link_path?: string | null
          next_attempt_at?: string | null
          provider_message_id?: string | null
          read_at?: string | null
          recipient_email?: string | null
          recipient_profile_id?: string | null
          related_id?: string | null
          related_table?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["notification_status"]
          subject: string
          type: Database["public"]["Enums"]["notification_type"]
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          body?: string
          channel?: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          delivered_at?: string | null
          escalated?: boolean
          id?: string
          last_error?: string | null
          link_path?: string | null
          next_attempt_at?: string | null
          provider_message_id?: string | null
          read_at?: string | null
          recipient_email?: string | null
          recipient_profile_id?: string | null
          related_id?: string | null
          related_table?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["notification_status"]
          subject?: string
          type?: Database["public"]["Enums"]["notification_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_recipient_profile_id_fkey"
            columns: ["recipient_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_reversals: {
        Row: {
          amount: number
          created_at: string
          id: string
          payment_id: string
          reason: string
          reversed_by: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          payment_id: string
          reason: string
          reversed_by: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          payment_id?: string
          reason?: string
          reversed_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_reversals_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: true
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_reversals_reversed_by_fkey"
            columns: ["reversed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          invoice_id: string
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          paid_on: string
          recorded_by: string | null
          reference: string | null
          source: Database["public"]["Enums"]["payment_source"]
          stripe_checkout_session_id: string | null
          stripe_payment_intent_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          invoice_id: string
          method: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          paid_on: string
          recorded_by?: string | null
          reference?: string | null
          source: Database["public"]["Enums"]["payment_source"]
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          invoice_id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          paid_on?: string
          recorded_by?: string | null
          reference?: string | null
          source?: Database["public"]["Enums"]["payment_source"]
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_lines: {
        Row: {
          adjustment_amount: number
          adjustment_note: string | null
          approved_hours: number
          created_at: string
          fixed_amount: number | null
          gross_amount: number
          hourly_rate: number | null
          id: string
          pay_type: Database["public"]["Enums"]["pay_type"]
          payroll_run_id: string
          staff_id: string
          total_amount: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          adjustment_amount?: number
          adjustment_note?: string | null
          approved_hours?: number
          created_at?: string
          fixed_amount?: number | null
          gross_amount: number
          hourly_rate?: number | null
          id?: string
          pay_type: Database["public"]["Enums"]["pay_type"]
          payroll_run_id: string
          staff_id: string
          total_amount?: never
          updated_at?: string
        }
        Update: {
          adjustment_amount?: number
          adjustment_note?: string | null
          approved_hours?: number
          created_at?: string
          fixed_amount?: number | null
          gross_amount?: number
          hourly_rate?: number | null
          id?: string
          pay_type?: Database["public"]["Enums"]["pay_type"]
          payroll_run_id?: string
          staff_id?: string
          total_amount?: never
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_lines_payroll_run_id_fkey"
            columns: ["payroll_run_id"]
            isOneToOne: false
            referencedRelation: "payroll_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_lines_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_runs: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          id: string
          marked_paid_by: string | null
          paid_on: string | null
          paid_reference: string | null
          pay_frequency: Database["public"]["Enums"]["pay_frequency"]
          period_end: string
          period_start: string
          status: Database["public"]["Enums"]["payroll_status"]
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          marked_paid_by?: string | null
          paid_on?: string | null
          paid_reference?: string | null
          pay_frequency: Database["public"]["Enums"]["pay_frequency"]
          period_end: string
          period_start: string
          status?: Database["public"]["Enums"]["payroll_status"]
          total_amount?: number
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          marked_paid_by?: string | null
          paid_on?: string | null
          paid_reference?: string | null
          pay_frequency?: Database["public"]["Enums"]["pay_frequency"]
          period_end?: string
          period_start?: string
          status?: Database["public"]["Enums"]["payroll_status"]
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_runs_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_runs_marked_paid_by_fkey"
            columns: ["marked_paid_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      placement_billing: {
        Row: {
          billing_type: Database["public"]["Enums"]["billing_type"]
          fixed_bill_amount: number | null
          hourly_bill_rate: number | null
          placement_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billing_type?: Database["public"]["Enums"]["billing_type"]
          fixed_bill_amount?: number | null
          hourly_bill_rate?: number | null
          placement_id: string
          updated_at?: string
        }
        Update: {
          billing_type?: Database["public"]["Enums"]["billing_type"]
          fixed_bill_amount?: number | null
          hourly_bill_rate?: number | null
          placement_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "placement_billing_placement_id_fkey"
            columns: ["placement_id"]
            isOneToOne: true
            referencedRelation: "placements"
            referencedColumns: ["id"]
          },
        ]
      }
      placements: {
        Row: {
          client_id: string
          created_at: string
          end_date: string | null
          ended_reason: string | null
          expected_weekly_hours: number
          id: string
          role_title: string
          staff_id: string
          start_date: string
          status: Database["public"]["Enums"]["placement_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          end_date?: string | null
          ended_reason?: string | null
          expected_weekly_hours: number
          id?: string
          role_title: string
          staff_id: string
          start_date: string
          status?: Database["public"]["Enums"]["placement_status"]
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          end_date?: string | null
          ended_reason?: string | null
          expected_weekly_hours?: number
          id?: string
          role_title?: string
          staff_id?: string
          start_date?: string
          status?: Database["public"]["Enums"]["placement_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "placements_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "placements_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name?: string
          id: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
      settings: {
        Row: {
          biweekly_anchor_date: string
          company_name: string
          default_payment_terms_days: number
          email_max_retries: number
          email_retry_minutes: number
          id: number
          invoice_payment_instructions: string
          invoice_reminder_days: number[]
          reminders_before_escalation: number
          timesheet_deadline_dow: number
          timesheet_deadline_time: string
          timezone: string
          updated_at: string
          utilisation_over_pct: number
          utilisation_under_pct: number
          vat_rate: number
        }
        ComputedFields: never
        Insert: {
          biweekly_anchor_date?: string
          company_name?: string
          default_payment_terms_days?: number
          email_max_retries?: number
          email_retry_minutes?: number
          id?: number
          invoice_payment_instructions?: string
          invoice_reminder_days?: number[]
          reminders_before_escalation?: number
          timesheet_deadline_dow?: number
          timesheet_deadline_time?: string
          timezone?: string
          updated_at?: string
          utilisation_over_pct?: number
          utilisation_under_pct?: number
          vat_rate?: number
        }
        Update: {
          biweekly_anchor_date?: string
          company_name?: string
          default_payment_terms_days?: number
          email_max_retries?: number
          email_retry_minutes?: number
          id?: number
          invoice_payment_instructions?: string
          invoice_reminder_days?: number[]
          reminders_before_escalation?: number
          timesheet_deadline_dow?: number
          timesheet_deadline_time?: string
          timezone?: string
          updated_at?: string
          utilisation_over_pct?: number
          utilisation_under_pct?: number
          vat_rate?: number
        }
        Relationships: []
      }
      staff: {
        Row: {
          created_at: string
          created_by: string | null
          email: string
          employment_status: Database["public"]["Enums"]["employment_status"]
          end_date: string | null
          expected_weekly_hours: number
          fixed_pay_amount: number | null
          full_name: string
          hourly_pay_rate: number | null
          id: string
          invite_status: Database["public"]["Enums"]["invite_status"]
          invited_at: string | null
          job_title: string
          pay_frequency: Database["public"]["Enums"]["pay_frequency"]
          pay_type: Database["public"]["Enums"]["pay_type"]
          phone: string | null
          start_date: string
          updated_at: string
          user_id: string | null
          working_days: number[]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          email: string
          employment_status?: Database["public"]["Enums"]["employment_status"]
          end_date?: string | null
          expected_weekly_hours?: number
          fixed_pay_amount?: number | null
          full_name: string
          hourly_pay_rate?: number | null
          id?: string
          invite_status?: Database["public"]["Enums"]["invite_status"]
          invited_at?: string | null
          job_title: string
          pay_frequency?: Database["public"]["Enums"]["pay_frequency"]
          pay_type?: Database["public"]["Enums"]["pay_type"]
          phone?: string | null
          start_date: string
          updated_at?: string
          user_id?: string | null
          working_days?: number[]
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string
          employment_status?: Database["public"]["Enums"]["employment_status"]
          end_date?: string | null
          expected_weekly_hours?: number
          fixed_pay_amount?: number | null
          full_name?: string
          hourly_pay_rate?: number | null
          id?: string
          invite_status?: Database["public"]["Enums"]["invite_status"]
          invited_at?: string | null
          job_title?: string
          pay_frequency?: Database["public"]["Enums"]["pay_frequency"]
          pay_type?: Database["public"]["Enums"]["pay_type"]
          phone?: string | null
          start_date?: string
          updated_at?: string
          user_id?: string | null
          working_days?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "staff_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stripe_events: {
        Row: {
          created_at: string
          error: string | null
          id: string
          payload: NonNullable<Json>
          processed_at: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          id: string
          payload: NonNullable<Json>
          processed_at?: string | null
          type: string
        }
        Update: {
          created_at?: string
          error?: string | null
          id?: string
          payload?: NonNullable<Json>
          processed_at?: string | null
          type?: string
        }
        Relationships: []
      }
      timesheet_entries: {
        Row: {
          created_at: string
          hours: number
          id: string
          invoice_line_id: string | null
          notes: string | null
          payroll_line_id: string | null
          timesheet_id: string
          updated_at: string
          work_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hours: number
          id?: string
          invoice_line_id?: string | null
          notes?: string | null
          payroll_line_id?: string | null
          timesheet_id: string
          updated_at?: string
          work_date: string
        }
        Update: {
          created_at?: string
          hours?: number
          id?: string
          invoice_line_id?: string | null
          notes?: string | null
          payroll_line_id?: string | null
          timesheet_id?: string
          updated_at?: string
          work_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "timesheet_entries_invoice_line_id_fkey"
            columns: ["invoice_line_id"]
            isOneToOne: false
            referencedRelation: "invoice_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheet_entries_payroll_line_id_fkey"
            columns: ["payroll_line_id"]
            isOneToOne: false
            referencedRelation: "payroll_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheet_entries_timesheet_id_fkey"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "timesheets"
            referencedColumns: ["id"]
          },
        ]
      }
      timesheet_events: {
        Row: {
          action: Database["public"]["Enums"]["timesheet_action"]
          actor_id: string | null
          comment: string | null
          created_at: string
          id: string
          snapshot: NonNullable<Json>
          timesheet_id: string
        }
        ComputedFields: never
        Insert: {
          action: Database["public"]["Enums"]["timesheet_action"]
          actor_id?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          snapshot: NonNullable<Json>
          timesheet_id: string
        }
        Update: {
          action?: Database["public"]["Enums"]["timesheet_action"]
          actor_id?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          snapshot?: NonNullable<Json>
          timesheet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "timesheet_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheet_events_timesheet_id_fkey"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "timesheets"
            referencedColumns: ["id"]
          },
        ]
      }
      timesheets: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          client_id: string
          created_at: string
          employee_note: string | null
          id: string
          placement_id: string
          rejected_at: string | null
          rejected_by: string | null
          rejection_reason: string | null
          staff_id: string
          status: Database["public"]["Enums"]["timesheet_status"]
          submission_count: number
          submitted_at: string | null
          total_hours: number
          updated_at: string
          week_start: string
          assert_timesheet_owner: undefined | null
          timesheet_label: string | null
        }
        ComputedFields: "assert_timesheet_owner" | "timesheet_label"
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          client_id: string
          created_at?: string
          employee_note?: string | null
          id?: string
          placement_id: string
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          staff_id: string
          status?: Database["public"]["Enums"]["timesheet_status"]
          submission_count?: number
          submitted_at?: string | null
          total_hours?: number
          updated_at?: string
          week_start: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          client_id?: string
          created_at?: string
          employee_note?: string | null
          id?: string
          placement_id?: string
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          staff_id?: string
          status?: Database["public"]["Enums"]["timesheet_status"]
          submission_count?: number
          submitted_at?: string | null
          total_hours?: number
          updated_at?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "timesheets_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_placement_id_fkey"
            columns: ["placement_id"]
            isOneToOne: false
            referencedRelation: "placements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_rejected_by_fkey"
            columns: ["rejected_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_reports: {
        Row: {
          created_at: string
          error: string | null
          figures: NonNullable<Json>
          generated_by: Database["public"]["Enums"]["run_trigger"]
          id: string
          model: string | null
          requested_by: string | null
          status: Database["public"]["Enums"]["report_status"]
          summary: string | null
          week_end: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          figures: NonNullable<Json>
          generated_by: Database["public"]["Enums"]["run_trigger"]
          id?: string
          model?: string | null
          requested_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          summary?: string | null
          week_end: string
          week_start: string
        }
        Update: {
          created_at?: string
          error?: string | null
          figures?: NonNullable<Json>
          generated_by?: Database["public"]["Enums"]["run_trigger"]
          id?: string
          model?: string | null
          requested_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          summary?: string | null
          week_end?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_reports_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      approved_hours: {
        Row: {
          client_id: string | null
          entry_id: string | null
          hours: number | null
          invoice_line_id: string | null
          payroll_line_id: string | null
          placement_id: string | null
          staff_id: string | null
          timesheet_id: string | null
          work_date: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "timesheet_entries_invoice_line_id_fkey"
            columns: ["invoice_line_id"]
            isOneToOne: false
            referencedRelation: "invoice_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheet_entries_payroll_line_id_fkey"
            columns: ["payroll_line_id"]
            isOneToOne: false
            referencedRelation: "payroll_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheet_entries_timesheet_id_fkey"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "timesheets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_placement_id_fkey"
            columns: ["placement_id"]
            isOneToOne: false
            referencedRelation: "placements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      approve_payroll_run: { Args: { p_id: string }; Returns: undefined }
      approve_timesheet: {
        Args: { p_timesheet_id: string }
        Returns: undefined
      }
      assert_manager: { Args: Record<PropertyKey, never>; Returns: undefined }
      assert_signed_in_manager: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      assert_timesheet_owner: {
        Args: {
          p_ts: Omit<
            Database["public"]["Tables"]["timesheets"]["Row"],
            Database["public"]["Tables"]["timesheets"]["ComputedFields"]
          >
        }
        Returns: undefined
      }
      cancel_invoice: {
        Args: { p_invoice_id: string; p_reason: string }
        Returns: undefined
      }
      company_today: { Args: Record<PropertyKey, never>; Returns: string }
      create_placement: {
        Args: {
          p_billing_type: Database["public"]["Enums"]["billing_type"]
          p_client_id: string
          p_end_date?: string
          p_expected_weekly_hours: number
          p_fixed_bill_amount?: number
          p_hourly_bill_rate?: number
          p_role_title: string
          p_staff_id: string
          p_start_date: string
        }
        Returns: string
      }
      format_period: {
        Args: { p_end: string; p_start: string }
        Returns: string
      }
      generate_invoice: {
        Args: {
          p_client_id: string
          p_period_end: string
          p_period_start: string
        }
        Returns: string
      }
      generate_payroll_run: {
        Args: {
          p_pay_frequency: Database["public"]["Enums"]["pay_frequency"]
          p_period_end: string
          p_period_start: string
        }
        Returns: string
      }
      get_my_placements: {
        Args: Record<PropertyKey, never>
        Returns: {
          client_business_name: string
          client_city: string
          end_date: string
          expected_weekly_hours: number
          placement_id: string
          role_title: string
          start_date: string
          status: Database["public"]["Enums"]["placement_status"]
        }[]
      }
      is_manager: { Args: Record<PropertyKey, never>; Returns: boolean }
      lock_timesheet: {
        Args: { p_timesheet_id: string }
        Returns: {
          approved_at: string | null
          approved_by: string | null
          client_id: string
          created_at: string
          employee_note: string | null
          id: string
          placement_id: string
          rejected_at: string | null
          rejected_by: string | null
          rejection_reason: string | null
          staff_id: string
          status: Database["public"]["Enums"]["timesheet_status"]
          submission_count: number
          submitted_at: string | null
          total_hours: number
          updated_at: string
          week_start: string
        }
        SetofOptions: {
          from: "*"
          to: "timesheets"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      log_timesheet_event: {
        Args: {
          p_action: Database["public"]["Enums"]["timesheet_action"]
          p_comment?: string
          p_timesheet_id: string
        }
        Returns: undefined
      }
      mark_payroll_paid: {
        Args: { p_id: string; p_paid_on: string; p_reference: string }
        Returns: undefined
      }
      my_staff_id: { Args: Record<PropertyKey, never>; Returns: string }
      next_invoice_number: { Args: Record<PropertyKey, never>; Returns: string }
      notify_managers: {
        Args: {
          p_body: string
          p_link_path?: string
          p_related_id?: string
          p_related_table?: string
          p_subject: string
          p_type: Database["public"]["Enums"]["notification_type"]
        }
        Returns: number
      }
      notify_staff: {
        Args: {
          p_body: string
          p_link_path?: string
          p_related_id?: string
          p_related_table?: string
          p_staff_id: string
          p_subject: string
          p_type: Database["public"]["Enums"]["notification_type"]
        }
        Returns: undefined
      }
      queue_notification: {
        Args: {
          p_body: string
          p_email: string
          p_link_path?: string
          p_profile_id: string
          p_related_id?: string
          p_related_table?: string
          p_subject: string
          p_type: Database["public"]["Enums"]["notification_type"]
        }
        Returns: undefined
      }
      record_manual_payment: {
        Args: {
          p_amount: number
          p_invoice_id: string
          p_method: Database["public"]["Enums"]["payment_method"]
          p_notes?: string
          p_paid_on: string
          p_reference?: string
        }
        Returns: string
      }
      refresh_invoice: {
        Args: { p_invoice_id: string }
        Returns: Database["public"]["Enums"]["invoice_status"]
      }
      reject_timesheet: {
        Args: { p_reason: string; p_timesheet_id: string }
        Returns: undefined
      }
      reopen_timesheet: {
        Args: { p_reason: string; p_timesheet_id: string }
        Returns: undefined
      }
      reverse_payment: {
        Args: { p_payment_id: string; p_reason: string }
        Returns: string
      }
      save_timesheet: {
        Args: { p_entries: Json; p_note?: string; p_timesheet_id: string }
        Returns: undefined
      }
      set_payroll_adjustment: {
        Args: { p_amount: number; p_line_id: string; p_note: string }
        Returns: undefined
      }
      submit_timesheet: { Args: { p_timesheet_id: string }; Returns: undefined }
      timesheet_label: {
        Args: {
          p_ts: Omit<
            Database["public"]["Tables"]["timesheets"]["Row"],
            Database["public"]["Tables"]["timesheets"]["ComputedFields"]
          >
        }
        Returns: string
      }
      timesheet_snapshot: { Args: { p_timesheet_id: string }; Returns: Json }
    }
    Enums: {
      app_role: "manager" | "employee"
      billing_frequency: "weekly" | "monthly"
      billing_type: "hourly" | "fixed"
      client_status: "active" | "paused" | "ended"
      employment_status: "onboarding" | "active" | "on_leave" | "ended"
      invite_status: "not_invited" | "invited" | "accepted"
      invoice_line_type: "hours" | "fixed_fee" | "adjustment"
      invoice_status:
        | "draft"
        | "sent"
        | "partially_paid"
        | "paid"
        | "overdue"
        | "cancelled"
      notification_channel: "email" | "in_app"
      notification_status:
        | "queued"
        | "sent"
        | "delivered"
        | "delayed"
        | "bounced"
        | "failed"
        | "read"
      notification_type:
        | "invite"
        | "timesheet_submitted"
        | "timesheet_approved"
        | "timesheet_rejected"
        | "timesheet_reminder"
        | "invoice_sent"
        | "invoice_reminder"
        | "payment_received"
        | "escalation"
        | "report_ready"
        | "password_reset"
      pay_frequency: "weekly" | "biweekly" | "monthly"
      pay_type: "hourly" | "fixed"
      payment_method: "card" | "bank_transfer" | "other"
      payment_source: "stripe_verified" | "manual"
      payroll_status: "draft" | "approved" | "paid"
      placement_status: "active" | "paused" | "ended"
      report_status: "generating" | "ready" | "failed"
      run_status:
        | "running"
        | "success"
        | "partial"
        | "error"
        | "waiting"
        | "canceled"
        | "skipped"
      run_trigger: "schedule" | "event" | "manual"
      timesheet_action:
        | "created"
        | "saved"
        | "submitted"
        | "approved"
        | "rejected"
        | "reopened"
      timesheet_status: "draft" | "submitted" | "approved" | "rejected"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["manager", "employee"],
      billing_frequency: ["weekly", "monthly"],
      billing_type: ["hourly", "fixed"],
      client_status: ["active", "paused", "ended"],
      employment_status: ["onboarding", "active", "on_leave", "ended"],
      invite_status: ["not_invited", "invited", "accepted"],
      invoice_line_type: ["hours", "fixed_fee", "adjustment"],
      invoice_status: [
        "draft",
        "sent",
        "partially_paid",
        "paid",
        "overdue",
        "cancelled",
      ],
      notification_channel: ["email", "in_app"],
      notification_status: [
        "queued",
        "sent",
        "delivered",
        "delayed",
        "bounced",
        "failed",
        "read",
      ],
      notification_type: [
        "invite",
        "timesheet_submitted",
        "timesheet_approved",
        "timesheet_rejected",
        "timesheet_reminder",
        "invoice_sent",
        "invoice_reminder",
        "payment_received",
        "escalation",
        "report_ready",
        "password_reset",
      ],
      pay_frequency: ["weekly", "biweekly", "monthly"],
      pay_type: ["hourly", "fixed"],
      payment_method: ["card", "bank_transfer", "other"],
      payment_source: ["stripe_verified", "manual"],
      payroll_status: ["draft", "approved", "paid"],
      placement_status: ["active", "paused", "ended"],
      report_status: ["generating", "ready", "failed"],
      run_status: [
        "running",
        "success",
        "partial",
        "error",
        "waiting",
        "canceled",
        "skipped",
      ],
      run_trigger: ["schedule", "event", "manual"],
      timesheet_action: [
        "created",
        "saved",
        "submitted",
        "approved",
        "rejected",
        "reopened",
      ],
      timesheet_status: ["draft", "submitted", "approved", "rejected"],
    },
  },
} as const
