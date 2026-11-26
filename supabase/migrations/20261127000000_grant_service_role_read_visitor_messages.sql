-- The contact Edge Function returns the inserted message ID and updates its
-- notification status, so service_role needs SELECT as well as write access.
grant select on public.visitor_messages to service_role;
