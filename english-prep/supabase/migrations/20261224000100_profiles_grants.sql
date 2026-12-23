-- This project does not expose new tables to the Data API automatically, so grant explicitly.
-- The server (secret key = service_role) reads and writes profiles; signed-in users may only
-- read their own row (enforced by the RLS policy); anonymous visitors get nothing.
revoke all on table public.profiles from anon, authenticated;
grant select, insert, update, delete on table public.profiles to service_role;
grant select on table public.profiles to authenticated;
