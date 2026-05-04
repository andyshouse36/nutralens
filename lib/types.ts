export type ProcessingLevel = 'low' | 'medium' | 'high';

export type Product = {
    id: string;
    barcode: string | null;
    name: string;
    brand: string | null;
    category: string | null;
    image_url: string | null;
    serving_size: string | null;
    calories: number | null;
    protein_g: number | null;
    carbs_g: number | null;
    sugar_g: number | null;
    fat_g: number | null;
    sat_fat_g: number | null;
    fiber_g: number | null;
    sodium_mg: number | null;
    ingredients_text: string | null;
    ingredient_names: string[];
    diet_flags: string[];
    allergen_flags: string[];
    processing_level: ProcessingLevel | null;
    base_score: number | null;
};

export type SafetyLevel = 'safe' | 'questionable' | 'harmful';

// Context layer (Mission §2): every flagged ingredient must answer
// what it is → why used → safe dose → real risk → verdict.
export type Ingredient = {
    id: string;
    name: string;
    display_name: string | null;
    category: string | null;
    safety_level: SafetyLevel | null;
    description: string | null;       // "what it is" — neutral one-liner
    purpose: string | null;           // "why it's used" — e.g. "Used for texture"
    dose_note: string | null;         // safe-dose framing — e.g. "Safe in small amounts; may irritate gut in higher doses"
};

export type Goal =
    | 'general_wellness'
    | 'fat_loss'
    | 'muscle_gain'
    | 'maintenance'
    | 'energy'
    | 'heart_health'
    | 'athletic_performance'
    | 'longevity'
    | 'custom';
export type Diet = 'none' | 'keto' | 'vegan' | 'vegetarian' | 'paleo' | 'mediterranean' | 'carnivore' | 'alkaline';
export type Allergy = 'nuts' | 'gluten' | 'dairy' | 'soy' | 'eggs' | 'shellfish';
export type Sensitivity = 'gut_health' | 'inflammation' | 'blood_sugar';

export type UserProfile = {
    goal: Goal;
    goal_custom: string | null;        // free-text goal label when goal === 'custom'
    diet: Diet;
    allergies: Allergy[];
    custom_allergies: string[];        // free-text allergens (lowercase, trimmed)
    sensitivities: Sensitivity[];
    avoid_additives: boolean;
};

export type ScoreReason = {
    kind: 'positive' | 'negative' | 'warning';
    text: string;
};

// Mission §1 — Smart Verdict System. Headline signal that replaces the bare
// score. Computed from score + profile (allergies, diet, goals, sensitivities).
export type Verdict = 'good' | 'occasional' | 'avoid';

// Per-axis 0–100 breakdown shown in the "Why this verdict?" bars (Mission §4).
export type VerdictFactors = {
    nutrition: number;          // 0 = poor fit, 100 = excellent fit for goal
    ingredient_risk: number;    // 0 = many flagged additives, 100 = clean label
    processing: number;         // 0 = highly processed, 100 = whole food
};

// Explicit YES/NO indicators surfaced in the verdict badge.
// `status: 'unknown'` means the engine couldn't decide — UI hides those rows.
export type VerdictCheck = {
    key: 'allergies' | 'diet' | 'organic';
    label: string;              // e.g. "Avoids your allergies" | "Contains nuts" | "Fits keto" | "Organic"
    status: 'yes' | 'no' | 'unknown';
};

// Benefit categories (Mission §2 spirit — context, not generic praise).
// Engine emits one entry per category that genuinely applies; if none apply,
// the BenefitsPanel hides entirely.
export type BenefitCategory = 'skin' | 'hair' | 'energy' | 'inflammation' | 'gut' | 'heart';

export type Benefit = {
    category: BenefitCategory;
    label: string;              // "Skin"
    reason: string;             // short factual explanation citing the data
};

export type ScoredProduct = Product & {
    lensScore: number;
    verdict: Verdict;
    verdictTitle: string;       // "Good for YOU" / "Occasional" / "Avoid for YOUR goals"
    verdictReason: string;      // single-line explanation (legacy; prefer `checks`)
    decisionStatement: string;  // short Apple-style verdict ("Good daily staple", "Not keto-friendly")
    checks: VerdictCheck[];     // explicit YES/NO indicators rendered in the badge
    benefits: Benefit[];        // applicable benefit categories (skin/hair/energy/inflammation…)
    factors: VerdictFactors;
    reasons: ScoreReason[];
    ingredients: Ingredient[];          // ALL resolved ingredients (incl. safe) — used by IngredientBreakdown
    flaggedIngredients: Ingredient[];   // non-safe subset — used by additives surfaces
    matchReason?: string;               // populated only when used as an alternative — why it feels like a substitute
};
