create or replace function public.delete_admin_technology(
  p_technology_id uuid,
  p_confirmed_project_count integer default null
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  linked_project_count integer;
begin
  if not public.is_designated_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  perform 1
  from public.technologies
  where id = p_technology_id
  for update;

  if not found then
    return jsonb_build_object('deleted', false, 'not_found', true);
  end if;

  select count(*)::integer
  into linked_project_count
  from public.project_technologies
  where technology_id = p_technology_id;

  if linked_project_count > 0
    and p_confirmed_project_count is distinct from linked_project_count then
    return jsonb_build_object(
      'deleted', false,
      'requires_confirmation', true,
      'project_count', linked_project_count
    );
  end if;

  delete from public.project_technologies
  where technology_id = p_technology_id;

  delete from public.technologies
  where id = p_technology_id;

  return jsonb_build_object(
    'deleted', true,
    'project_count', linked_project_count
  );
end;
$$;

revoke all on function public.delete_admin_technology(uuid, integer) from public, anon;
grant execute on function public.delete_admin_technology(uuid, integer) to authenticated;
