// Mission §5 — Smart Alternatives ranker.
//
// Same category alone is too crude (chips and pretzels are both "snacks" but
// feel nothing alike). This ranker scores candidates on three axes:
//
//   1. Type-token overlap        — chips→chips, cola→cola, yogurt→yogurt
//   2. Sensory profile (taste)   — sweet/salty/umami signals from name + macros
//   3. Macro similarity          — products with similar caloric & protein
//                                  density feel like substitutes
//
// Plus a fourth gate: the alternative must be at least as good as the current
// product (lensScore delta >= 0). Otherwise we'd be downgrading the user.

import type { ScoredProduct } from './types';

// Common product type / form-factor tokens. Order matters here — more
// specific tokens come first so "protein bar" wins over just "bar".
const TYPE_TOKENS = [
    // beverages
    'cola', 'soda', 'sparkling water', 'mineral water', 'water',
    'energy drink', 'sports drink', 'juice', 'smoothie',
    'coffee', 'tea', 'kombucha', 'milk', 'oat milk', 'almond milk',
    // snacks / form factors
    'chips', 'crisps', 'crackers', 'pretzels', 'popcorn',
    'energy bar', 'protein bar', 'granola bar', 'bar',
    'cookies', 'biscuits', 'wafers', 'brownies',
    // breakfast
    'oats', 'oatmeal', 'granola', 'cereal', 'muesli',
    // dairy
    'yogurt', 'kefir', 'cheese', 'butter', 'cream',
    // pantry
    'olive oil', 'coconut oil', 'oil', 'sauce', 'dressing', 'spread', 'nut butter', 'butter',
    // proteins
    'whey protein', 'plant protein', 'protein powder', 'protein',
    'jerky', 'tuna', 'salmon',
    // produce / staples
    'rice', 'pasta', 'bread', 'tortilla',
];

const FLAVOR_TOKENS = [
    'chocolate', 'cocoa', 'vanilla', 'strawberry', 'raspberry', 'blueberry',
    'banana', 'mango', 'orange', 'lemon', 'lime', 'apple', 'cherry',
    'peanut', 'almond', 'cashew', 'hazelnut', 'coconut',
    'cinnamon', 'caramel', 'honey', 'maple',
    'mint', 'matcha', 'green tea',
    'salt', 'salted', 'sea salt', 'bbq', 'barbecue', 'sour cream', 'ranch',
    'spicy', 'hot', 'jalapeno', 'cheddar',
];

function findTokens(name: string, vocab: string[]): string[] {
    const lower = name.toLowerCase();
    const hits = vocab.filter(t => lower.includes(t));
    // Prefer the longest match in each "family" — "energy bar" wins over "bar"
    return Array.from(new Set(hits)).sort((a, b) => b.length - a.length);
}

function macroSimilarity(a: ScoredProduct, b: ScoredProduct): number {
    // Compare per-serving macro profile. We score on caloric density + sugar
    // share + protein share. Ratio min/max gives 0..1 per axis; average them.
    const axes: number[] = [];
    const pairs: Array<[number | null, number | null]> = [
        [a.calories, b.calories],
        [a.sugar_g, b.sugar_g],
        [a.protein_g, b.protein_g],
        [a.fat_g, b.fat_g],
    ];
    for (const [x, y] of pairs) {
        if (x == null || y == null) continue;
        const max = Math.max(Math.abs(x), Math.abs(y), 1);
        const ratio = 1 - Math.abs(x - y) / max;
        axes.push(Math.max(0, ratio));
    }
    if (axes.length === 0) return 0.5;
    return axes.reduce((s, n) => s + n, 0) / axes.length;
}

// Rough sweet-vs-savory tilt from the data. Returns -1 (savory) to +1 (sweet).
function tasteAxis(p: ScoredProduct): number {
    const sugar = p.sugar_g ?? 0;
    const sodium = p.sodium_mg ?? 0;
    const sweet = sugar / 10;        // 10g sugar ≈ "sweet"
    const savory = sodium / 300;     // 300mg sodium ≈ "savory"
    const total = sweet + savory;
    if (total === 0) return 0;
    return (sweet - savory) / total;
}

