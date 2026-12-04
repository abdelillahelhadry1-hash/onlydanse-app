-- Event photo uploads: one public bucket, files live in a folder named after
-- the uploader's user id. Only that user can add or delete files there.
-- Max 2 MB per file (the app resizes first), 20 uploads per user per day.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-images', 'event-images', true, 2097152, array['image/webp','image/jpeg','image/png'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/webp','image/jpeg','image/png'];

drop policy if exists "event images public read" on storage.objects;
create policy "event images public read" on storage.objects for select using (bucket_id = 'event-images');

drop policy if exists "event images own upload" on storage.objects;
create policy "event images own upload" on storage.objects for insert to authenticated
with check (
  bucket_id = 'event-images'
  and (storage.foldername(name))[1] = auth.uid()::text
  and (select count(*) from storage.objects o where o.bucket_id = 'event-images' and o.owner = auth.uid() and o.created_at > now() - interval '1 day') < 20
);

drop policy if exists "event images own delete" on storage.objects;
create policy "event images own delete" on storage.objects for delete to authenticated
using (bucket_id = 'event-images' and (storage.foldername(name))[1] = auth.uid()::text);
