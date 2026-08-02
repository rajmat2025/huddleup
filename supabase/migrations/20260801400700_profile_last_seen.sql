-- Coarse member presence for shared Circles.
-- Circle-mates already read profiles via profiles_select_circle_mates.

alter table public.profiles
  add column last_seen_at timestamptz;

comment on column public.profiles.last_seen_at is
  'Updated by the member''s client while the app is active. Visible to circle-mates only.';

create index profiles_last_seen_idx
  on public.profiles (last_seen_at desc nulls last)
  where last_seen_at is not null;
