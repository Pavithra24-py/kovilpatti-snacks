-- Kovilpatti Snacks database schema (PostgreSQL 14+; works on Supabase and Neon)
-- Money is stored in whole rupees (integers). Weights in grams.

create table if not exists settings (
  key text primary key,
  value text not null
);

create table if not exists images (
  id uuid primary key default gen_random_uuid(),
  mime text not null,
  data bytea not null,
  created_at timestamptz not null default now()
);

create table if not exists suppliers (
  id serial primary key,
  name text not null,
  phone text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists products (
  id serial primary key,
  slug text not null unique,
  name text not null,
  subtitle text not null default '',
  description text not null default '',
  ingredients text not null default '',
  category text not null default 'savouries' check (category in ('sweets','savouries')),
  image_id uuid references images(id) on delete set null,
  supplier_id int references suppliers(id) on delete set null,
  is_active boolean not null default true,
  is_featured boolean not null default false,
  is_bestseller boolean not null default false,
  is_new boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists variants (
  id serial primary key,
  product_id int not null references products(id) on delete cascade,
  weight_grams int not null check (weight_grams > 0),
  price int not null check (price > 0),
  is_available boolean not null default true,
  sort_order int not null default 0,
  unique (product_id, weight_grams)
);

create table if not exists customers (
  id serial primary key,
  phone text not null unique,
  name text not null,
  email text,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create sequence if not exists order_code_seq start 1001;
create sequence if not exists supplier_order_code_seq start 1;

create table if not exists supplier_orders (
  id serial primary key,
  code text not null unique,
  supplier_id int references suppliers(id) on delete set null,
  status text not null default 'placed' check (status in ('placed','confirmed','shipped','received','cancelled')),
  expected_date date,
  supplier_note text not null default '',
  placed_at timestamptz not null default now(),
  received_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists supplier_order_lines (
  id serial primary key,
  supplier_order_id int not null references supplier_orders(id) on delete cascade,
  product_id int references products(id) on delete set null,
  variant_id int references variants(id) on delete set null,
  product_name text not null,
  weight_grams int not null,
  packets_required int not null,
  packets_received int
);

create table if not exists orders (
  id serial primary key,
  code text not null unique,
  access_token text not null,
  customer_id int references customers(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  address_line text not null,
  area text not null,
  pincode text not null,
  instructions text not null default '',
  payment_method text not null check (payment_method in ('cod','upi')),
  payment_status text not null default 'pending' check (payment_status in ('pending','paid')),
  subtotal int not null,
  delivery_fee int not null,
  total int not null,
  total_grams int not null,
  total_packets int not null,
  status text not null default 'placed' check (status in ('placed','confirmed','supplier_ordered','supplier_processing','ready','shipped','out_for_delivery','delivered','cancelled')),
  tracking_number text,
  courier text,
  internal_notes text not null default '',
  supplier_order_id int references supplier_orders(id) on delete set null,
  seen_by_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_status_idx on orders(status);
create index if not exists orders_created_idx on orders(created_at desc);
create index if not exists orders_phone_idx on orders(customer_phone);

create table if not exists order_items (
  id serial primary key,
  order_id int not null references orders(id) on delete cascade,
  product_id int references products(id) on delete set null,
  variant_id int references variants(id) on delete set null,
  product_name text not null,
  weight_grams int not null,
  unit_price int not null,
  quantity int not null check (quantity > 0),
  line_total int not null
);

create table if not exists order_status_history (
  id serial primary key,
  order_id int not null references orders(id) on delete cascade,
  status text not null,
  note text not null default '',
  created_by text,
  created_at timestamptz not null default now()
);

create table if not exists admins (
  id serial primary key,
  name text not null,
  username text not null unique,
  password_hash text not null,
  role text not null default 'owner' check (role in ('owner','staff')),
  created_at timestamptz not null default now()
);

create table if not exists notifications (
  id serial primary key,
  order_id int references orders(id) on delete cascade,
  channel text not null check (channel in ('email','whatsapp_api','whatsapp_link','in_app')),
  audience text not null check (audience in ('customer','owner')),
  recipient text,
  message text not null,
  status text not null check (status in ('sent','failed','not_configured','prepared')),
  error text,
  created_at timestamptz not null default now()
);

create table if not exists rate_limits (
  key text primary key,
  count int not null,
  window_start timestamptz not null
);

-- Customer accounts (also added automatically to older databases by lib/customer.js)
alter table customers add column if not exists password_hash text;
create table if not exists customer_addresses (
  id serial primary key,
  customer_id int not null references customers(id) on delete cascade,
  label text not null default 'Home',
  address_line text not null,
  area text not null,
  pincode text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists customer_addresses_customer_idx on customer_addresses(customer_id);
