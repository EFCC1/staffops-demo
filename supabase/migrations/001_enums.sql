-- 001_enums: every fixed list of values the platform uses.

create type public.app_role as enum ('manager', 'employee');
create type public.employment_status as enum ('onboarding', 'active', 'on_leave', 'ended');
create type public.invite_status as enum ('not_invited', 'invited', 'accepted');
create type public.pay_type as enum ('hourly', 'fixed');
create type public.pay_frequency as enum ('weekly', 'biweekly', 'monthly');
create type public.client_status as enum ('active', 'paused', 'ended');
create type public.billing_frequency as enum ('weekly', 'monthly');
create type public.billing_type as enum ('hourly', 'fixed');
create type public.placement_status as enum ('active', 'paused', 'ended');
create type public.timesheet_status as enum ('draft', 'submitted', 'approved', 'rejected');
create type public.timesheet_action as enum ('created', 'saved', 'submitted', 'approved', 'rejected', 'reopened');
create type public.invoice_status as enum ('draft', 'sent', 'partially_paid', 'paid', 'overdue', 'cancelled');
create type public.invoice_line_type as enum ('hours', 'fixed_fee', 'adjustment');
create type public.payment_method as enum ('card', 'bank_transfer', 'other');
create type public.payment_source as enum ('stripe_verified', 'manual');
create type public.payroll_status as enum ('draft', 'approved', 'paid');
create type public.notification_channel as enum ('email', 'in_app');
create type public.notification_type as enum (
  'invite', 'timesheet_submitted', 'timesheet_approved', 'timesheet_rejected', 'timesheet_reminder',
  'invoice_sent', 'invoice_reminder', 'payment_received', 'escalation', 'report_ready'
);
create type public.notification_status as enum ('queued', 'sent', 'delivered', 'delayed', 'bounced', 'failed', 'read');
create type public.run_trigger as enum ('schedule', 'event', 'manual');
create type public.run_status as enum ('running', 'success', 'partial', 'error', 'waiting', 'canceled', 'skipped');
create type public.report_status as enum ('generating', 'ready', 'failed');