// Score how similar a candidate is to the current product in "what kind of
// food is this" terms. Returns 0..1. Higher = better substitute.
function similarityScore(current: ScoredProduct, candidate: ScoredProduct): number {
    let score = 0;
    let weight = 0;

    // Same category baseline (broad bucket).
    if (current.category && current.category === candidate.category) {
        score += 0.25;
    }
    weight += 0.25;

    // Type-token overlap (chips↔chips). The strongest substitute signal.
    const curTypes = findTokens(current.name, TYPE_TOKENS);
    const candTypes = findTokens(candidate.name, TYPE_TOKENS);
    if (curTypes.length > 0) {
        const overlap = curTypes.filter(t => candTypes.includes(t));
        if (overlap.length > 0) score += 0.40;
        else if (current.category === candidate.category) score += 0.10;
    }
    weight += 0.40;

    // Flavor overlap (chocolate↔chocolate).
    const curFlavors = findTokens(current.name, FLAVOR_TOKENS);
    const candFlavors = findTokens(candidate.name, FLAVOR_TOKENS);
    if (curFlavors.length > 0 && candFlavors.some(f => curFlavors.includes(f))) {
        score += 0.10;
    }
    weight += 0.10;

    // Sweet/savory axis — keep the user in the same lane.
    const tasteCur = tasteAxis(current);
    const tasteCand = tasteAxis(candidate);
    const tasteDelta = Math.abs(tasteCur - tasteCand);
    score += Math.max(0, 0.10 - tasteDelta * 0.10);
    weight += 0.10;

    // Macro similarity (caloric density, sugar, protein, fat).
    score += macroSimilarity(current, candidate) * 0.15;
    weight += 0.15;

    return weight === 0 ? 0 : score / weight;
}

// Generate the row subtitle that explains why this feels like a substitute.
function buildMatchReason(current: ScoredProduct, candidate: ScoredProduct): string {
    const curTypes = findTokens(current.name, TYPE_TOKENS);
    const candTypes = findTokens(candidate.name, TYPE_TOKENS);
    const sharedType = curTypes.find(t => candTypes.includes(t));

    const curFlavors = findTokens(current.name, FLAVOR_TOKENS);
    const candFlavors = findTokens(candidate.name, FLAVOR_TOKENS);
    const sharedFlavor = curFlavors.find(f => candFlavors.includes(f));

    if (sharedType && sharedFlavor) {
        return `Same ${sharedType} · ${sharedFlavor} flavor`;
    }
    if (sharedType) {
        // Map the type to a sensory hook where possible.
        const sensory = SENSORY_HOOK[sharedType] ?? null;
        return sensory ? `Same ${sharedType} · ${sensory}` : `Same ${sharedType}`;
    }
    if (sharedFlavor) {
        return `Similar ${sharedFlavor} flavor profile`;
    }
    if (current.category && current.category === candidate.category) {
        return `Same use case · ${(current.category ?? '').replace(/-/g, ' ')}`;
    }
    return 'Similar profile';
}

const SENSORY_HOOK: Record<string, string> = {
    chips:   'same crunch',
    crisps:  'same crunch',
    crackers:'same crunch',
    pretzels:'same salty crunch',
    popcorn: 'same airy crunch',
    cookies: 'same sweet bite',
    biscuits:'same sweet bite',
    cola:    'same fizzy lift',
    soda:    'same fizzy lift',
    yogurt:  'same creamy texture',
    kefir:   'same creamy texture',
    'protein bar': 'same satiety',
    'energy bar':  'same satiety',
    'granola bar': 'same satiety',
    bar:     'same satiety',
    oats:    'same warm bowl',
    oatmeal: 'same warm bowl',
    cereal:  'same morning ritual',
    granola: 'same crunchy breakfast',
};

const MAX_ALTERNATIVES = 3;
const MIN_SIMILARITY = 0.35;
const MIN_IMPROVEMENT = 0;            // alt must be at least as good as current

export function rankAlternatives(
    current: ScoredProduct,
    candidates: ScoredProduct[],
): ScoredProduct[] {
    const ranked = candidates
        .filter(c => c.id !== current.id)
        .map(c => ({
            product: c,
            similarity: similarityScore(current, c),
            improvement: c.lensScore - current.lensScore,
        }))
        .filter(r => r.improvement >= MIN_IMPROVEMENT)
        .filter(r => r.similarity >= MIN_SIMILARITY)
        // Combine similarity (substitute fit) and improvement (better choice).
        // Similarity weighted higher so we don't push wildly different products
        // just because they score better.
        .sort((a, b) => {
            const sa = a.similarity * 70 + a.improvement * 0.6;
            const sb = b.similarity * 70 + b.improvement * 0.6;
            return sb - sa;
        });

    return ranked
        .slice(0, MAX_ALTERNATIVES)
        .map(r => ({ ...r.product, matchReason: buildMatchReason(current, r.product) }));
}
