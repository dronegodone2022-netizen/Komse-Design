-- Run this migration after the initial KOMSE Supabase schema.

alter table public.products
  add column if not exists product_data jsonb;

drop policy if exists "Anyone can view products" on public.products;
create policy "Anyone can view products"
on public.products for select
using (true);

alter table public.orders
  add column if not exists items_count integer not null default 0,
  add column if not exists items_summary text not null default '',
  add column if not exists email_sent_at timestamptz,
  add column if not exists order_id text,
  add column if not exists items_data jsonb not null default '[]'::jsonb;

create table if not exists public.user_carts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  updated_at timestamptz not null default now()
);

alter table public.user_carts enable row level security;

drop policy if exists "Users can manage their own carts" on public.user_carts;
create policy "Users can manage their own carts"
on public.user_carts for all to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

grant select, insert, update, delete on public.user_carts to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'custom-artwork',
  'custom-artwork',
  false,
  1048576,
  array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  category text not null,
  action text not null,
  details text not null,
  actor_name text not null,
  actor_email text,
  badge_text text not null,
  badge_style text not null,
  target_id text
);

alter table public.activity_logs enable row level security;

drop policy if exists "Admins can view activity logs" on public.activity_logs;
create policy "Admins can view activity logs"
on public.activity_logs for select
using (exists (
  select 1 from public.profiles
  where profiles.id = auth.uid()
    and profiles.role = 'Admin'
    and profiles.status = 'Active'
));

drop policy if exists "Admins can create activity logs" on public.activity_logs;
create policy "Admins can create activity logs"
on public.activity_logs for insert
with check (exists (
  select 1 from public.profiles
  where profiles.id = auth.uid()
    and profiles.role = 'Admin'
    and profiles.status = 'Active'
));

update public.orders
set order_id = concat('KOMSE-', upper(substr(replace(stripe_session_id, 'cs_', ''), 1, 8)))
where order_id is null;

-- Keep customer shipping and contact details in the profile row.
alter table public.profiles
  add column if not exists phone text,
  add column if not exists address text,
  add column if not exists postal_code text,
  add column if not exists city text,
  add column if not exists country text;

-- Create profiles securely during signup, including when email confirmation is enabled.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, role, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    'Customer',
    'Active'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Prevent duplicate profile identities, regardless of letter case or extra spaces.
create unique index if not exists profiles_email_unique_ci
on public.profiles (lower(trim(email)));

create unique index if not exists profiles_name_unique_ci
on public.profiles (lower(regexp_replace(trim(name), E'\\s+', ' ', 'g')));

create or replace function public.check_registration_availability(requested_email text, requested_name text)
returns json
language sql
security definer
set search_path = public
as $$
  select json_build_object(
    'email_taken', exists (
      select 1 from public.profiles
      where lower(trim(email)) = lower(trim(requested_email))
    ),
    'name_taken', exists (
      select 1 from public.profiles
      where lower(regexp_replace(trim(name), E'\\s+', ' ', 'g')) = lower(regexp_replace(trim(requested_name), E'\\s+', ' ', 'g'))
    )
  );
$$;

revoke all on function public.check_registration_availability(text, text) from public;
grant execute on function public.check_registration_availability(text, text) to anon, authenticated;

-- Keep customer order access limited to the authenticated owner.
-- Orders are only created server-side (Stripe webhook, service role), so customers
-- must not be able to insert their own rows with arbitrary status or totals.
drop policy if exists "Users can create their own orders" on public.orders;

drop policy if exists "Users can delete their own orders" on public.orders;
create policy "Users can delete their own orders"
on public.orders for delete
using (auth.uid() = user_id);

drop policy if exists "Users can view their own orders" on public.orders;
create policy "Users can view their own orders"
on public.orders for select
using (auth.uid() = user_id);

drop policy if exists "Users can create their own profile" on public.profiles;
create policy "Users can create their own profile"
on public.profiles for insert
with check (auth.uid() = id);

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
on public.profiles for select
using (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
on public.profiles for update
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "Users can create reproduction requests" on public.reproduction_requests;
create policy "Users can create reproduction requests"
on public.reproduction_requests for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can view their reproduction requests" on public.reproduction_requests;
create policy "Users can view their reproduction requests"
on public.reproduction_requests for select
using (auth.uid() = user_id);

drop policy if exists "Users can update their reproduction requests" on public.reproduction_requests;
create policy "Users can update their reproduction requests"
on public.reproduction_requests for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can delete their reproduction requests" on public.reproduction_requests;
create policy "Users can delete their reproduction requests"
on public.reproduction_requests for delete
using (auth.uid() = user_id);

-- Admin access is controlled by the role stored on the user's profile.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'Admin'
      and profiles.status = 'Active'
  );
$$;

drop policy if exists "Admins can read custom artwork" on storage.objects;
create policy "Admins can read custom artwork"
on storage.objects for select
using (bucket_id = 'custom-artwork' and public.is_admin());

drop policy if exists "Admins can manage all profiles" on public.profiles;
create policy "Admins can manage all profiles"
on public.profiles for all
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Admins can manage all products" on public.products;
create policy "Admins can manage all products"
on public.products for all
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Admins can manage all orders" on public.orders;
create policy "Admins can manage all orders"
on public.orders for all
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Admins can manage all order items" on public.order_items;
create policy "Admins can manage all order items"
on public.order_items for all
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Admins can manage all reproduction requests" on public.reproduction_requests;
create policy "Admins can manage all reproduction requests"
on public.reproduction_requests for all
using (public.is_admin())
with check (public.is_admin());

-- Private avatar bucket policies. Files are stored under the authenticated user's ID.
drop policy if exists "Users can upload their avatar" on storage.objects;
create policy "Users can upload their avatar"
on storage.objects for insert
with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Users can update their avatar" on storage.objects;
create policy "Users can update their avatar"
on storage.objects for update
using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Users can delete their avatar" on storage.objects;
create policy "Users can delete their avatar"
on storage.objects for delete
using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Users can read their avatar" on storage.objects;
create policy "Users can read their avatar"
on storage.objects for select
using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

-- Stream order changes to customers (used by the realtime subscription in App.tsx).
-- Full replica identity lets delete events include order_id.
alter table public.orders replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
end $$;

-- Customers may edit their own profile, but only admins (or the service role) may change role/status.
-- Without this, "Users can update their own profile" lets a customer promote themselves to Admin.
create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Service role, SQL editor and the signup trigger run without an end-user session.
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.role := 'Customer';
    new.status := 'Active';
  else
    new.role := old.role;
    new.status := old.status;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_privileges on public.profiles;
create trigger protect_profile_privileges
  before insert or update on public.profiles
  for each row execute procedure public.protect_profile_privileges();
