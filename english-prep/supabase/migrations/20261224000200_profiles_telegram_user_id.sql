-- Telegram usernames can change hands. The numeric Telegram user id never changes, so the
-- bot binds it on the first reset request and afterwards sends codes only to that account.
alter table public.profiles add column telegram_user_id bigint unique;
