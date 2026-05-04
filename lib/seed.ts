// Inline product + ingredient seed used as a fallback when Supabase returns
// empty results. Keeps the scaffold-first promise: the app works end-to-end
// even before the SQL migration is applied. Identical content to
// schema/003_seed.sql so behavior stays consistent once the DB is seeded.

import type { Ingredient, Product } from './types';

// Mission §2 Context Layer — every ingredient carries:
//   description = what it is (neutral one-liner)
//   purpose     = why it's used in food
//   dose_note   = safe-dose framing
//   safety_level + display_name → verdict tag in the UI
export const SEEDED_INGREDIENTS: Ingredient[] = [
    { id: 'i1',  name: 'carrageenan',                display_name: 'Carrageenan',                 category: 'additive',     safety_level: 'questionable',
      description: 'A thickener and stabilizer extracted from red seaweed.',
      purpose: 'Used to give creamy texture to dairy, nut milks, and sauces.',
      dose_note: 'Fine in small amounts; may irritate the gut in higher or repeated doses.' },
    { id: 'i2',  name: 'high fructose corn syrup',   display_name: 'High-Fructose Corn Syrup',    category: 'sweetener',    safety_level: 'harmful',
      description: 'A liquid sweetener processed from cornstarch.',
      purpose: 'Cheap, shelf-stable sweetener used in sodas, sauces, and packaged snacks.',
      dose_note: 'Best limited; regular intake is linked to insulin resistance and excess calorie load.' },
    { id: 'i3',  name: 'aspartame',                  display_name: 'Aspartame',                   category: 'sweetener',    safety_level: 'questionable',
      description: 'A non-nutritive artificial sweetener about 200× sweeter than sugar.',
      purpose: 'Used to sweeten diet sodas, sugar-free gum, and "light" yogurts.',
      dose_note: 'FDA-approved within set limits; some people report headaches or sensitivity.' },
    { id: 'i4',  name: 'sucralose',                  display_name: 'Sucralose',                   category: 'sweetener',    safety_level: 'questionable',
      description: 'A non-nutritive sweetener made from chlorinated sucrose.',
      purpose: 'Adds sweetness without calories in baking blends and beverages.',
      dose_note: 'Generally tolerated; emerging research suggests possible effects on gut microbiome.' },
    { id: 'i5',  name: 'sodium benzoate',            display_name: 'Sodium Benzoate',             category: 'preservative', safety_level: 'questionable',
      description: 'A salt of benzoic acid used as a preservative.',
      purpose: 'Prevents mold and bacteria in acidic foods (sodas, salad dressings).',
      dose_note: 'Safe at typical doses; can form trace benzene when paired with vitamin C — context matters.' },
    { id: 'i6',  name: 'red 40',                     display_name: 'Red 40',                      category: 'additive',     safety_level: 'harmful',
      description: 'A petroleum-derived synthetic dye (Allura Red AC).',
      purpose: 'Adds bright red color to drinks, candy, and cereal.',
      dose_note: 'Best limited; some children show behavioral sensitivity, and several countries require warning labels.' },
    { id: 'i7',  name: 'yellow 5',                   display_name: 'Yellow 5',                    category: 'additive',     safety_level: 'harmful',
      description: 'A synthetic yellow dye (tartrazine).',
      purpose: 'Used for vivid yellow color in candy, drinks, and packaged baked goods.',
      dose_note: 'Best limited; can trigger allergic reactions in sensitive individuals.' },
    { id: 'i8',  name: 'partially hydrogenated oil', display_name: 'Partially Hydrogenated Oil',  category: 'additive',     safety_level: 'harmful',
      description: 'Vegetable oils chemically altered to stay solid at room temperature.',
      purpose: 'Extends shelf life in margarines, baked goods, and fried foods.',
      dose_note: 'Best avoided; primary source of artificial trans fats, which strain cardiovascular health.' },
    { id: 'i9',  name: 'monosodium glutamate',       display_name: 'MSG',                         category: 'additive',     safety_level: 'questionable',
      description: 'Sodium salt of glutamic acid, a naturally occurring amino acid.',
      purpose: 'Boosts savory (umami) flavor in soups, snacks, and Asian cuisine.',
      dose_note: 'Considered safe by major regulators; a small share of people report sensitivity headaches.' },
    { id: 'i10', name: 'stevia',                     display_name: 'Stevia',                      category: 'sweetener',    safety_level: 'safe',
      description: 'A plant-derived sweetener from Stevia rebaudiana leaves.',
      purpose: 'Adds sweetness to beverages and snacks without calories.',
      dose_note: 'Well tolerated at normal serving sizes.' },
    { id: 'i11', name: 'whey protein',               display_name: 'Whey Protein',                category: 'natural',      safety_level: 'safe',
      description: 'A complete protein isolated from milk during cheese-making.',
      purpose: 'Concentrated protein source in shakes, bars, and recovery drinks.',
      dose_note: 'Widely tolerated; a small share of people are lactose-sensitive — pick isolate if so.' },
    { id: 'i12', name: 'rolled oats',                display_name: 'Rolled Oats',                 category: 'natural',      safety_level: 'safe',
      description: 'Whole oat groats steamed and rolled flat.',
      purpose: 'Slow-digesting carb base for breakfasts, granola, and baked goods.',
      dose_note: 'Excellent fiber source; pick gluten-free oats if you have celiac sensitivity.' },
    { id: 'i13', name: 'almonds',                    display_name: 'Almonds',                     category: 'natural',      safety_level: 'safe',
      description: 'A tree nut rich in monounsaturated fats and vitamin E.',
      purpose: 'Whole-food source of healthy fat, fiber, and protein in snacks and bars.',
      dose_note: 'Excellent in regular servings; skip if you have a tree-nut allergy.' },
    { id: 'i14', name: 'olive oil',                  display_name: 'Olive Oil',                   category: 'natural',      safety_level: 'safe',
      description: 'Oil pressed from olives — a Mediterranean staple.',
      purpose: 'Cooking and dressing fat with anti-inflammatory polyphenols.',
      dose_note: 'Daily use is well supported; extra-virgin retains the most beneficial compounds.' },
];

