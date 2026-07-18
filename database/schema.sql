
-- AREZ PLATFORM 3.0 - ESQUEMA BASE DE DATOS
-- Pensado para Supabase / PostgreSQL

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
  stock_ml numeric default 0,
  image_url text,
  featured boolean default false,
  active boolean default true,
  created_at timestamp with time zone default now()
);

create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  city text,
  created_at timestamp with time zone default now()
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references customers(id),
  customer_name text,
  customer_phone text,
  customer_city text,
  total numeric default 0,
  status text default 'pendiente',
  payment_method text default 'whatsapp',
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

create table if not exists inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id text references products(id),
  movement_type text not null,
  ml numeric not null,
  note text,
  created_at timestamp with time zone default now()
);

create table if not exists admin_users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  role text default 'admin',
  created_at timestamp with time zone default now()
);
