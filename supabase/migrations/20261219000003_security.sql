-- Start from nothing, then open only what each person needs. Row level security decides which rows.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

grant usage on schema private to authenticated;
grant execute on function private.is_admin(), private.today() to authenticated;
grant execute on function
  public.open_slots, public.book_session, public.cancel_booking, public.reschedule_booking, public.complete_booking,
  public.set_selected, public.set_selection_comment, public.submit_selection,
  public.start_conversation, public.send_message, public.read_conversation,
  public.request_download, public.request_zip
  to authenticated;
grant execute on function public.redeem_ticket to service_role;
grant all on all tables in schema public to service_role;

/* ---------- Accounts: read your own. Roles cannot be written from the app at all. ---------- */

grant select on public.user_roles to authenticated;
create policy "own role" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

grant select, update (full_name, phone, avatar_path, email_bookings, email_galleries, email_messages) on public.profiles to authenticated;
create policy "read own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

/* ---------- Services and booking rules: everyone signed in reads, the photographer edits ---------- */

grant select, insert, update, delete on public.services, public.booking_settings, public.availability, public.days_off to authenticated;
create policy "read" on public.services for select to authenticated using (true);
create policy "read" on public.booking_settings for select to authenticated using (true);
create policy "admin reads" on public.availability for select to authenticated using ((select private.is_admin()));
create policy "admin reads" on public.days_off for select to authenticated using ((select private.is_admin()));
do $$
declare t text;
begin
  foreach t in array array['services', 'booking_settings', 'availability', 'days_off'] loop
    execute format('create policy "admin adds" on public.%I for insert to authenticated with check ((select private.is_admin()))', t);
    execute format('create policy "admin edits" on public.%I for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
    execute format('create policy "admin deletes" on public.%I for delete to authenticated using ((select private.is_admin()))', t);
  end loop;
end $$;

/* ---------- Bookings: read only. Changes go through the functions. ---------- */

grant select on public.bookings to authenticated;
create policy "own bookings" on public.bookings for select to authenticated
  using (client_id = (select auth.uid()) or (select private.is_admin()));

/* ---------- Galleries: clients see their own once published, and the photos until they expire ---------- */

grant select, insert, update, delete on public.galleries, public.albums, public.photos to authenticated;
create policy "own published galleries" on public.galleries for select to authenticated
  using ((client_id = (select auth.uid()) and status = 'published') or (select private.is_admin()));
create policy "albums of open galleries" on public.albums for select to authenticated
  using ((select private.is_admin()) or exists (select 1 from public.galleries g where g.id = gallery_id));
create policy "photos of open galleries" on public.photos for select to authenticated
  using ((select private.is_admin()) or exists (
    select 1 from public.galleries g
    where g.id = gallery_id and g.client_id = (select auth.uid()) and g.status = 'published'
      and (g.expires_on is null or g.expires_on >= (select private.today()))
  ));
do $$
declare t text;
begin
  foreach t in array array['galleries', 'albums', 'photos'] loop
    execute format('create policy "admin adds" on public.%I for insert to authenticated with check ((select private.is_admin()))', t);
    execute format('create policy "admin edits" on public.%I for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
    execute format('create policy "admin deletes" on public.%I for delete to authenticated using ((select private.is_admin()))', t);
  end loop;
end $$;

/* ---------- Favourites and selections ---------- */

grant select, insert (photo_id), delete on public.photo_favourites to authenticated;
create policy "read favourites" on public.photo_favourites for select to authenticated
  using (client_id = (select auth.uid()) or (select private.is_admin()));
-- The photos policy applies inside this check, so only a photo you can open can be a favourite.
create policy "add favourites" on public.photo_favourites for insert to authenticated
  with check (client_id = (select auth.uid()) and exists (select 1 from public.photos p where p.id = photo_id));
create policy "remove favourites" on public.photo_favourites for delete to authenticated
  using (client_id = (select auth.uid()));

grant select, update (status) on public.photo_selections to authenticated;
grant select on public.selection_items to authenticated;
create policy "own selections" on public.photo_selections for select to authenticated
  using (client_id = (select auth.uid()) or (select private.is_admin()));
create policy "admin moves selections" on public.photo_selections for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "own selection items" on public.selection_items for select to authenticated
  using (exists (select 1 from public.photo_selections s where s.id = selection_id));

/* ---------- Messages, notifications, downloads ---------- */

grant select on public.conversations, public.messages, public.download_logs to authenticated;
create policy "own conversations" on public.conversations for select to authenticated
  using (client_id = (select auth.uid()) or (select private.is_admin()));
create policy "own messages" on public.messages for select to authenticated
  using (exists (select 1 from public.conversations c where c.id = conversation_id));
create policy "own downloads" on public.download_logs for select to authenticated
  using (client_id = (select auth.uid()) or (select private.is_admin()));

grant select, update (read_at) on public.notifications to authenticated;
create policy "own notifications" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "mark own read" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- download_tickets has no grants and no policies on purpose.

/* ---------- Files. Every bucket is private. ---------- */

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('previews', 'previews', false, 5242880, array['image/jpeg']),
  ('originals', 'originals', false, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'image/tiff']),
  ('avatars', 'avatars', false, 2097152, array['image/jpeg']);

-- The photos policy applies inside these checks too: no row you can see, no file you can open.
create policy "open own previews" on storage.objects for select to authenticated
  using (bucket_id = 'previews' and exists (select 1 from public.photos p where p.thumb_path = objects.name or p.preview_path = objects.name));
create policy "open own approved originals" on storage.objects for select to authenticated
  using (bucket_id = 'originals' and exists (select 1 from public.photos p where p.original_path = objects.name and p.approved_at is not null));
create policy "photographer manages photo files" on storage.objects for all to authenticated
  using (bucket_id in ('previews', 'originals') and (select private.is_admin()))
  with check (bucket_id in ('previews', 'originals') and (select private.is_admin()));
create policy "own avatar" on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "photographer sees avatars" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (select private.is_admin()));

/* ---------- Live updates. Row level security applies to these as well. ---------- */

alter publication supabase_realtime add table public.messages, public.conversations, public.notifications;

/* ---------- Starting values. Change them under Schedule in the admin before opening bookings. ---------- */

insert into public.booking_settings default values;
insert into public.services (id, title, duration_minutes, max_participants, position) values
  ('wildlife', 'Wildlife & Birds', 180, null, 1),
  ('weddings', 'Indian & Punjabi Weddings', 480, 1000, 2),
  ('macro', 'Macro Photography', 120, null, 3),
  ('events', 'Events & Birthdays', 240, 500, 4),
  ('newborn', 'Newborn & Baby Shower', 180, 100, 5),
  ('landscape', 'Landscape & Nature', 180, null, 6);
insert into public.availability (weekday, starts, ends) select d, '09:00', '18:00' from generate_series(0, 6) d;
