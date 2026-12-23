-- Password reset codes from the Telegram bot. Stored in the database (not server memory)
-- because serverless instances do not share memory: the bot and the reset form may run
-- in different instances. One active code per user: 5 minutes, 3 attempts, single use.
create table public.password_reset_codes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code_hash text not null,
  issued_at timestamptz not null default now(),
  expires_at timestamptz not null,
  attempts_left smallint not null
);

alter table public.password_reset_codes enable row level security;
-- No policies: only the server (service_role) may touch codes.
revoke all on table public.password_reset_codes from anon, authenticated;
grant select, insert, update, delete on table public.password_reset_codes to service_role;

-- Stores a new code unless one was issued less than p_cooldown_seconds ago.
-- Returns 0 on success, otherwise the seconds to wait.
create function public.issue_reset_code(p_user_id uuid, p_code_hash text, p_ttl_seconds integer, p_cooldown_seconds integer, p_attempts integer)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  last_issued timestamptz;
begin
  select issued_at into last_issued from public.password_reset_codes where user_id = p_user_id for update;
  if last_issued is not null and last_issued > now() - make_interval(secs => p_cooldown_seconds) then
    return greatest(1, ceil(extract(epoch from (last_issued + make_interval(secs => p_cooldown_seconds) - now())))::integer);
  end if;
  insert into public.password_reset_codes (user_id, code_hash, issued_at, expires_at, attempts_left)
  values (p_user_id, p_code_hash, now(), now() + make_interval(secs => p_ttl_seconds), p_attempts)
  on conflict (user_id) do update
    set code_hash = excluded.code_hash, issued_at = excluded.issued_at, expires_at = excluded.expires_at, attempts_left = excluded.attempts_left;
  return 0;
end;
$$;

-- Checks and consumes a code atomically.
-- Returns -1 when the code matched (row deleted), otherwise the attempts left (0 = no usable code).
create function public.consume_reset_code(p_user_id uuid, p_code_hash text)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  current_code public.password_reset_codes%rowtype;
begin
  select * into current_code from public.password_reset_codes where user_id = p_user_id for update;
  if not found then
    return 0;
  end if;
  if current_code.expires_at <= now() or current_code.attempts_left <= 0 then
    delete from public.password_reset_codes where user_id = p_user_id;
    return 0;
  end if;
  if current_code.code_hash = p_code_hash then
    delete from public.password_reset_codes where user_id = p_user_id;
    return -1;
  end if;
  if current_code.attempts_left <= 1 then
    delete from public.password_reset_codes where user_id = p_user_id;
    return 0;
  end if;
  update public.password_reset_codes set attempts_left = attempts_left - 1 where user_id = p_user_id;
  return current_code.attempts_left - 1;
end;
$$;

revoke all on function public.issue_reset_code(uuid, text, integer, integer, integer) from public, anon, authenticated;
revoke all on function public.consume_reset_code(uuid, text) from public, anon, authenticated;
grant execute on function public.issue_reset_code(uuid, text, integer, integer, integer) to service_role;
grant execute on function public.consume_reset_code(uuid, text) to service_role;
