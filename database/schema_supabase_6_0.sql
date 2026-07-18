-- AREZ SUPABASE 6.0
-- Ejecutar en Supabase SQL Editor

create extension if not exists "pgcrypto";

create table if not exists products (
  id text primary key,
  brand text not null,
  name text not null,
  gender text,
  family text,
  perfumer text,
  top_notes text,
  heart_notes text,
  base_notes text,
  description text,
  price_5ml numeric default 0,
  price_10ml numeric default 0,
  cost_per_ml numeric default 0,
  stock_ml numeric default 0,
  image_url text,
  featured boolean default false,
  active boolean default true,
  created_at timestamp with time zone default now()
);

create table if not exists customer_profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique,
  name text,
  phone text,
  city text,
  birthday text,
  preferences text,
  address text,
  reference text,
  points integer default 0,
  level text default 'Silver',
  created_at timestamp with time zone default now()
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references customer_profiles(id),
  customer_name text,
  customer_phone text,
  customer_city text,
  total numeric default 0,
  status text default 'Pendiente',
  payment_method text default 'WhatsApp',
  created_at timestamp with time zone default now()
);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete cascade,
  product_id text references products(id),
  product_name text,
  brand text,
  presentation text,
  ml numeric,
  quantity integer default 1,
  price numeric default 0
);

create table if not exists favorites (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references customer_profiles(id) on delete cascade,
  product_id text references products(id) on delete cascade,
  created_at timestamp with time zone default now(),
  unique(customer_id, product_id)
);

create table if not exists inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id text references products(id),
  movement_type text not null,
  ml numeric not null,
  note text,
  created_at timestamp with time zone default now()
);

create table if not exists coupons (
  code text primary key,
  description text,
  discount_percent numeric default 0,
  active boolean default true,
  created_at timestamp with time zone default now()
);

insert into coupons (code, description, discount_percent, active)
values ('AREZ10', 'Cupón demo de lanzamiento', 10, true)
on conflict (code) do nothing;

-- RLS básico
alter table products enable row level security;
alter table customer_profiles enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table favorites enable row level security;

create policy "Productos públicos activos"
on products for select
using (active = true);

create policy "Clientes ven su perfil"
on customer_profiles for select
using (auth.uid() = auth_user_id);

create policy "Clientes actualizan su perfil"
on customer_profiles for update
using (auth.uid() = auth_user_id);

create policy "Clientes insertan su perfil"
on customer_profiles for insert
with check (auth.uid() = auth_user_id);

create policy "Clientes ven sus favoritos"
on favorites for select
using (customer_id in (select id from customer_profiles where auth_user_id = auth.uid()));

create policy "Clientes crean favoritos"
on favorites for insert
with check (customer_id in (select id from customer_profiles where auth_user_id = auth.uid()));

create policy "Clientes eliminan favoritos"
on favorites for delete
using (customer_id in (select id from customer_profiles where auth_user_id = auth.uid()));

create policy "Clientes ven sus pedidos"
on orders for select
using (customer_id in (select id from customer_profiles where auth_user_id = auth.uid()));

create policy "Clientes ven sus items"
on order_items for select
using (order_id in (
  select o.id from orders o
  join customer_profiles c on c.id = o.customer_id
  where c.auth_user_id = auth.uid()
));
