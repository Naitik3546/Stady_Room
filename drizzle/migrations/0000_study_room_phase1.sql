-- ============ helpers ============
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ============ profiles ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Signed-in users can read profiles" on public.profiles
  for select to authenticated using (true);
create policy "Users update their own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ============ user_settings ============
create table public.user_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  theme text not null default 'glass',
  bg_blur integer not null default 0 check (bg_blur between 0 and 40),
  bg_brightness integer not null default 100 check (bg_brightness between 20 and 150),
  overlay_opacity integer not null default 0 check (overlay_opacity between 0 and 100),
  default_music_category text not null default 'calm',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.user_settings to authenticated;
grant all on public.user_settings to service_role;
alter table public.user_settings enable row level security;
create policy "Users read their own settings" on public.user_settings
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users create their own settings" on public.user_settings
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users update their own settings" on public.user_settings
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create trigger user_settings_updated_at before update on public.user_settings
  for each row execute function public.set_updated_at();

-- ============ signup trigger ============
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  wanted text := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
  fallback text := 'user_' || substr(replace(new.id::text, '-', ''), 1, 12);
begin
  if wanted !~ '^[a-z0-9_]{3,20}$'
     or exists (select 1 from public.profiles p where p.username = wanted) then
    wanted := fallback;
  end if;
  begin
    insert into public.profiles (id, username) values (new.id, wanted);
  exception when unique_violation then
    insert into public.profiles (id, username) values (new.id, fallback)
    on conflict (id) do nothing;
  end;
  insert into public.user_settings (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Lets the sign-up form say whether a username is free (usernames are public handles).
create or replace function public.username_available(candidate text)
returns boolean language sql stable security definer set search_path = '' as $$
  select lower(candidate) ~ '^[a-z0-9_]{3,20}$'
     and not exists (select 1 from public.profiles p where p.username = lower(candidate));
$$;
revoke execute on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated, service_role;

-- ============ artworks ============
create table public.artworks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist text not null,
  year_label text not null,
  country text not null,
  movement text not null,
  category text not null check (category in (
    'indian_classical','japanese_traditional','chinese_landscape',
    'european_renaissance','impressionism','romanticism','american_landscape')),
  image_url text not null,
  created_at timestamptz not null default now()
);
create index artworks_category_idx on public.artworks (category, title);
grant select on public.artworks to anon, authenticated;
grant all on public.artworks to service_role;
alter table public.artworks enable row level security;
create policy "Anyone can read artworks" on public.artworks
  for select to anon, authenticated using (true);

create table public.artwork_favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  artwork_id uuid not null references public.artworks(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, artwork_id)
);
create index artwork_favorites_artwork_idx on public.artwork_favorites (artwork_id);
grant select, insert, delete on public.artwork_favorites to authenticated;
grant all on public.artwork_favorites to service_role;
alter table public.artwork_favorites enable row level security;
create policy "Users read their artwork favourites" on public.artwork_favorites
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users add their artwork favourites" on public.artwork_favorites
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users remove their artwork favourites" on public.artwork_favorites
  for delete to authenticated using (user_id = (select auth.uid()));

-- ============ friendships ============
create type public.friendship_status as enum ('pending', 'accepted', 'rejected', 'blocked');

create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status public.friendship_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint friendships_not_self check (requester_id <> addressee_id)
);
create unique index friendships_pair_idx on public.friendships
  (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_requester_idx on public.friendships (requester_id, status);
create index friendships_addressee_idx on public.friendships (addressee_id, status);
grant select, insert, update, delete on public.friendships to authenticated;
grant all on public.friendships to service_role;
alter table public.friendships enable row level security;

create policy "Participants read their friendships" on public.friendships
  for select to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));
-- A new row is either a request or a block, always created by the requester.
create policy "Users send requests or block" on public.friendships
  for insert to authenticated
  with check (requester_id = (select auth.uid()) and status in ('pending', 'blocked'));
create policy "Addressee answers a pending request" on public.friendships
  for update to authenticated
  using (addressee_id = (select auth.uid()) and status = 'pending')
  with check (addressee_id = (select auth.uid()) and status in ('accepted', 'rejected'));
-- Pending/accepted: either side can cancel or unfriend. Rejected: only the person who
-- rejected can clear it. Blocked: only the blocker (always the requester) can lift it.
create policy "Participants remove friendships" on public.friendships
  for delete to authenticated
  using (
    (status in ('pending', 'accepted') and (select auth.uid()) in (requester_id, addressee_id))
    or (status = 'rejected' and addressee_id = (select auth.uid()))
    or (status = 'blocked' and requester_id = (select auth.uid()))
  );

create or replace function public.friendships_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.requester_id <> old.requester_id or new.addressee_id <> old.addressee_id then
    raise exception 'Friendship participants cannot change';
  end if;
  if new.status <> old.status and auth.uid() is not null then
    if old.status <> 'pending'
       or new.status not in ('accepted', 'rejected')
       or auth.uid() <> old.addressee_id then
      raise exception 'Only the addressee can accept or reject a pending request';
    end if;
  end if;
  new.updated_at = now();
  return new;
