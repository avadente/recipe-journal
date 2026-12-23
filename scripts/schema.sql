-- Ratings: one row per (user, recipe), three axes.
create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id text not null,
  taste smallint not null check (taste between 1 and 5),
  ease smallint not null check (ease between 1 and 5),
  overall smallint not null check (overall between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, recipe_id)
);

alter table public.ratings enable row level security;

drop policy if exists "ratings are publicly readable" on public.ratings;
create policy "ratings are publicly readable"
  on public.ratings for select
  to anon, authenticated
  using (true);

drop policy if exists "users manage their own ratings" on public.ratings;
create policy "users manage their own ratings"
  on public.ratings for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Personal notes on a tried recipe. Kept out of `ratings` (which is publicly
-- readable for the aggregate star display) since notes are private — only
-- the author can read or write their own.
create table if not exists public.rating_notes (
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id text not null,
  notes text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

alter table public.rating_notes enable row level security;

drop policy if exists "users manage their own notes" on public.rating_notes;
create policy "users manage their own notes"
  on public.rating_notes for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Bot-generated recipes, private to the user they were made for, gated by
-- Ava's review before the user themselves can see them.
create table if not exists public.generated_recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null,
  recipe jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

alter table public.generated_recipes enable row level security;

drop policy if exists "users read their own approved generated recipes" on public.generated_recipes;
create policy "users read their own approved generated recipes"
  on public.generated_recipes for select
  to authenticated
  using (auth.uid() = user_id and status = 'approved');

-- No insert/update policies for anon/authenticated: only the server-side
-- service-role key (which bypasses RLS) writes these rows, via the
-- recommendation and admin-review API routes.

-- Username -> user_id, so a user can sign in with a username instead of their
-- email. Kept as its own table (not auth.users, which isn't exposed to the
-- API) with no public select policy — the username->email lookup needed at
-- sign-in time runs server-side with the service-role key, so it never needs
-- to be publicly queryable. username_lower + a unique constraint on it is
-- what actually enforces one-username-per-person, case-insensitively.
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  username_lower text generated always as (lower(username)) stored,
  updated_at timestamptz not null default now(),
  constraint profiles_username_lower_key unique (username_lower)
);

alter table public.profiles enable row level security;

drop policy if exists "users manage their own profile" on public.profiles;
create policy "users manage their own profile"
  on public.profiles for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- "Save for later" bookmarks — lighter-weight than a rating, and private to
-- each user (unlike `ratings`, which is public for the aggregate star display).
create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

alter table public.favorites enable row level security;

drop policy if exists "users manage their own favorites" on public.favorites;
create policy "users manage their own favorites"
  on public.favorites for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- A standing weekly meal plan (Monday..Sunday, not tied to a calendar date —
-- it's a rotating week the user reuses), used to auto-build a shopping list.
create table if not exists public.meal_plan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id text not null,
  day_label text not null check (day_label in ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday')),
  created_at timestamptz not null default now(),
  unique (user_id, recipe_id, day_label)
);

alter table public.meal_plan enable row level security;

drop policy if exists "users manage their own meal plan" on public.meal_plan;
create policy "users manage their own meal plan"
  on public.meal_plan for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- "I made this" photo submissions. The bucket is public (anyone with a file's
-- URL can view it — fine for harmless cooking photos) but every write to it
-- goes through the service-role key via an API route, so publishing to the
-- site is still gated on Ava approving the `recipe_photos` row below.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recipe-photos', 'recipe-photos', true, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create table if not exists public.recipe_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id text not null,
  storage_path text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

alter table public.recipe_photos enable row level security;

drop policy if exists "approved photos are publicly readable" on public.recipe_photos;
create policy "approved photos are publicly readable"
  on public.recipe_photos for select
  to anon, authenticated
  using (status = 'approved');

drop policy if exists "users read their own photo submissions" on public.recipe_photos;
create policy "users read their own photo submissions"
  on public.recipe_photos for select
  to authenticated
  using (auth.uid() = user_id);

-- No insert/update policies for anon/authenticated: submissions and review
-- decisions both go through API routes using the service-role key, the same
-- pattern as `generated_recipes`.

create index if not exists recipe_photos_recipe_id_idx on public.recipe_photos (recipe_id);
create index if not exists recipe_photos_status_idx on public.recipe_photos (status);

create index if not exists ratings_recipe_id_idx on public.ratings (recipe_id);
create index if not exists generated_recipes_user_id_idx on public.generated_recipes (user_id);
create index if not exists generated_recipes_status_idx on public.generated_recipes (status);