export const SEEDED_PRODUCTS: Product[] = [
    {
        id: 'p1', barcode: '123456789', name: 'Crunchy Granola Bar', brand: 'SunValley', category: 'snacks', image_url: null,
        serving_size: '1 bar (35g)', calories: 150, protein_g: 3, carbs_g: 22, sugar_g: 11, fat_g: 5, sat_fat_g: 1, fiber_g: 2, sodium_mg: 95,
        ingredients_text: 'Rolled oats, sugar, high fructose corn syrup, almonds, soybean oil, salt.',
        ingredient_names: ['rolled oats', 'almonds', 'high fructose corn syrup'],
        diet_flags: ['vegetarian'], allergen_flags: ['nuts', 'soy'], processing_level: 'high', base_score: 42,
    },
    {
        id: 'p2', barcode: '234567890', name: 'Whole Rolled Oats', brand: 'NorthField', category: 'breakfast', image_url: null,
        serving_size: '1/2 cup dry (40g)', calories: 150, protein_g: 5, carbs_g: 27, sugar_g: 1, fat_g: 2.5, sat_fat_g: 0.5, fiber_g: 4, sodium_mg: 0,
        ingredients_text: 'Whole grain rolled oats.',
        ingredient_names: ['rolled oats'],
        diet_flags: ['vegan', 'vegetarian', 'gluten-free'], allergen_flags: ['gluten'], processing_level: 'low', base_score: 92,
    },
    {
        id: 'p3', barcode: '345678901', name: 'Almond Energy Bar', brand: 'PureFuel', category: 'snacks', image_url: null,
        serving_size: '1 bar (45g)', calories: 190, protein_g: 7, carbs_g: 18, sugar_g: 6, fat_g: 11, sat_fat_g: 1, fiber_g: 3, sodium_mg: 70,
        ingredients_text: 'Almonds, dates, rolled oats, sea salt.',
        ingredient_names: ['almonds', 'rolled oats'],
        diet_flags: ['vegan', 'vegetarian', 'gluten-free'], allergen_flags: ['nuts'], processing_level: 'low', base_score: 85,
    },
    {
        id: 'p4', barcode: '456789012', name: 'Diet Cola', brand: 'FizzCo', category: 'beverages', image_url: null,
        serving_size: '12 fl oz (355mL)', calories: 0, protein_g: 0, carbs_g: 0, sugar_g: 0, fat_g: 0, sat_fat_g: 0, fiber_g: 0, sodium_mg: 40,
        ingredients_text: 'Carbonated water, caramel color, aspartame, sodium benzoate, citric acid.',
        ingredient_names: ['aspartame', 'sodium benzoate'],
        diet_flags: ['vegan', 'keto'], allergen_flags: [], processing_level: 'high', base_score: 28,
    },
    {
        id: 'p5', barcode: '567890123', name: 'Plain Greek Yogurt', brand: 'CleanDairy', category: 'dairy', image_url: null,
        serving_size: '6 oz (170g)', calories: 100, protein_g: 17, carbs_g: 6, sugar_g: 4, fat_g: 0, sat_fat_g: 0, fiber_g: 0, sodium_mg: 60,
        ingredients_text: 'Cultured pasteurized nonfat milk.',
        ingredient_names: [],
        diet_flags: ['vegetarian', 'keto'], allergen_flags: ['dairy'], processing_level: 'low', base_score: 88,
    },
    {
        id: 'p6', barcode: '678901234', name: 'Vanilla Whey Protein', brand: 'PeakLab', category: 'protein-powder', image_url: null,
        serving_size: '1 scoop (32g)', calories: 120, protein_g: 24, carbs_g: 3, sugar_g: 1, fat_g: 1.5, sat_fat_g: 1, fiber_g: 0, sodium_mg: 60,
        ingredients_text: 'Whey protein isolate, natural vanilla flavor, stevia, sunflower lecithin.',
        ingredient_names: ['whey protein', 'stevia'],
        diet_flags: ['vegetarian', 'keto', 'gluten-free'], allergen_flags: ['dairy'], processing_level: 'medium', base_score: 86,
    },
    {
        id: 'p7', barcode: '789012345', name: 'Fruit Punch Drink', brand: 'Sunberry', category: 'beverages', image_url: null,
        serving_size: '8 fl oz (240mL)', calories: 110, protein_g: 0, carbs_g: 28, sugar_g: 27, fat_g: 0, sat_fat_g: 0, fiber_g: 0, sodium_mg: 25,
        ingredients_text: 'Water, high fructose corn syrup, citric acid, red 40, yellow 5, natural flavor.',
        ingredient_names: ['high fructose corn syrup', 'red 40', 'yellow 5'],
        diet_flags: ['vegan'], allergen_flags: [], processing_level: 'high', base_score: 18,
    },
    {
        id: 'p8', barcode: '890123456', name: 'Extra Virgin Olive Oil', brand: 'TerraOliva', category: 'pantry', image_url: null,
        serving_size: '1 tbsp (14g)', calories: 120, protein_g: 0, carbs_g: 0, sugar_g: 0, fat_g: 14, sat_fat_g: 2, fiber_g: 0, sodium_mg: 0,
        ingredients_text: 'Extra virgin olive oil.',
        ingredient_names: ['olive oil'],
        diet_flags: ['vegan', 'vegetarian', 'keto', 'gluten-free', 'paleo', 'mediterranean'], allergen_flags: [], processing_level: 'low', base_score: 95,
    },
];

