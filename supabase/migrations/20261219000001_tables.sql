-- Client portal tables. Who may read or write what is in 20261219000003_security.sql.

create table public.user_roles (
  user_id uuid primary key references auth.users on delete cascade,
  role text not null default 'client' check (role in ('client', 'admin'))
);

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '' check (length(full_name) <= 120),
  email text not null default '',
  phone text not null default '' check (phone ~ '^[-+(). 0-9]{0,20}$'),
  avatar_path text check (avatar_path like id::text || '/%'),
  email_bookings boolean not null default true,
  email_galleries boolean not null default true,
  email_messages boolean not null default true,
  created_at timestamptz not null default now()
);

-- Ids match src/data/services.ts, which holds the words and pictures.
create table public.services (
  id text primary key,
  title text not null,
  duration_minutes int not null check (duration_minutes between 15 and 1440),
  max_participants int check (max_participants > 0), -- null: do not ask
  selection_limit int check (selection_limit > 0),   -- null: no limit; copied onto new galleries
  position int not null default 0,
  active boolean not null default true
);

-- One row of booking rules.
create table public.booking_settings (
  id boolean primary key default true check (id),
  timezone text not null default 'America/Toronto',
  slot_minutes int not null default 60 check (slot_minutes between 15 and 480),
  buffer_minutes int not null default 30 check (buffer_minutes between 0 and 480),
  min_notice_hours int not null default 48 check (min_notice_hours between 0 and 2160),
  max_days_ahead int not null default 180 check (max_days_ahead between 1 and 730),
  change_notice_hours int not null default 48 check (change_notice_hours between 0 and 2160),
  max_open_bookings int not null default 3 check (max_open_bookings between 1 and 50)
);

create table public.availability (
  id bigint generated always as identity primary key,
  weekday smallint not null check (weekday between 0 and 6), -- 0 is Sunday
  starts time not null,
  ends time not null,
  check (ends > starts)
);

create table public.days_off (
  day date primary key,
  reason text not null default '' check (length(reason) <= 120)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles on delete cascade,
  service_id text not null references public.services,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  busy tstzrange not null, -- the session plus the travel gap after it
  status text not null default 'confirmed' check (status in ('confirmed', 'completed', 'cancelled', 'rescheduled')),
  participants int,
  location text not null check (length(location) between 1 and 200),
  requests text not null default '' check (length(requests) <= 2000),
  contact_phone text not null default '' check (contact_phone ~ '^[-+(). 0-9]{0,20}$'),
  -- Moving a session marks the old row 'rescheduled' and adds a new one, so the history stays.
  rescheduled_from uuid references public.bookings on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  -- One photographer: no two confirmed sessions may overlap, however many people press Confirm at once.
  constraint bookings_no_overlap exclude using gist (busy with &&) where (status = 'confirmed')
);
create index on public.bookings (client_id, starts_at);
create index on public.bookings (service_id);
create index on public.bookings (rescheduled_from);

create table public.galleries (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles on delete cascade,
  booking_id uuid references public.bookings on delete set null,
  service_id text references public.services,
  title text not null check (length(title) between 1 and 120),
  description text not null default '' check (length(description) <= 2000),
  shoot_date date,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  expires_on date, -- last day the photos can be opened
  select_by date,
  selection_limit int check (selection_limit > 0),
  cover_photo_id uuid,
  created_at timestamptz not null default now()
);
create index on public.galleries (client_id);
create index on public.galleries (booking_id);
create index on public.galleries (service_id);
create index on public.galleries (cover_photo_id);

