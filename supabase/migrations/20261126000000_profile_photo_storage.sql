begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-photo', 'profile-photo', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set name = excluded.name,
    public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read profile photos" on storage.objects;
create policy "Public can read profile photos" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'profile-photo');

drop policy if exists "Designated administrator can upload profile photos" on storage.objects;
create policy "Designated administrator can upload profile photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'profile-photo' and public.is_designated_admin());

drop policy if exists "Designated administrator can update profile photos" on storage.objects;
create policy "Designated administrator can update profile photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'profile-photo' and public.is_designated_admin())
  with check (bucket_id = 'profile-photo' and public.is_designated_admin());

drop policy if exists "Designated administrator can delete profile photos" on storage.objects;
create policy "Designated administrator can delete profile photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'profile-photo' and public.is_designated_admin());

commit;
