create schema if not exists private;
revoke all on schema private from public, anon, authenticated, service_role;

create table private.contact_submission_rate_limits (
  client_ip inet primary key,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0),
  updated_at timestamptz not null
);

create index contact_submission_rate_limits_updated_at_idx
  on private.contact_submission_rate_limits (updated_at);

alter table private.contact_submission_rate_limits enable row level security;
revoke all on private.contact_submission_rate_limits from public, anon, authenticated, service_role;

create function public.consume_contact_submission_limit(p_client_ip inet)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_request_count integer;
  v_window_started_at timestamptz;
begin
  if p_client_ip is null then
    raise exception 'A client IP address is required.' using errcode = '22023';
  end if;

  delete from private.contact_submission_rate_limits
  where updated_at < v_now - interval '24 hours';

  insert into private.contact_submission_rate_limits as current_limit (
    client_ip,
    window_started_at,
    request_count,
    updated_at
  )
  values (p_client_ip, v_now, 1, v_now)
  on conflict (client_ip) do update
  set window_started_at = case
        when current_limit.window_started_at <= v_now - interval '15 minutes' then v_now
        else current_limit.window_started_at
      end,
      request_count = case
        when current_limit.window_started_at <= v_now - interval '15 minutes' then 1
        else current_limit.request_count + 1
      end,
      updated_at = v_now
  returning request_count, window_started_at
  into v_request_count, v_window_started_at;

  if v_request_count <= 5 then
    return 0;
  end if;

  return greatest(
    1,
    ceil(extract(epoch from (v_window_started_at + interval '15 minutes' - v_now)))::integer
  );
end;
$$;

revoke all on function public.consume_contact_submission_limit(inet) from public, anon, authenticated, service_role;
grant execute on function public.consume_contact_submission_limit(inet) to service_role;