end $$;
create trigger friendships_guard before update on public.friendships
  for each row execute function public.friendships_guard();

alter publication supabase_realtime add table public.friendships;

-- ============ tracks ============
create table public.tracks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete cascade,
  title text not null,
  artist text not null default '',
  category text not null check (category in ('calm', 'ncs', 'indian_classics', 'personal')),
  source text not null check (source in ('synth', 'file')),
  synth_key text,
  storage_path text,
  created_at timestamptz not null default now(),
  constraint tracks_source_shape check (
    (source = 'synth' and synth_key is not null and owner_id is null)
    or (source = 'file' and storage_path is not null))
);
create index tracks_owner_idx on public.tracks (owner_id, created_at desc);
grant select on public.tracks to anon;
grant select, insert, delete on public.tracks to authenticated;
grant all on public.tracks to service_role;
alter table public.tracks enable row level security;
create policy "Anyone can read built-in tracks" on public.tracks
  for select to anon using (owner_id is null);
create policy "Users read built-in and their own tracks" on public.tracks
  for select to authenticated using (owner_id is null or owner_id = (select auth.uid()));
create policy "Users add personal tracks" on public.tracks
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and category = 'personal' and source = 'file');
create policy "Users delete their personal tracks" on public.tracks
  for delete to authenticated using (owner_id = (select auth.uid()));

create table public.track_favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  track_id uuid not null references public.tracks(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, track_id)
);
create index track_favorites_track_idx on public.track_favorites (track_id);
grant select, insert, delete on public.track_favorites to authenticated;
grant all on public.track_favorites to service_role;
alter table public.track_favorites enable row level security;
create policy "Users read their track favourites" on public.track_favorites
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users add their track favourites" on public.track_favorites
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users remove their track favourites" on public.track_favorites
  for delete to authenticated using (user_id = (select auth.uid()));

insert into public.tracks (id, title, artist, category, source, synth_key) values
  ('a0000000-0000-4000-8000-000000000001', 'Lo-fi Rain Study', 'Study Room', 'calm', 'synth', 'lofi-rain'),
  ('a0000000-0000-4000-8000-000000000002', 'Soft Rain', 'Study Room', 'calm', 'synth', 'soft-rain'),
  ('a0000000-0000-4000-8000-000000000003', 'Ocean Waves', 'Study Room', 'calm', 'synth', 'ocean-waves'),
  ('a0000000-0000-4000-8000-000000000004', 'Forest Morning', 'Study Room', 'calm', 'synth', 'forest-morning'),
  ('a0000000-0000-4000-8000-000000000005', 'Quiet Piano', 'Study Room', 'calm', 'synth', 'quiet-piano');

-- ============ notes ============
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  space text not null default 'student' check (space in ('student', 'business')),
  title text not null check (char_length(title) between 1 and 120),
  body text not null default '' check (char_length(body) <= 20000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index notes_user_idx on public.notes (user_id, updated_at desc);
grant select, insert, update, delete on public.notes to authenticated;
grant all on public.notes to service_role;
alter table public.notes enable row level security;
create policy "Users read their notes" on public.notes
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users create their notes" on public.notes
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users update their notes" on public.notes
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users delete their notes" on public.notes
  for delete to authenticated using (user_id = (select auth.uid()));
create trigger notes_updated_at before update on public.notes
  for each row execute function public.set_updated_at();

-- ============ storage: avatars (signed-in read, own-folder write) ============
create policy "Signed-in users view avatars" on storage.objects
  for select to authenticated using (bucket_id = 'avatars');
create policy "Users upload avatars to their folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users replace avatars in their folder" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete avatars in their folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ============ storage: personal-tracks (owner only) ============
create policy "Users read their own music files" on storage.objects
  for select to authenticated
  using (bucket_id = 'personal-tracks' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users upload music to their folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'personal-tracks' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete their own music files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'personal-tracks' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ============ realtime presence on private channels presence:<user_id> ============
-- Listen: the owner and their accepted friends. Publish/track: the owner only.
-- Guarded so the migration still applies where Realtime Authorization is unavailable.
do $$
begin
  if to_regclass('realtime.messages') is not null
     and exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'realtime' and p.proname = 'topic') then
    execute $p$
      create policy "Owner and accepted friends listen to presence" on realtime.messages
        for select to authenticated
        using (
          realtime.topic() = 'presence:' || (select auth.uid())::text
          or exists (
            select 1 from public.friendships f
            where f.status = 'accepted'
              and (
                (f.requester_id = (select auth.uid()) and 'presence:' || f.addressee_id::text = realtime.topic())
                or (f.addressee_id = (select auth.uid()) and 'presence:' || f.requester_id::text = realtime.topic())
              )
          )
        )
    $p$;
    execute $p$
      create policy "Owner publishes own presence" on realtime.messages
        for insert to authenticated
        with check (realtime.topic() = 'presence:' || (select auth.uid())::text)
    $p$;
  else
    raise notice 'Realtime Authorization unavailable; presence policies skipped';
  end if;
exception when others then
  raise notice 'Presence policies skipped: %', sqlerrm;
end $$;
