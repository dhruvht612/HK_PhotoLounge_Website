-- Every sensitive write goes through one of these. The app maps the short error words to sentences
-- in src/lib/supabase.ts.

create schema private;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin');
$$;

create function private.today() returns date
language sql stable security definer set search_path = '' as $$
  select (now() at time zone timezone)::date from public.booking_settings;
$$;

create function private.when_text(t timestamptz) returns text
language sql stable security definer set search_path = '' as $$
  select to_char(t at time zone timezone, 'FMDay, FMMonth FMDD, YYYY "at" FMHH12:MI AM') from public.booking_settings;
$$;

/* ---------- Accounts ---------- */

-- The role is always 'client'. Nothing in the sign-up form can change that.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}');
begin
  insert into public.profiles (id, full_name, email, phone) values (
    new.id,
    left(trim(coalesce(m ->> 'full_name', m ->> 'name', '')), 120),
    coalesce(new.email, ''),
    case when m ->> 'phone' ~ '^[-+(). 0-9]{0,20}$' then m ->> 'phone' else '' end
  );
  insert into public.user_roles (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.handle_email_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end $$;
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email) execute function private.handle_email_change();

/* ---------- Notifications ---------- */

-- With p_merge an unread notice for the same thing is moved to the top instead of repeated.
create function private.notify(p_user uuid, p_kind text, p_title text, p_body text, p_link text, p_merge boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_merge then
    update public.notifications set title = p_title, body = p_body, created_at = now()
    where user_id = p_user and kind = p_kind and link = p_link and read_at is null;
    if found then return; end if;
  end if;
  insert into public.notifications (user_id, kind, title, body, link) values (p_user, p_kind, p_title, left(p_body, 300), p_link);
end $$;

create function private.notify_admins(p_kind text, p_title text, p_body text, p_link text, p_merge boolean default false)
returns void language sql security definer set search_path = '' as $$
  select private.notify(user_id, p_kind, p_title, p_body, p_link, p_merge) from public.user_roles where role = 'admin';
$$;

create function private.name_of(p_client uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(nullif(full_name, ''), email) from public.profiles where id = p_client;
$$;

/* ---------- Booking ---------- */

-- Free start times for a service. Says nothing about who has the taken ones.
create function public.open_slots(p_service text, p_from date, p_to date, p_moving uuid default null)
returns setof timestamptz language plpgsql stable security definer set search_path = '' as $$
declare s public.booking_settings; v_mins int;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if p_to - p_from not between 0 and 62 then raise exception 'bad_range'; end if;
  select * into s from public.booking_settings;
  select duration_minutes into v_mins from public.services where id = p_service and active;
  if not found then raise exception 'service_unavailable'; end if;
  return query
    select distinct t.at
    from (
      select (d::date + w.starts + make_interval(mins => n * s.slot_minutes)) at time zone s.timezone as at
      from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') d
      join public.availability w on w.weekday = extract(dow from d)
      cross join lateral generate_series(0, floor((extract(epoch from w.ends - w.starts) / 60 - v_mins) / s.slot_minutes)::int) n
      where not exists (select 1 from public.days_off o where o.day = d::date)
    ) t
    where t.at >= now() + make_interval(hours => s.min_notice_hours)
      and t.at < now() + make_interval(days => s.max_days_ahead)
      and not exists (
        select 1 from public.bookings b
        where b.status = 'confirmed'
          and b.busy && tstzrange(t.at, t.at + make_interval(mins => v_mins + s.buffer_minutes))
          and not coalesce(b.id = p_moving and (b.client_id = auth.uid() or private.is_admin()), false)
      )
    order by 1;
end $$;

create function private.place_booking(
  p_client uuid, p_service text, p_starts timestamptz, p_participants int, p_location text, p_requests text, p_phone text,
  p_from uuid default null, p_any_time boolean default false
) returns uuid language plpgsql security definer set search_path = '' as $$
declare s public.booking_settings; v public.services; v_day date; v_id uuid;
begin
  select * into s from public.booking_settings;
  select * into v from public.services where id = p_service and (active or p_from is not null);
  if not found then raise exception 'service_unavailable'; end if;
  if coalesce(trim(p_location), '') = '' then raise exception 'location_needed'; end if;
  if v.max_participants is null then p_participants := null;
  elsif p_participants is null or p_participants not between 1 and v.max_participants then raise exception 'bad_participants';
  end if;
  if p_any_time then
    if p_starts <= now() then raise exception 'slot_taken'; end if;
  else
    v_day := (p_starts at time zone s.timezone)::date;
    if not exists (select 1 from public.open_slots(p_service, v_day, v_day) x where x = p_starts) then raise exception 'slot_taken'; end if;
  end if;
  insert into public.bookings (client_id, service_id, starts_at, ends_at, busy, participants, location, requests, contact_phone, rescheduled_from)
  values (
    p_client, p_service, p_starts, p_starts + make_interval(mins => v.duration_minutes),
    tstzrange(p_starts, p_starts + make_interval(mins => v.duration_minutes + s.buffer_minutes)),
    p_participants, trim(p_location), trim(coalesce(p_requests, '')), trim(coalesce(p_phone, '')), p_from
  ) returning id into v_id;
  return v_id;
exception when exclusion_violation then raise exception 'slot_taken'; -- someone else got there first
end $$;

create function public.book_session(p_service text, p_starts_at timestamptz, p_location text, p_participants int default null, p_requests text default '', p_phone text default '')
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_client uuid := auth.uid();
begin
  if v_client is null then raise exception 'not_signed_in'; end if;
  if private.is_admin() then raise exception 'not_a_client'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_client::text, 0)); -- so two tabs cannot both slip under the limit
  if (select count(*) from public.bookings where client_id = v_client and status = 'confirmed' and starts_at > now())
     >= (select max_open_bookings from public.booking_settings) then raise exception 'too_many_bookings'; end if;
  return private.place_booking(v_client, p_service, p_starts_at, p_participants, p_location, p_requests, p_phone);