create table public.albums (
  id uuid primary key default gen_random_uuid(),
  gallery_id uuid not null references public.galleries on delete cascade,
  title text not null check (length(title) between 1 and 120),
  description text not null default '' check (length(description) <= 1000),
  cover_photo_id uuid,
  position int not null default 0,
  unique (id, gallery_id)
);
create index on public.albums (gallery_id);
create index on public.albums (cover_photo_id);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  gallery_id uuid not null references public.galleries on delete cascade,
  album_id uuid,
  file_name text not null check (length(file_name) between 1 and 200),
  width int not null check (width > 0),
  height int not null check (height > 0),
  bytes bigint not null check (bytes > 0),
  thumb_path text not null unique,
  preview_path text not null unique,
  original_path text not null unique,
  meta jsonb not null default '{}', -- camera, lens, exposure, taken
  position int not null default 0,
  approved_at timestamptz, -- set by the photographer; downloads stay shut until then
  created_at timestamptz not null default now(),
  -- An album can only hold photos from its own gallery.
  foreign key (album_id, gallery_id) references public.albums (id, gallery_id) on delete set null (album_id)
);
create index on public.photos (gallery_id, position);
create index on public.photos (album_id, gallery_id);

alter table public.galleries add foreign key (cover_photo_id) references public.photos on delete set null;
alter table public.albums add foreign key (cover_photo_id) references public.photos on delete set null;

create table public.photo_favourites (
  client_id uuid not null default auth.uid() references public.profiles on delete cascade,
  photo_id uuid not null references public.photos on delete cascade,
  created_at timestamptz not null default now(),
  primary key (client_id, photo_id)
);
create index on public.photo_favourites (photo_id);

create table public.photo_selections (
  id uuid primary key default gen_random_uuid(),
  gallery_id uuid not null unique references public.galleries on delete cascade,
  client_id uuid not null references public.profiles on delete cascade,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'in_review', 'approved', 'completed')),
  note text not null default '' check (length(note) <= 2000),
  submitted_at timestamptz,
  -- One entry per submission, with file names and comments, so the record survives reopening and deleted photos.
  submissions jsonb not null default '[]',
  updated_at timestamptz not null default now()
);
create index on public.photo_selections (client_id);

create table public.selection_items (
  selection_id uuid not null references public.photo_selections on delete cascade,
  photo_id uuid not null references public.photos on delete cascade,
  comment text not null default '' check (length(comment) <= 500),
  created_at timestamptz not null default now(),
  primary key (selection_id, photo_id)
);
create index on public.selection_items (photo_id);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles on delete cascade,
  booking_id uuid references public.bookings on delete set null,
  subject text not null check (length(subject) between 1 and 120),
  last_message text not null default '',
  last_message_at timestamptz not null default now(),
  last_from_admin boolean not null default false,
  client_read_at timestamptz not null default now(),
  admin_read_at timestamptz not null default 'epoch',
  created_at timestamptz not null default now()
);
create index on public.conversations (client_id, last_message_at desc);
create index on public.conversations (booking_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations on delete cascade,
  sender_id uuid references auth.users on delete set null,
  from_admin boolean not null,
  body text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index on public.messages (conversation_id, created_at);
create index on public.messages (sender_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('booking', 'gallery', 'photos', 'downloads', 'selection', 'deadline', 'message')),
  title text not null,
  body text not null default '',
  link text not null,
  read_at timestamptz,
  emailed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.notifications (user_id, created_at desc);

create table public.download_logs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles on delete cascade,
  gallery_id uuid references public.galleries on delete set null,
  photo_id uuid references public.photos on delete set null,
  name text not null,
  version text not null check (version in ('web', 'full')),
  photos int not null default 1,
  created_at timestamptz not null default now()
);
create index on public.download_logs (client_id, created_at desc);
create index on public.download_logs (gallery_id);
create index on public.download_logs (photo_id);

-- Single-use passes for ZIP downloads. Only the download-zip function can read them.
create table public.download_tickets (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles on delete cascade,
  photo_ids uuid[] not null,
  version text not null check (version in ('web', 'full')),
  name text not null,
  expires_at timestamptz not null default now() + interval '2 minutes',
  used_at timestamptz
);
create index on public.download_tickets (client_id);
