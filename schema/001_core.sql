-- Neutralens — Phase 1: Core product intelligence schema
-- Apply this in the Supabase SQL editor (or `supabase db push` if using the CLI).

create extension if not exists "uuid-ossp";

-- Products: the canonical catalog. Most fields are denormalized snapshot values
-- so the scan flow can read a single row.
create table if not exists public.products (
    id uuid primary key default uuid_generate_v4(),
    barcode text unique,
    name text not null,
    brand text,
    category text,                       -- e.g. "snacks", "protein-powder"
    image_url text,

    -- Nutrition (per serving)
    serving_size text,
    calories integer,
    protein_g numeric,
    carbs_g numeric,
    sugar_g numeric,
    fat_g numeric,
    sat_fat_g numeric,
    fiber_g numeric,
    sodium_mg numeric,

    -- Free-form metadata
    ingredients_text text,               -- raw ingredient list as printed on label
    ingredient_names text[] default '{}', -- normalized lowercase names for join lookups
    diet_flags text[] default '{}',       -- ['vegan','keto','gluten-free',...]
    allergen_flags text[] default '{}',   -- ['nuts','dairy','gluten','soy',...]
    processing_level text check (processing_level in ('low','medium','high')),

    base_score integer,                   -- universal score (0-100) used as fallback

    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

create index if not exists products_category_idx on public.products(category);
create index if not exists products_name_trgm_idx on public.products using gin (name gin_trgm_ops);
-- pg_trgm is required for the trigram index above; enable if not already on.
create extension if not exists pg_trgm;

-- Ingredients: a reference table used by the scoring engine and the AI
-- explainability layer. safety_level drives additive penalties.
create table if not exists public.ingredients (
    id uuid primary key default uuid_generate_v4(),
    name text unique not null,           -- normalized lowercase
    display_name text,
    category text,                       -- 'additive','sweetener','preservative','natural'
    safety_level text check (safety_level in ('safe','questionable','harmful')),
    description text,                    -- "what it is" — neutral one-liner
    purpose text,                        -- "why it's used" — context layer (Mission §2)
    dose_note text,                      -- safe-dose framing — context layer (Mission §2)
    created_at timestamptz default now()
);

create index if not exists ingredients_safety_idx on public.ingredients(safety_level);

-- Scans: per-scan history (anonymous scans allowed via null user_id).
create table if not exists public.scans (
    id uuid primary key default uuid_generate_v4(),
    user_id uuid references auth.users(id) on delete set null,
    product_id uuid references public.products(id) on delete cascade,
    raw_text text,
    parsed_ingredients text[],
    personalized_score integer,
    created_at timestamptz default now()
);

create index if not exists scans_user_idx on public.scans(user_id);
create index if not exists scans_product_idx on public.scans(product_id);

-- Row-level security
alter table public.products enable row level security;
alter table public.ingredients enable row level security;
alter table public.scans enable row level security;

-- Public read for the catalog so the anon key can scan/search.
drop policy if exists products_read on public.products;
create policy products_read on public.products for select using (true);

drop policy if exists ingredients_read on public.ingredients;
create policy ingredients_read on public.ingredients for select using (true);

-- Scans: a user can read/insert their own; anonymous scans are insert-only.
drop policy if exists scans_insert on public.scans;
create policy scans_insert on public.scans for insert with check (
    auth.uid() is null or auth.uid() = user_id
);

drop policy if exists scans_read_own on public.scans;
create policy scans_read_own on public.scans for select using (
    auth.uid() is not null and auth.uid() = user_id
);
