-- شغّل هذا الملف كاملا في Supabase: SQL Editor

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null,
  phone text,
  role text not null default 'buyer' check (role in ('buyer','seller'))
);
create table items (
  id bigint generated always as identity primary key,
  seller_id uuid not null references profiles(id) on delete cascade,
  seller_name text not null,
  kind text not null check (kind in ('service','product')),
  cat text not null,
  title text not null,
  descr text not null,
  price numeric not null check (price > 0),
  created_at timestamptz default now()
);
create table posts (
  id bigint generated always as identity primary key,
  seller_id uuid not null references profiles(id) on delete cascade,
  seller_name text not null,
  type text not null check (type in ('post','video')),
  title text not null,
  descr text,
  img_url text,
  video_url text,
  created_at timestamptz default now()
);

alter table profiles enable row level security;
alter table items enable row level security;
alter table posts enable row level security;

create policy "profile read own" on profiles for select using (auth.uid() = id);
create policy "profile update own" on profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "items read all" on items for select using (true);
create policy "items insert sellers" on items for insert with check (
  auth.uid() = seller_id and exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'seller'));
create policy "items delete own" on items for delete using (auth.uid() = seller_id);

create policy "posts read all" on posts for select using (true);
create policy "posts insert sellers" on posts for insert with check (
  auth.uid() = seller_id and exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'seller'));
create policy "posts delete own" on posts for delete using (auth.uid() = seller_id);

-- إنشاء الملف الشخصي تلقائيا عند التسجيل
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name, phone, role) values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', 'مستخدم'),
    new.raw_user_meta_data->>'phone',
    case when new.raw_user_meta_data->>'role' = 'seller' then 'seller' else 'buyer' end);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- تخزين الصور والفيديو
insert into storage.buckets (id, name, public) values ('designs', 'designs', true) on conflict do nothing;
create policy "designs read" on storage.objects for select using (bucket_id = 'designs');
create policy "designs upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'designs' and (storage.foldername(name))[1] = auth.uid()::text);
