# Neutralens

> **A real shopping AI assistant — not just another scanner.**
> Personalized product intelligence that adapts to your allergies, diet, and goals.

Neutralens scans (or searches) any food product and returns a calm, personalized verdict —
✅ *Good for YOU*, ⚠️ *Occasional*, or 🚫 *Avoid for YOUR goals* — backed by transparent
ingredient context, macro-aware diet logic (including a Keto Coach), and real-substitute alternatives.

The app is the working answer to a simple question:
**"Should I actually eat this, given who I am and what I'm trying to do?"**

---

## Core features

| Pillar | What it does |
|---|---|
| **Smart Verdict System** | Replaces the bare 0–100 score with an Apple-style decision statement (`Solid keto staple`, `Limit if cutting sugar`, `Not for you — contains nuts`). Verdict adapts per profile. |
| **Personalized Scoring Engine** | Same product → different verdict per user. Inputs: goals, diet, allergies (preset + custom free-text), sensitivities, additives toggle. |
| **Ingredient Breakdown** | Every ingredient on the label, sorted by safety priority (harmful → questionable → unknown → safe). Tap any row for *what it is → why it's used → safety context*. |
| **Bio-Boosts** | Outcome-led benefits panel (`Steady Burn`, `Longevity Shield`, `Digestive Ease`, `Vascular Health`) — only renders categories that genuinely apply, with the data anchor cited. |
| **Keto Coach** | Net-carb calculator with GREEN/YELLOW/RED flag system, max safe servings/day, and recovery time if the daily limit is exceeded. |
| **Better Alternatives** | Max 3 substitute products that match the same type/flavor/usage (chips → chips with the same crunch, cola → cola with the same fizzy lift), with optional "Why choose this?" comparative deltas. |
| **Real catalog** | OpenFoodFacts integration (millions of products + real images) behind a `ProductSearchProvider` interface. Inline seed used as offline fallback. |
| **Price Intelligence** | Mocked pricing engine showing cheapest near you, per-retailer prices, 8-week median sparkline, drop-alert badge. Architected for Firecrawl/retailer-API swap-in. |
| **Nearby Stores** | Browser geolocation + Mapbox map + mock retailer dataset. Provider-swappable. |
| **Onboarding** | 6-step calibration wizard collecting goal / diet (8 options + macro-bar visualization) / allergies (preset + free-text) / sensitivities. Skippable, re-runnable. |
| **Auth** | Supabase Auth with email + password and a guest path; profile syncs to `user_profiles` when signed in, falls back to `localStorage` otherwise. |

---

## Tech stack

- **Framework** — Next.js 14 (App Router) + React 18 + TypeScript
- **Styling** — Tailwind CSS with a custom `lens-*` warm/cream + leaf-green palette and an olive severity tone (no harsh blacks, no pinks)
- **Icons** — `lucide-react` (no emojis as functional UI)
- **Auth + DB** — Supabase
- **Real product catalog** — [OpenFoodFacts](https://world.openfoodfacts.org/) Search-A-Licious + product API, proxied through `app/api/off/*`
- **Maps** — Mapbox GL JS (env-gated; static fallback if no token)
- **Mobile target** — Native shell via Capacitor (planned)

---

## Run locally

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.local.example .env.local   # then fill in your keys
# Required: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
# Optional: NEXT_PUBLIC_MAPBOX_TOKEN (Nearby Stores map; static fallback otherwise)

# 3. Apply the database schema in Supabase
# Paste schema/apply_all.sql into your Supabase SQL editor and run.
# Includes products, ingredients, scans, user_profiles + seed data.

# 4. Start the dev server
npm run dev
# → http://localhost:3000
```

The app ships an inline seed of 8 products + 14 ingredients so it works offline without Supabase.
Real-world product searches hit OpenFoodFacts via the proxy at `/api/off/*`.

---

## Project structure

```
app/
├── api/off/                # OpenFoodFacts proxy (search + barcode lookup + normalizer)
├── components/             # Reusable UI (VerdictBadge, BenefitsPanel, KetoSafetyCard, …)
├── screens/                # Top-level screens (Scan, Search, Profile, Onboarding, Auth)
├── layout.tsx              # Inter font + Neutralens metadata
├── page.tsx                # Main shell with Auth → Onboarding → Tab nav
└── supabase.ts             # Supabase client

lib/
├── types.ts                # Product, Ingredient, UserProfile, Verdict, ScoredProduct, …
├── scoring.ts              # Personalized scoring engine + verdict + checks + benefits
├── alternatives.ts         # Substitute ranker (type-token + flavor + macro similarity)
├── diets.ts                # Single source of truth for diet macro ratios + rationale
├── seed.ts                 # Inline product/ingredient catalog (offline fallback)
├── queries.ts              # Three-layer data stack: Supabase → OFF → seed
├── profile.ts              # localStorage + Supabase profile sync
├── auth.ts                 # Supabase Auth helpers + useSession hook
├── onboarding.ts           # First-run gate
└── providers/              # Swappable provider interfaces (store, pricing, products)

schema/
├── 001_core.sql            # products, ingredients, scans + RLS
├── 002_profiles.sql        # user_profiles
├── 003_seed.sql            # 14 ingredients + 8 sample products
└── apply_all.sql           # Combined: paste this single file into Supabase

APPUX/UI.MD/
├── CHATMDPROMPT.MD         # Full PRD (10 core features, MVP scope, monetization)
└── UI                      # Design system rules (lens metaphor, calm voice, no fear)

mission.md                  # 10-pillar product mission (north star)
SYSTEM OVERRIDE RULES       # Top-priority build rules (mobile-first, Capacitor only, …)
magic.md                    # Magic MCP component generator reference
```

---

## Architecture rules

1. **Scaffold-first** — never block features on external APIs. Every external data layer (location, pricing, ingredients, product search) is a swappable `Provider` interface with a mock implementation that ships today and a real implementation that slots in later.
2. **Approved UI is locked** — Login, Profile setup, and Scanner UI/UX are approved. Extend only; never redesign without explicit ask.
3. **Calm language** — never "BAD" / "DANGEROUS". Use "Limit", "Context matters", "Depends on usage". The only place strong words appear is in the verdict tags.
4. **Mobile-first** — touch UI, native camera/Face ID via Capacitor (planned), offline-capable scan history.
5. **Mission-driven** — every feature serves the loop: *Scan → Analyze → Score → Recommend → Locate alternatives*.

See `mission.md` and `SYSTEM OVERRIDE RULES` for the binding contracts.

---

## Status

| Phase | What landed |
|---|---|
| Phase 1 | Schema + backend logic |
| Phase 2 | Warm/cream UI rebuild with 3-tab nav |
| Phase 3 | Login + every PRD §3.x feature (Smart Scan, Product Intelligence, Personalization, Location, Price, Alternatives, Explainability, No-Scan Mode) |
| Phase 4 | User Profile Setup wizard (6 steps + macro visualization) |
| Phase 5 | Smart Verdict System + Context Layer + Bio-Boosts + Decision Statement |
| Next | Trust Engine (sources + confidence) · Voice/camera input · Shopping Mode (batch scan, cart) · Learning System · Capacitor native shell |

---

## License

Private — all rights reserved.
