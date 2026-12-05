-- 013_password_reset_notification_type: section 6 sends a password reset email and records every
-- email in notifications, but notification_type had no value for it. Adds one enum value.
alter type public.notification_type add value if not exists 'password_reset';
