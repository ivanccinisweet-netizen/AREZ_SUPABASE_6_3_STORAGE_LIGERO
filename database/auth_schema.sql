-- AREZ 5.0 - AUTH CLIENTES
-- En producción se usará Supabase Auth para email/password.
-- Tabla complementaria para perfil del cliente:

create table if not exists customer_profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid,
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

-- orders.customer_id se conectará con customer_profiles.id
