-- RLS does not apply to TRUNCATE, so public API roles should not receive it
-- on existing or future tables in the public schema.
revoke truncate on all tables in schema public from anon, authenticated;

alter default privileges for role postgres in schema public
  revoke truncate on tables from anon, authenticated;
