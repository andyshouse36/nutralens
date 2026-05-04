-- Neutralens — full schema in a single file.
-- Paste this entire file into the Supabase SQL editor and click "Run" once.
-- Idempotent: safe to re-run; products are upserted by barcode.

-- ============================================================
-- Phase 1: Core
-- ============================================================

create extension if not exists "uuid-ossp";
create extension if not exists pg_trgm;

-- Drop the legacy minimal products table only if it has no useful rows we want
-- to preserve. Comment this out if you've already added rows you want to keep.
do $$
begin
    if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'products')
       and not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'products' and column_name = 'category')
    then
        -- Legacy table without the new columns. Recreate cleanly.
        drop table public.products cascade;
    end if;
end$$;

create table if not exists public.products (
    id uuid primary key default uuid_generate_v4(),
    barcode text unique,
    name text not null,
    brand text,
    category text,
    image_url text,
    serving_size text,
    calories integer,
    protein_g numeric,
    carbs_g numeric,
    sugar_g numeric,
    fat_g numeric,
    sat_fat_g numeric,
    fiber_g numeric,
    sodium_mg numeric,
    ingredients_text text,
    ingredient_names text[] default '{}',
    diet_flags text[] default '{}',
    allergen_flags text[] default '{}',
    processing_level text check (processing_level in ('low','medium','high')),
    base_score integer,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

create index if not exists products_category_idx on public.products(category);
create index if not exists products_name_trgm_idx on public.products using gin (name gin_trgm_ops);

create table if not exists public.ingredients (
    id uuid primary key default uuid_generate_v4(),
    name text unique not null,
    display_name text,
    category text,
    safety_level text check (safety_level in ('safe','questionable','harmful')),
    description text,
    purpose text,                        -- Mission §2 context layer
    dose_note text,                      -- Mission §2 context layer
    created_at timestamptz default now()
);

create index if not exists ingredients_safety_idx on public.ingredients(safety_level);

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

alter table public.products enable row level security;
alter table public.ingredients enable row level security;
alter table public.scans enable row level security;

drop policy if exists products_read on public.products;
create policy products_read on public.products for select using (true);

drop policy if exists ingredients_read on public.ingredients;
create policy ingredients_read on public.ingredients for select using (true);

drop policy if exists scans_insert on public.scans;
create policy scans_insert on public.scans for insert with check (
    auth.uid() is null or auth.uid() = user_id
);

drop policy if exists scans_read_own on public.scans;
create policy scans_read_own on public.scans for select using (
    auth.uid() is not null and auth.uid() = user_id
);

-- ============================================================
-- Phase 2: User profiles (personalization)
-- ============================================================

create table if not exists public.user_profiles (
    user_id uuid primary key references auth.users(id) on delete cascade,
    goal text check (goal in (
        'general_wellness','fat_loss','muscle_gain','maintenance',
        'energy','heart_health','athletic_performance','longevity','custom'
    )),
    goal_custom text,
    diet text check (diet in ('none','keto','vegan','vegetarian','paleo','mediterranean','carnivore','alkaline')),
    allergies text[] default '{}',
    custom_allergies text[] default '{}',
    sensitivities text[] default '{}',
    avoid_additives boolean default true,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

alter table public.user_profiles enable row level security;

drop policy if exists profiles_select_own on public.user_profiles;
create policy profiles_select_own on public.user_profiles for select using (auth.uid() = user_id);

drop policy if exists profiles_upsert_own on public.user_profiles;
create policy profiles_upsert_own on public.user_profiles for insert with check (auth.uid() = user_id);

drop policy if exists profiles_update_own on public.user_profiles;
create policy profiles_update_own on public.user_profiles for update using (auth.uid() = user_id);

-- ============================================================
-- Phase 3: Seed data
-- ============================================================

insert into public.ingredients (name, display_name, category, safety_level, description) values
    ('carrageenan',                'Carrageenan',                 'additive',     'questionable', 'A thickener derived from seaweed; may cause gut irritation in sensitive individuals.'),
    ('high fructose corn syrup',   'High-Fructose Corn Syrup',    'sweetener',    'harmful',      'A processed sweetener strongly linked to insulin resistance and excess calorie intake.'),
    ('aspartame',                  'Aspartame',                   'sweetener',    'questionable', 'An artificial sweetener; safety is debated, particularly for people with sensitivities.'),
    ('sucralose',                  'Sucralose',                   'sweetener',    'questionable', 'An artificial sweetener that may affect gut microbiome balance.'),
    ('sodium benzoate',            'Sodium Benzoate',             'preservative', 'questionable', 'A common preservative; may form benzene when combined with vitamin C.'),
    ('red 40',                     'Red 40',                      'additive',     'harmful',      'An artificial color associated with hyperactivity in some children.'),
    ('yellow 5',                   'Yellow 5',                    'additive',     'harmful',      'An artificial color linked to allergic reactions in sensitive individuals.'),
    ('partially hydrogenated oil', 'Partially Hydrogenated Oil',  'additive',     'harmful',      'Source of trans fats; strongly linked to cardiovascular disease.'),
    ('monosodium glutamate',       'MSG',                         'additive',     'questionable', 'Flavor enhancer; some individuals report sensitivity reactions.'),
    ('stevia',                     'Stevia',                      'sweetener',    'safe',         'A natural plant-based sweetener with no calories.'),
    ('whey protein',               'Whey Protein',                'natural',      'safe',         'A complete protein from milk; widely used and well tolerated.'),
    ('rolled oats',                'Rolled Oats',                 'natural',      'safe',         'A whole grain rich in fiber and beta-glucans.'),
    ('almonds',                    'Almonds',                     'natural',      'safe',         'A whole-food source of healthy fats, fiber, and vitamin E.'),
    ('olive oil',                  'Olive Oil',                   'natural',      'safe',         'A staple of the Mediterranean diet, rich in monounsaturated fats.')
on conflict (name) do update set
    display_name = excluded.display_name,
    category = excluded.category,
    safety_level = excluded.safety_level,
    description = excluded.description;

insert into public.products (
    barcode, name, brand, category, image_url, serving_size,
    calories, protein_g, carbs_g, sugar_g, fat_g, sat_fat_g, fiber_g, sodium_mg,
    ingredients_text, ingredient_names, diet_flags, allergen_flags, processing_level, base_score
) values
    ('123456789', 'Crunchy Granola Bar',     'SunValley',  'snacks',          null, '1 bar (35g)',         150, 3,  22, 11, 5,    1,   2, 95,
        'Rolled oats, sugar, high fructose corn syrup, almonds, soybean oil, salt.',
        array['rolled oats','almonds','high fructose corn syrup'], array['vegetarian'], array['nuts','soy'], 'high', 42),
    ('234567890', 'Whole Rolled Oats',       'NorthField', 'breakfast',       null, '1/2 cup dry (40g)',    150, 5,  27, 1,  2.5,  0.5, 4, 0,
        'Whole grain rolled oats.', array['rolled oats'], array['vegan','vegetarian','gluten-free'], array['gluten'], 'low', 92),
    ('345678901', 'Almond Energy Bar',       'PureFuel',   'snacks',          null, '1 bar (45g)',         190, 7,  18, 6,  11,   1,   3, 70,
        'Almonds, dates, rolled oats, sea salt.', array['almonds','rolled oats'], array['vegan','vegetarian','gluten-free'], array['nuts'], 'low', 85),
    ('456789012', 'Diet Cola',               'FizzCo',     'beverages',       null, '12 fl oz (355mL)',     0,   0,  0,  0,  0,    0,   0, 40,
        'Carbonated water, caramel color, aspartame, sodium benzoate, citric acid.', array['aspartame','sodium benzoate'], array['vegan','keto'], array[]::text[], 'high', 28),
    ('567890123', 'Plain Greek Yogurt',      'CleanDairy', 'dairy',           null, '6 oz (170g)',         100, 17, 6,  4,  0,    0,   0, 60,
        'Cultured pasteurized nonfat milk.', array[]::text[], array['vegetarian','keto'], array['dairy'], 'low', 88),
    ('678901234', 'Vanilla Whey Protein',    'PeakLab',    'protein-powder',  null, '1 scoop (32g)',       120, 24, 3,  1,  1.5,  1,   0, 60,
        'Whey protein isolate, natural vanilla flavor, stevia, sunflower lecithin.', array['whey protein','stevia'], array['vegetarian','keto','gluten-free'], array['dairy'], 'medium', 86),
    ('789012345', 'Fruit Punch Drink',       'Sunberry',   'beverages',       null, '8 fl oz (240mL)',     110, 0,  28, 27, 0,    0,   0, 25,
        'Water, high fructose corn syrup, citric acid, red 40, yellow 5, natural flavor.', array['high fructose corn syrup','red 40','yellow 5'], array['vegan'], array[]::text[], 'high', 18),
    ('890123456', 'Extra Virgin Olive Oil',  'TerraOliva', 'pantry',          null, '1 tbsp (14g)',        120, 0,  0,  0,  14,   2,   0, 0,
        'Extra virgin olive oil.', array['olive oil'], array['vegan','vegetarian','keto','gluten-free','paleo','mediterranean'], array[]::text[], 'low', 95)
on conflict (barcode) do update set
    name = excluded.name,
    brand = excluded.brand,
    category = excluded.category,
    serving_size = excluded.serving_size,
    calories = excluded.calories,
    protein_g = excluded.protein_g,
    carbs_g = excluded.carbs_g,
    sugar_g = excluded.sugar_g,
    fat_g = excluded.fat_g,
    sat_fat_g = excluded.sat_fat_g,
    fiber_g = excluded.fiber_g,
    sodium_mg = excluded.sodium_mg,
    ingredients_text = excluded.ingredients_text,
    ingredient_names = excluded.ingredient_names,
    diet_flags = excluded.diet_flags,
    allergen_flags = excluded.allergen_flags,
    processing_level = excluded.processing_level,
    base_score = excluded.base_score,
    updated_at = now();
