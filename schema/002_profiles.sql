-- Neutralens — Phase 2: Personalization layer
-- A row per authenticated user holding their goals, allergies, diet, sensitivities.
-- The MVP also persists this client-side in localStorage so anonymous users get
-- personalization without needing to sign up.

create table if not exists public.user_profiles (
    user_id uuid primary key references auth.users(id) on delete cascade,
    goal text check (goal in (
        'general_wellness','fat_loss','muscle_gain','maintenance',
        'energy','heart_health','athletic_performance','longevity','custom'
    )),
    goal_custom text,                       -- free-text label when goal = 'custom'
    diet text check (diet in ('none','keto','vegan','vegetarian','paleo','mediterranean','carnivore','alkaline')),
    allergies text[] default '{}',          -- preset: ['nuts','gluten','dairy','soy','eggs','shellfish']
    custom_allergies text[] default '{}',   -- free-text user-entered allergens (lowercase)
    sensitivities text[] default '{}',      -- ['gut_health','inflammation','blood_sugar']
    avoid_additives boolean default true,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

alter table public.user_profiles enable row level security;

drop policy if exists profiles_select_own on public.user_profiles;
create policy profiles_select_own on public.user_profiles for select using (
    auth.uid() = user_id
);

drop policy if exists profiles_upsert_own on public.user_profiles;
create policy profiles_upsert_own on public.user_profiles for insert with check (
    auth.uid() = user_id
);

drop policy if exists profiles_update_own on public.user_profiles;
create policy profiles_update_own on public.user_profiles for update using (
    auth.uid() = user_id
);
