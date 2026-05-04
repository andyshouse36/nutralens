# Neutralens Schema

SQL migrations for the Supabase backend. Apply in order:

1. `001_core.sql` — `products`, `ingredients`, `scans` (the scan/score tables) + RLS policies.
2. `002_profiles.sql` — `user_profiles` for authenticated personalization.
3. `003_seed.sql` — reference ingredients + 8 sample products (incl. barcode `123456789`).

## Applying

**Option A — Supabase SQL editor (fastest for the MVP):**

Paste each file's contents into the SQL editor at `https://app.supabase.com/project/<your-project>/sql/new` and run them top to bottom.

**Option B — Supabase CLI:**

```bash
supabase db push        # if you've initialized the CLI in this project
# or
psql "$SUPABASE_DB_URL" -f schema/001_core.sql
psql "$SUPABASE_DB_URL" -f schema/002_profiles.sql
psql "$SUPABASE_DB_URL" -f schema/003_seed.sql
```

## What the app expects

- `products` rows are queried by `barcode` (scan flow) and by `name` ILIKE (search flow).
- `ingredient_names text[]` on a product is joined against `ingredients.name` to build the explainability list.
- `user_profiles` is only read when an auth session exists; the MVP also persists the same shape in `localStorage` for anonymous users (see `lib/profile.ts`).

After seeding, scanning barcode `123456789` should return "Crunchy Granola Bar" and surface high-fructose corn syrup as a flagged ingredient.
