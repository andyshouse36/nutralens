// Single source of truth for diet macro ratios + reasoning.
// Numbers reflect mainstream nutrition guidance for each diet's *typical*
// daily macronutrient distribution. They aren't prescriptions — they're how
// the engine and UI describe each pattern. Change here once, every screen
// that displays diet info updates.

import type { Diet } from './types';

export type MacroRatio = {
    carbs: number;     // % of daily calories
    protein: number;
    fat: number;
};

export type DietInfo = {
    value: Diet;
    label: string;
    helper: string;          // one-line plain-English description
    macros: MacroRatio;
    rationale: string;       // why these macros — the "logic" behind the number
};

// Sums must equal 100. Sourced from common clinical / popular guidance:
//   none / Western average      — USDA AMDR midpoint
//   keto                        — Standard Ketogenic Diet (Volek/Phinney): 5–10% C, 20–25% P, 70–75% F (using practical 10/30/60)
//   vegan                       — plant-based whole-food norm
//   vegetarian                  — Mediterranean-leaning ovo-lacto
//   paleo                       — whole foods, no grains/legumes/dairy
//   mediterranean               — Predimed-style olive-oil-rich pattern
//   carnivore                   — animal-products-only norm (Shawn Baker / Bart Kay)
//   alkaline                    — high vegetable/fruit, low acid-forming protein
export const DIETS: DietInfo[] = [
    {
        value: 'none',
        label: 'No preference',
        helper: 'I eat a bit of everything',
        macros: { carbs: 50, protein: 20, fat: 30 },
        rationale: 'USDA midpoint — balanced mainstream baseline. Half from carbs, a fifth from protein, the rest from fat.',
    },
    {
        value: 'vegan',
        label: 'Vegan',
        helper: 'Plant-based only',
        macros: { carbs: 60, protein: 15, fat: 25 },
        rationale: 'Plant-forward eating naturally leans on grains, legumes, and fruit, so carbs lead. Fat comes from nuts/seeds/oils; protein from legumes and grains.',
    },
    {
        value: 'vegetarian',
        label: 'Vegetarian',
        helper: 'No meat, dairy & eggs okay',
        macros: { carbs: 50, protein: 18, fat: 32 },
        rationale: 'Similar to a balanced diet; dairy/eggs nudge protein and fat slightly higher than vegan.',
    },
    {
        value: 'keto',
        label: 'Keto',
        helper: 'Low-carb, higher fat',
        macros: { carbs: 10, protein: 30, fat: 60 },
        rationale: 'Sustained ketosis requires keeping carbs roughly under ~50g/day (≈10% of calories). Protein stays moderate to spare muscle; fat carries the energy load.',
    },
    {
        value: 'paleo',
        label: 'Paleo',
        helper: 'Whole foods, no grains',
        macros: { carbs: 25, protein: 30, fat: 45 },
        rationale: 'Cuts grains, legumes, and dairy → carbs drop and fats from meat/nuts/oils rise. Protein-forward without going low-carb.',
    },
    {
        value: 'mediterranean',
        label: 'Mediterranean',
        helper: 'Olive oil, fish, vegetables',
        macros: { carbs: 45, protein: 20, fat: 35 },
        rationale: 'Generous olive oil pushes fat above the Western default; carbs stay moderate from whole grains, legumes, and fruit; fish and legumes carry protein.',
    },
    {
        value: 'carnivore',
        label: 'Carnivore',
        helper: 'Animal products only',
        macros: { carbs: 0, protein: 30, fat: 70 },
        rationale: 'Animal-only eating leaves negligible carbohydrate. Fat from ruminant cuts dominates calories; protein stays moderate to avoid gluconeogenesis stress.',
    },
    {
        value: 'alkaline',
        label: 'Alkaline',
        helper: 'High plants, low acid-forming foods',
        macros: { carbs: 60, protein: 15, fat: 25 },
        rationale: 'Emphasizes vegetables, fruit, legumes, and nuts (alkaline-forming) while limiting meat, dairy, and refined grains (acid-forming). Resulting macros mirror a whole-food plant-leaning pattern.',
    },
];

export function getDietInfo(value: Diet): DietInfo {
    return DIETS.find(d => d.value === value) ?? DIETS[0];
}
