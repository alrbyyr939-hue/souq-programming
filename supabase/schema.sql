-- Programming Market database schema for Supabase (PostgreSQL)
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'client' check (role in ('client','seller','admin')),
  bio text default '',
  avatar_url text,
  country text,
  created_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  category text not null,
  description text not null,
  price numeric(12,2) not null check (price > 0),
  delivery_days integer not null default 3 check (delivery_days > 0),
  status text not null default 'active' check (status in ('draft','active','paused','rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id),
  buyer_id uuid not null references public.profiles(id),
  seller_id uuid not null references public.profiles(id),
  price numeric(12,2) not null check (price > 0),
  commission_rate numeric(5,2) not null default 10 check (commission_rate >= 0 and commission_rate <= 50),
  status text not null default 'pending' check (status in ('pending','accepted','in_progress','delivered','completed','cancelled','disputed')),
  requirements text not null,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id),
  seller_id uuid not null references public.profiles(id),
  rating integer not null check (rating between 1 and 5),
  comment text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  sender_id uuid not null references public.profiles(id),
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);

create index if not exists services_category_status_idx on public.services(category,status);
create index if not exists services_seller_idx on public.services(seller_id);
create index if not exists orders_buyer_idx on public.orders(buyer_id);
create index if not exists orders_seller_idx on public.orders(seller_id);
create index if not exists messages_order_idx on public.messages(order_id,created_at);

-- Automatically create a profile after signup. Role is restricted to client/seller.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''),
    case when new.raw_user_meta_data->>'role' = 'seller' then 'seller' else 'client' end)
  on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.orders enable row level security;
alter table public.reviews enable row level security;
alter table public.messages enable row level security;

create policy "Profiles are publicly readable" on public.profiles for select using (true);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id and role in ('client','seller'));
create policy "Services are publicly readable when active" on public.services for select using (status = 'active' or seller_id = auth.uid());
create policy "Sellers create own services" on public.services for insert with check (seller_id = auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='seller'));
create policy "Sellers update own services" on public.services for update using (seller_id = auth.uid()) with check (seller_id = auth.uid());
create policy "Sellers delete own services" on public.services for delete using (seller_id = auth.uid());
create policy "Order participants can read" on public.orders for select using (buyer_id = auth.uid() or seller_id = auth.uid());
create policy "Clients create orders" on public.orders for insert with check (buyer_id = auth.uid() and buyer_id <> seller_id and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='client'));
create policy "Order participants update status" on public.orders for update using (buyer_id = auth.uid() or seller_id = auth.uid()) with check (buyer_id = auth.uid() or seller_id = auth.uid());
create policy "Reviews publicly readable" on public.reviews for select using (true);
create policy "Buyers review completed orders" on public.reviews for insert with check (buyer_id = auth.uid() and exists(select 1 from public.orders o where o.id=order_id and o.buyer_id=auth.uid() and o.status='completed'));
create policy "Order participants read messages" on public.messages for select using (exists(select 1 from public.orders o where o.id=order_id and (o.buyer_id=auth.uid() or o.seller_id=auth.uid())));
create policy "Order participants send messages" on public.messages for insert with check (sender_id=auth.uid() and exists(select 1 from public.orders o where o.id=order_id and (o.buyer_id=auth.uid() or o.seller_id=auth.uid())));

-- IMPORTANT: payments, refunds, payout transfers, role escalation and commission calculation
-- must be handled by trusted server-side functions (never by a browser using the anon key).
