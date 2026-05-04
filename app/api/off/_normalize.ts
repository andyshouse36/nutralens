// Shared OpenFoodFacts → Neutralens Product normalizer.

import type { Product } from '../../../lib/types';

const OFF_FIELDS = [
    'code',
    'product_name',
    'product_name_en',
    'brands',
    'image_url',
    'image_front_url',
    'image_front_small_url',
    'serving_size',
    'serving_quantity',
    'nutriments',
    'ingredients_text',
    'ingredients_text_en',
    'ingredients',
    'nutriscore_grade',
    'nova_group',
    'allergens_tags',
    'labels_tags',
    'categories_tags',
    'categories_hierarchy',
].join(',');

export function offFields(): string {
    return OFF_FIELDS;
}

export function userAgent(): string {
    // OpenFoodFacts asks every API caller to identify themselves.
    return 'Neutralens/0.1 (https://neutralens.app; contact@neutralens.app)';
}

// Map Nutri-Score (a–e) to a 0–100 baseline. Real personalized score is still
// computed by `lib/scoring.ts` against the user profile.
function nutriscoreToBase(grade: string | undefined): number | null {
    if (!grade) return null;
    switch (grade.toLowerCase()) {
        case 'a': return 90;
        case 'b': return 75;
        case 'c': return 60;
        case 'd': return 45;
        case 'e': return 25;
    }
    return null;
}

// NOVA group → processing level. NOVA is a 1–4 ultra-processed scale.
function novaToProcessing(nova: number | undefined | null): 'low' | 'medium' | 'high' | null {
    if (nova == null) return null;
    if (nova <= 2) return 'low';
    if (nova === 3) return 'medium';
    if (nova >= 4) return 'high';
    return null;
}

function num(v: unknown): number | null {
    if (typeof v === 'number' && isFinite(v)) return Number(v.toFixed(2));
    if (typeof v === 'string') {
        const n = parseFloat(v);
        return isNaN(n) ? null : Number(n.toFixed(2));
    }
    return null;
}

// "en:snacks" → "snacks", "en:plant-based-foods-and-beverages" → "plant-based-foods..."
function stripLangPrefix(tag: string): string {
    return tag.replace(/^[a-z]{2}:/, '');
}

function pickCategory(off: any): string | null {
    const tags: string[] = off.categories_tags ?? [];
    if (tags.length === 0) return null;
    // Pick the most specific (last) tag, drop the language prefix.
    return stripLangPrefix(tags[tags.length - 1]);
}

function pickAllergens(off: any): string[] {
    const tags: string[] = off.allergens_tags ?? [];
    return tags.map(stripLangPrefix);
}

function pickDietFlags(off: any): string[] {
    const labels: string[] = off.labels_tags ?? [];
    const flags = new Set<string>();
    for (const raw of labels) {
        const t = stripLangPrefix(raw);
        if (t === 'vegan') flags.add('vegan');
        if (t === 'organic' || t === 'eu-organic' || t === 'usda-organic') flags.add('organic');
        if (t === 'vegetarian') flags.add('vegetarian');
        if (t === 'gluten-free' || t === 'no-gluten') flags.add('gluten-free');
        if (t === 'keto' || t === 'low-carb') flags.add('keto');
        if (t === 'paleo') flags.add('paleo');
        if (t === 'mediterranean') flags.add('mediterranean');
    }
    return Array.from(flags);
}

function pickIngredientNames(off: any): string[] {
    const ings = off.ingredients;
    if (Array.isArray(ings)) {
        return ings
            .map((i: any) => (typeof i?.text === 'string' ? i.text.toLowerCase().trim() : null))
            .filter((s: any): s is string => !!s)
            .slice(0, 30);
    }
    return [];
}

export function normalizeOffProduct(off: any): Product | null {
    if (!off || !off.code) return null;
    const name = off.product_name_en || off.product_name || '';
    if (!name) return null;

    // Brands shape varies: barcode lookup → comma-separated string, search →
    // array of strings. Normalize both to a single readable brand name.
    const brandRaw = Array.isArray(off.brands) ? off.brands[0] : off.brands;
    const brand = (typeof brandRaw === 'string' ? brandRaw.split(',')[0]?.trim() : '') || null;
    const n = off.nutriments ?? {};

    // Nutrition: prefer per-serving values when present, fall back to per-100g.
    const cal     = num(n['energy-kcal_serving']) ?? num(n['energy-kcal_100g']);
    const protein = num(n.proteins_serving)        ?? num(n.proteins_100g);
    const carbs   = num(n.carbohydrates_serving)   ?? num(n.carbohydrates_100g);
    const sugar   = num(n.sugars_serving)          ?? num(n.sugars_100g);
    const fat     = num(n.fat_serving)             ?? num(n.fat_100g);
    const satFat  = num(n['saturated-fat_serving']) ?? num(n['saturated-fat_100g']);
    const fiber   = num(n.fiber_serving)           ?? num(n.fiber_100g);
    // OFF reports sodium in grams; convert to mg.
    const sodium  = (() => {
        const g = num(n.sodium_serving) ?? num(n.sodium_100g);
        return g == null ? null : Math.round(g * 1000);
    })();

    const image = off.image_front_url || off.image_url || off.image_front_small_url || null;

    return {
        id: `off:${off.code}`,
        barcode: off.code,
        name,
        brand,
        category: pickCategory(off),
        image_url: image,
        serving_size: off.serving_size ?? null,
        calories: cal == null ? null : Math.round(cal),
        protein_g: protein,
        carbs_g: carbs,
        sugar_g: sugar,
        fat_g: fat,
        sat_fat_g: satFat,
        fiber_g: fiber,
        sodium_mg: sodium,
        ingredients_text: off.ingredients_text_en || off.ingredients_text || null,
        ingredient_names: pickIngredientNames(off),
        diet_flags: pickDietFlags(off),
        allergen_flags: pickAllergens(off),
        processing_level: novaToProcessing(off.nova_group),
        base_score: nutriscoreToBase(off.nutriscore_grade),
    };
}