export function findSeedByBarcode(barcode: string): Product | null {
    return SEEDED_PRODUCTS.find(p => p.barcode === barcode) ?? null;
}

// Token-aware search with word-boundary matching.
//
// Splits the query into tokens, drops stop-words and tokens shorter than 3
// chars (so "dr" doesn't substring-match "drink"), and matches each token
// against the haystack with `\btoken` — i.e. only at a word boundary start.
// That keeps prefix-style matches working ("almond" → "almonds") while
// preventing accidental substring hits.
const STOP = new Set(['the', 'and', 'a', 'an', 'of', 'with', 'in', 'on', 'for']);
const MIN_TOKEN_LEN = 3;

function escapeRegex(s: string): string {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function searchSeed(query: string, category: string | null, limit = 20): Product[] {
    const q = query.trim().toLowerCase();
    let out = SEEDED_PRODUCTS.slice();
    if (category) out = out.filter(p => p.category === category);

    if (q) {
        const rawTokens = q.split(/[\s,/]+/).map(t => t.trim());
        const tokens = rawTokens.filter(t => t.length >= MIN_TOKEN_LEN && !STOP.has(t));
        // Fall back to the full trimmed query only if it's long enough; else no
        // tokens means no match, which is honest behavior for noise input.
        if (tokens.length === 0 && q.length >= MIN_TOKEN_LEN) tokens.push(q);
        if (tokens.length === 0) return [];

        const matchers = tokens.map(t => new RegExp(`\\b${escapeRegex(t)}`, 'i'));

        // Haystack only includes IDENTITY fields (name / brand / category).
        // Ingredient text is intentionally excluded — otherwise "water" would
        // match every soda whose label starts with "water," giving false
        // confidence. Ingredient-based search will be a separate feature.
        const scored = out
            .map(p => {
                const haystack = [
                    p.name,
                    p.brand ?? '',
                    p.category ?? '',
                ].join(' ').toLowerCase();

                let hits = 0;
                for (const re of matchers) {
                    if (re.test(haystack)) hits++;
                }
                return { p, hits };
            })
            .filter(x => x.hits > 0);

        scored.sort((a, b) => (b.hits - a.hits) || ((b.p.base_score ?? 0) - (a.p.base_score ?? 0)));
        out = scored.map(x => x.p);
    } else {
        out.sort((a, b) => (b.base_score ?? 0) - (a.base_score ?? 0));
    }

    return out.slice(0, limit);
}

export function alternativesFromSeed(category: string | null, excludeId: string, limit = 4): Product[] {
    if (!category) return [];
    return SEEDED_PRODUCTS
        .filter(p => p.category === category && p.id !== excludeId)
        .sort((a, b) => (b.base_score ?? 0) - (a.base_score ?? 0))
        .slice(0, limit);
}

export function ingredientsFromSeed(names: string[]): Ingredient[] {
    if (!names || names.length === 0) return [];
    const lowered = new Set(names.map(n => n.toLowerCase()));
    return SEEDED_INGREDIENTS.filter(i => lowered.has(i.name));
}