end $$;

-- Locks the booking and checks that the caller may still change it.
create function private.changeable_booking(p_id uuid) returns public.bookings
language plpgsql security definer set search_path = '' as $$
declare b public.bookings;
begin
  select * into b from public.bookings where id = p_id and (client_id = auth.uid() or private.is_admin()) for update;
  if not found then raise exception 'not_found'; end if;
  if b.status <> 'confirmed' then raise exception 'booking_closed'; end if;
  if not private.is_admin() and b.starts_at < now() + (select make_interval(hours => change_notice_hours) from public.booking_settings) then
    raise exception 'too_late';
  end if;
  return b;
end $$;

create function public.cancel_booking(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.changeable_booking(p_id);
  update public.bookings set status = 'cancelled' where id = p_id;
end $$;

create function public.reschedule_booking(p_id uuid, p_starts_at timestamptz) returns uuid
language plpgsql security definer set search_path = '' as $$
declare b public.bookings; v_new uuid;
begin
  b := private.changeable_booking(p_id);
  update public.bookings set status = 'rescheduled' where id = p_id;
  v_new := private.place_booking(b.client_id, b.service_id, p_starts_at, b.participants, b.location, b.requests, b.contact_phone, b.id, private.is_admin());
  update public.galleries set booking_id = v_new where booking_id = p_id;
  update public.conversations set booking_id = v_new where booking_id = p_id;
  return v_new;
end $$;

create function public.complete_booking(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not_allowed'; end if;
  update public.bookings set status = 'completed' where id = p_id and status = 'confirmed';
  if not found then raise exception 'booking_closed'; end if;
end $$;

create function private.on_booking_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_title text := (select title from public.services where id = new.service_id);
  v_when text := private.when_text(new.starts_at);
  v_mine text := '/portal/bookings?open=' || new.id;
  v_theirs text := '#/admin/bookings/' || new.id;
  v_name text := private.name_of(new.client_id);
  v_by_admin boolean := private.is_admin();
begin
  if tg_op = 'INSERT' then
    if new.rescheduled_from is null then
      perform private.notify(new.client_id, 'booking', 'Booking confirmed', v_title || ', ' || v_when, v_mine);
      perform private.notify_admins('booking', 'New booking from ' || v_name, v_title || ', ' || v_when, v_theirs);
    else
      perform private.notify(new.client_id, 'booking', 'Session moved', v_title || ' is now ' || v_when, v_mine);
      if not v_by_admin then perform private.notify_admins('booking', v_name || ' moved a session', v_title || ' is now ' || v_when, v_theirs); end if;
    end if;
  elsif new.status is distinct from old.status then
    if new.status = 'cancelled' then
      perform private.notify(new.client_id, 'booking', 'Booking cancelled', v_title || ', ' || v_when, v_mine);
      if not v_by_admin then perform private.notify_admins('booking', v_name || ' cancelled', v_title || ', ' || v_when, v_theirs); end if;
    elsif new.status = 'completed' then
      perform private.notify(new.client_id, 'booking', 'Session complete', 'Thank you. Your gallery will appear here when it is ready.', v_mine);
    end if;
  end if;
  return null;
end $$;
create trigger booking_notices after insert or update on public.bookings
  for each row execute function private.on_booking_change();

create function private.touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger touch before update on public.bookings for each row execute function private.touch();
create trigger touch before update on public.photo_selections for each row execute function private.touch();

/* ---------- Galleries ---------- */

create function private.on_gallery_publish() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status <> 'published') then
    if new.published_at is null then new.published_at := now(); end if;
    perform private.notify(new.client_id, 'gallery', 'Your gallery is ready', new.title, '/portal/galleries/' || new.id, true);
  end if;
  return new;
end $$;
create trigger gallery_publish before insert or update on public.galleries
  for each row execute function private.on_gallery_publish();

create function private.on_photos_added() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.galleries g set cover_photo_id = (select id from added a where a.gallery_id = g.id order by position, file_name limit 1)
  where g.cover_photo_id is null and g.id in (select gallery_id from added);
  perform private.notify(g.client_id, 'photos', 'New photos added', g.title, '/portal/galleries/' || g.id, true)
  from public.galleries g where g.status = 'published' and g.id in (select gallery_id from added);
  return null;
end $$;
create trigger photos_added after insert on public.photos
  referencing new table as added for each statement execute function private.on_photos_added();

create function private.on_photos_approved() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.notify(g.client_id, 'downloads', 'Photos ready to download', g.title, '/portal/downloads?gallery=' || g.id, true)
  from public.galleries g
  where g.status = 'published' and g.id in (
    select n.gallery_id from after_rows n join before_rows o using (id) where o.approved_at is null and n.approved_at is not null
  );
  return null;
end $$;
create trigger photos_approved after update on public.photos
  referencing old table as before_rows new table as after_rows for each statement execute function private.on_photos_approved();

/* ---------- Selections ---------- */

-- The caller's selection for a gallery they can open, locked. Made on first use.
create function private.my_draft(p_gallery uuid) returns public.photo_selections
language plpgsql security definer set search_path = '' as $$
declare s public.photo_selections;
begin
  perform 1 from public.galleries
  where id = p_gallery and client_id = auth.uid() and status = 'published' and (expires_on is null or expires_on >= private.today());
  if not found then raise exception 'not_found'; end if;
  insert into public.photo_selections (gallery_id, client_id) values (p_gallery, auth.uid()) on conflict (gallery_id) do nothing;
  select * into s from public.photo_selections where gallery_id = p_gallery for update;
  if s.status <> 'draft' then raise exception 'selection_locked'; end if;
  return s;
end $$;

create function public.set_selected(p_photo uuid, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.photo_selections; v_gallery uuid; v_limit int;
begin
  select gallery_id into v_gallery from public.photos where id = p_photo;
  if not found then raise exception 'not_found'; end if;
  s := private.my_draft(v_gallery);
  if not p_on then
    delete from public.selection_items where selection_id = s.id and photo_id = p_photo;
    return;
  end if;
  select selection_limit into v_limit from public.galleries where id = v_gallery;
  if (select count(*) from public.selection_items where selection_id = s.id and photo_id <> p_photo) >= v_limit then raise exception 'selection_full'; end if;
  insert into public.selection_items (selection_id, photo_id) values (s.id, p_photo) on conflict do nothing;
end $$;

create function public.set_selection_comment(p_photo uuid, p_comment text) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.photo_selections;
begin
  s := private.my_draft((select gallery_id from public.photos where id = p_photo));
  update public.selection_items set comment = trim(coalesce(p_comment, '')) where selection_id = s.id and photo_id = p_photo;
  if not found then raise exception 'not_found'; end if;
end $$;

create function public.submit_selection(p_gallery uuid, p_note text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare s public.photo_selections; g public.galleries; v_items jsonb; v_note text := trim(coalesce(p_note, ''));
begin
  s := private.my_draft(p_gallery);
  select * into g from public.galleries where id = p_gallery;
  select jsonb_agg(jsonb_build_object('photo_id', p.id, 'name', p.file_name, 'comment', i.comment) order by p.position, p.file_name) into v_items
  from public.selection_items i join public.photos p on p.id = i.photo_id where i.selection_id = s.id;
  if v_items is null then raise exception 'selection_empty'; end if;
  if jsonb_array_length(v_items) > g.selection_limit then raise exception 'selection_full'; end if;
  update public.photo_selections
  set status = 'submitted', note = v_note, submitted_at = now(),
      submissions = submissions || jsonb_build_array(jsonb_build_object('at', now(), 'note', v_note, 'photos', v_items))
  where id = s.id;
  perform private.notify_admins('selection', private.name_of(s.client_id) || ' submitted a selection',
    g.title || ', ' || jsonb_array_length(v_items) || ' photos', '#/admin/selections/' || s.id);
end $$;

create function private.on_selection_status() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_title text := (select title from public.galleries where id = new.gallery_id);
begin
  perform private.notify(new.client_id, 'selection',
    case new.status
      when 'in_review' then 'Your selection is being reviewed'
      when 'approved' then 'Your selection is approved'
      when 'completed' then 'Your selection is finished'
      else 'Your selection is open again'
    end, v_title, '/portal/galleries/' || new.gallery_id);
  return null;
end $$;
create trigger selection_status after update on public.photo_selections
  for each row when (new.status is distinct from old.status and new.status <> 'submitted') execute function private.on_selection_status();

-- Two days before a selection is due.
create function private.remind_deadlines() returns void
language sql security definer set search_path = '' as $$
  select private.notify(g.client_id, 'deadline', 'Choose your photos soon', g.title || ', by ' || to_char(g.select_by, 'FMMonth FMDD'), '/portal/galleries/' || g.id, true)
  from public.galleries g left join public.photo_selections s on s.gallery_id = g.id
  where g.status = 'published' and g.select_by = private.today() + 2 and coalesce(s.status, 'draft') = 'draft';
$$;
create extension if not exists pg_cron;
select cron.schedule('selection-deadlines', '0 14 * * *', 'select private.remind_deadlines()');
select cron.schedule('old-download-tickets', '30 8 * * *', $$delete from public.download_tickets where expires_at < now() - interval '1 day'$$);

/* ---------- Messages ---------- */

create function private.add_message(p_conversation uuid, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_admin boolean := private.is_admin(); c public.conversations; v_body text := trim(coalesce(p_body, ''));
begin
  if v_body = '' then raise exception 'empty_message'; end if;
  insert into public.messages (conversation_id, sender_id, from_admin, body) values (p_conversation, auth.uid(), v_admin, v_body);
  update public.conversations
  set last_message = left(v_body, 140), last_message_at = now(), last_from_admin = v_admin,
      admin_read_at = case when v_admin then now() else admin_read_at end,
      client_read_at = case when v_admin then client_read_at else now() end
  where id = p_conversation returning * into c;
  if v_admin then
    perform private.notify(c.client_id, 'message', 'New message from HK Photo Lounge', left(v_body, 140), '/portal/messages?open=' || c.id, true);
  else
    perform private.notify_admins('message', 'Message from ' || private.name_of(c.client_id), left(v_body, 140), '#/admin/messages/' || c.id, true);
  end if;
end $$;

-- Clients start their own. The photographer passes p_client.
create function public.start_conversation(p_subject text, p_body text, p_booking uuid default null, p_client uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_client uuid := case when private.is_admin() then p_client else auth.uid() end; v_id uuid;
begin
  if v_client is null then raise exception 'not_signed_in'; end if;
  if p_booking is not null and not exists (select 1 from public.bookings where id = p_booking and client_id = v_client) then raise exception 'not_found'; end if;
  if coalesce(trim(p_subject), '') = '' then raise exception 'empty_message'; end if;
  insert into public.conversations (client_id, booking_id, subject) values (v_client, p_booking, trim(p_subject)) returning id into v_id;
  perform private.add_message(v_id, p_body);
  return v_id;
end $$;

create function public.send_message(p_conversation uuid, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.conversations where id = p_conversation and (client_id = auth.uid() or private.is_admin())) then raise exception 'not_found'; end if;
  perform private.add_message(p_conversation, p_body);
end $$;

create function public.read_conversation(p_conversation uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_admin boolean := private.is_admin();
begin
  update public.conversations
  set admin_read_at = case when v_admin then now() else admin_read_at end,
      client_read_at = case when v_admin then client_read_at else now() end
  where id = p_conversation and (client_id = auth.uid() or v_admin);
  update public.notifications set read_at = now()
  where user_id = auth.uid() and kind = 'message' and read_at is null and link like '%' || p_conversation::text;
end $$;

/* ---------- Downloads ---------- */

create function private.downloadable(p_client uuid) returns setof public.photos
language sql stable security definer set search_path = '' as $$
  select p.* from public.photos p join public.galleries g on g.id = p.gallery_id
  where g.client_id = p_client and g.status = 'published' and (g.expires_on is null or g.expires_on >= private.today()) and p.approved_at is not null;
$$;

-- Checks and logs one download. The app then asks Storage for a one-minute link, and Storage checks again.
create function public.request_download(p_photo uuid, p_version text) returns table (bucket text, path text, name text)
language plpgsql security definer set search_path = '' as $$
declare p public.photos;
begin
  select * into p from private.downloadable(auth.uid()) d where d.id = p_photo;
  if not found then raise exception 'not_ready'; end if;
  insert into public.download_logs (client_id, gallery_id, photo_id, name, version) values (auth.uid(), p.gallery_id, p.id, p.file_name, p_version);
  return query select
    case p_version when 'full' then 'originals' else 'previews' end,
    case p_version when 'full' then p.original_path else p.preview_path end,
    case p_version when 'full' then p.file_name else regexp_replace(p.file_name, '\.[^.]+$', '') || '-web.jpg' end;
end $$;

create function public.request_zip(p_gallery uuid, p_version text, p_album uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_ids uuid[]; v_bytes bigint; v_name text; v_id uuid;
begin
  select array_agg(d.id order by d.position, d.file_name), sum(d.bytes) into v_ids, v_bytes
  from private.downloadable(auth.uid()) d where d.gallery_id = p_gallery and (p_album is null or d.album_id = p_album);
  if v_ids is null then raise exception 'not_ready'; end if;
  -- Edge Functions have a time limit. Past this size, download by album or one by one.
  if p_version = 'full' and v_bytes > 1000000000 or cardinality(v_ids) > 1000 then raise exception 'zip_too_big'; end if;
  select g.title || coalesce(', ' || a.title, '') into v_name
  from public.galleries g left join public.albums a on a.id = p_album and a.gallery_id = g.id where g.id = p_gallery;
  insert into public.download_tickets (client_id, photo_ids, version, name) values (auth.uid(), v_ids, p_version, v_name) returning id into v_id;
  insert into public.download_logs (client_id, gallery_id, name, version, photos) values (auth.uid(), p_gallery, v_name || ' (ZIP)', p_version, cardinality(v_ids));
  return v_id;
end $$;

-- Service role only. A ticket works once, and access is checked again when it is used.
create function public.redeem_ticket(p_id uuid) returns table (zip_name text, version text, file_name text, path text)
language plpgsql security definer set search_path = '' as $$
declare t public.download_tickets;
begin
  update public.download_tickets set used_at = now() where id = p_id and used_at is null and expires_at > now() returning * into t;
  if not found then return; end if;
  return query select t.name, t.version, d.file_name, case t.version when 'full' then d.original_path else d.preview_path end
  from private.downloadable(t.client_id) d where d.id = any (t.photo_ids) order by d.position, d.file_name;
end $$;
