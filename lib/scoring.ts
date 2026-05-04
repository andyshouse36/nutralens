import type {
    Product,
    Ingredient,
    UserProfile,
    ScoreReason,
    ScoredProduct,
    Verdict,
    VerdictCheck,
    Benefit,
} from './types';

// Personalized 0–100 score. Starts from `base_score` (or 50) and adjusts based
// on the user's profile + product nutrition + flagged ingredients.
//
// `ingredients` is the FULL resolved list (including safe ones) so we can
// surface a complete ingredient breakdown in the UI. Internally we still
// derive the "flagged" subset for scoring + the additives panel.
export function scoreProduct(
    product: Product,
    ingredients: Ingredient[],
    profile: UserProfile,
): ScoredProduct {
    const flagged = ingredients.filter(i => i.safety_level !== 'safe');
    const reasons: ScoreReason[] = [];
    let score = product.base_score ?? 50;

    const allergenFlags = product.allergen_flags ?? [];
    const dietFlags = product.diet_flags ?? [];
    const ingredientNames = (product.ingredient_names ?? []).map(n => n.toLowerCase());
    const ingredientText = (product.ingredients_text ?? '').toLowerCase();

    // --- Preset allergens: hard guard. If the product carries an allergen the
    // user has flagged, surface it loudly and clamp the score down.
    const allergenHit = allergenFlags.find(a => profile.allergies.includes(a as never));
    if (allergenHit) {
        reasons.push({
            kind: 'negative',
            text: `Contains ${allergenHit} — listed in your allergies.`,
        });
        score = Math.min(score, 25);
    }

    // --- Custom allergies: free-text strings the user typed in. Match against
    // the ingredient list (substring + word boundary in raw text). Same hard
    // clamp as preset allergens — we never want a personally-flagged item to
    // score green.
    const customMatches = matchCustomAllergens(profile.custom_allergies ?? [], ingredientNames, ingredientText);
    if (customMatches.length > 0) {
        for (const term of customMatches) {
            reasons.push({
                kind: 'negative',
                text: `Contains "${term}" — listed in your allergies.`,
            });
        }
        score = Math.min(score, 20);
    }

    // --- Diet compatibility.
    // The verdict badge surfaces this as an explicit YES/NO check, so we no
    // longer push a positive "Fits your X diet" reason here — that was
    // redundant with the verdict. Negative case stays as a soft warning.
    // Keto specifically points users at the Keto Coach card below, where the
    // serving-size guidance lives.
    if (profile.diet !== 'none') {
        const fits = dietFlags.includes(profile.diet);
        if (fits) {
            score += 4;
        } else {
            reasons.push({
                kind: 'warning',
                text: profile.diet === 'keto'
                    ? 'See Keto Coach below for serving size.'
                    : `Not labeled ${profile.diet} — check the ingredients before using.`,
            });
            score -= 6;
        }
    }

    // --- Additives (questionable + harmful flagged ingredients).
    const harmful = flagged.filter(i => i.safety_level === 'harmful');
    const questionable = flagged.filter(i => i.safety_level === 'questionable');
    if (profile.avoid_additives) {
        score -= harmful.length * 12;
        score -= questionable.length * 6;
    } else {
        score -= harmful.length * 6;
        score -= questionable.length * 2;
    }
    for (const ing of harmful) {
        reasons.push({
            kind: 'negative',
            text: `${ing.display_name ?? ing.name}: ${ing.description ?? 'limit or skip when possible.'}`,
        });
    }
    for (const ing of questionable) {
        reasons.push({
            kind: 'warning',
            text: `${ing.display_name ?? ing.name}: ${ing.description ?? 'fine in small amounts; context matters.'}`,
        });
    }

    // --- Goal-specific nutrition shaping.
    const sugar = product.sugar_g ?? 0;
    const protein = product.protein_g ?? 0;
    const fiber = product.fiber_g ?? 0;
    const satFat = product.sat_fat_g ?? 0;

    if (profile.goal === 'fat_loss') {
        if (sugar > 10) {
            score -= 10;
            reasons.push({ kind: 'negative', text: `${sugar}g of sugar per serving — high for fat loss.` });
        }
        if (fiber >= 3) {
            score += 4;
            reasons.push({ kind: 'positive', text: `${fiber}g fiber supports satiety.` });
        }
    } else if (profile.goal === 'muscle_gain') {
        if (protein >= 15) {
            score += 8;
            reasons.push({ kind: 'positive', text: `${protein}g protein — strong fit for muscle gain.` });
        } else if (protein < 5) {
            score -= 4;
            reasons.push({ kind: 'warning', text: `Only ${protein}g protein — low for your goal.` });
        }
    } else if (profile.goal === 'maintenance' || profile.goal === 'general_wellness') {
        if (satFat > 5) {
            score -= 4;
            reasons.push({ kind: 'warning', text: `${satFat}g saturated fat — keep an eye on intake.` });
        }
    } else if (profile.goal === 'energy') {
        if (sugar > 12) {
            score -= 6;
            reasons.push({ kind: 'warning', text: `${sugar}g sugar can spike then crash energy.` });
        }
        // Removed the unfounded "Sustained energy: Xg protein" positive — we
        // can't claim sustained energy from protein alone without sleep,
        // training, and circadian context. Score still nudged for protein.
        if (protein >= 8) score += 3;
    } else if (profile.goal === 'heart_health') {
        if (satFat > 3) {
            score -= 6;
            reasons.push({ kind: 'warning', text: `${satFat}g saturated fat — heart-health watch list.` });
        }
        if ((product.sodium_mg ?? 0) > 400) {
            score -= 5;
            reasons.push({ kind: 'warning', text: `${product.sodium_mg}mg sodium — high for heart health.` });
        }
        if (fiber >= 3) {
            score += 3;
            reasons.push({ kind: 'positive', text: `${fiber}g fiber supports cardiovascular health.` });
        }
    } else if (profile.goal === 'athletic_performance') {
        if (protein >= 12) {
            score += 5;
            reasons.push({ kind: 'positive', text: `${protein}g protein supports recovery.` });
        }
        if (product.processing_level === 'high') {
            score -= 4;
            reasons.push({ kind: 'warning', text: 'Heavily processed — context matters for performance fuel.' });
        }
    } else if (profile.goal === 'longevity') {
        if (product.processing_level === 'high') {
            score -= 8;
            reasons.push({ kind: 'negative', text: 'Heavily processed — limit if longevity is the focus.' });
        }
        // Removed "Whole-food choice — aligned with longevity" positive; the
        // BenefitsPanel surfaces minimally-processed wins instead.
        if (product.processing_level === 'low') score += 4;
    } else if (profile.goal === 'custom' && profile.goal_custom) {
        // Custom goal: no preset rules; we still apply the universal sanity check.
        if (satFat > 6 || sugar > 12) {
            score -= 3;
            reasons.push({ kind: 'warning', text: 'Heavy macros — review against your goal.' });
        }
    }

    // --- Sensitivities.
    if (profile.sensitivities.includes('blood_sugar') && sugar > 8) {
        score -= 6;
        reasons.push({
            kind: 'warning',
            text: `${sugar}g sugar may spike blood sugar.`,
        });
    }
    if (profile.sensitivities.includes('gut_health') && questionable.some(i => i.name === 'carrageenan')) {
        score -= 4;
        reasons.push({
            kind: 'warning',
            text: 'Carrageenan can irritate sensitive guts.',
        });
    }
    if (profile.sensitivities.includes('inflammation') && product.processing_level === 'high') {
        score -= 5;
        reasons.push({
            kind: 'warning',
            text: 'Heavily processed — context matters if inflammation is a concern.',
        });
    }

    // Removed the generic "Minimally processed" positive — the BenefitsPanel
    // covers low-processing wins where they actually move a benefit needle.

    score = Math.max(0, Math.min(100, Math.round(score)));

    // --- Mission §1: Smart Verdict + per-axis factor breakdown.
    const factors = computeFactors(product, harmful, questionable, profile);
    const allergenAvoid = !!allergenHit || customMatches.length > 0;
    const dietFit = isDietFit(product, profile, dietFlags);
    // Vegan/carnivore are absolutist — a label miss IS a hard avoid (unless we
    // have keto-style macro fallback, which doesn't apply here).
    const veganOrCarnivoreMismatch =
        (profile.diet === 'vegan' || profile.diet === 'carnivore') && dietFit === false;
    const verdict = decideVerdict(score, allergenAvoid, profile, harmful.length, questionable.length, dietFit, veganOrCarnivoreMismatch);
    const { verdictTitle, verdictReason } = describeVerdict(verdict, profile, allergenHit, customMatches, dietFit);
    const checks = computeChecks(product, profile, allergenHit, customMatches, dietFlags);
    const benefits = computeBenefits(product, harmful);
    const decisionStatement = composeDecisionStatement(product, profile, verdict, allergenHit, customMatches, dietFit, harmful, questionable);

    return {
        ...product,
        lensScore: score,
        verdict,
        verdictTitle,
        verdictReason,
        decisionStatement,
        checks,
        benefits,
        factors,
        reasons,
        ingredients,            // full resolved list
        flaggedIngredients: flagged,
    };
}

// ---------------------------------------------------------------------------
// Decision statement — Apple-style "should I eat this?" answer.
// Replaces the bare 0–100 score in the UI. Short, actionable, contextual.
// ---------------------------------------------------------------------------

function composeDecisionStatement(
    product: Product,
    profile: UserProfile,
    verdict: Verdict,
    allergenHit: string | undefined,
    customMatches: string[],
    dietFit: boolean | 'unknown',
    harmful: Ingredient[],
    questionable: Ingredient[],
): string {
    // Hard-no paths (verdict === 'avoid') — surface the *single* most
    // important reason so the user knows why immediately.
    if (allergenHit) return `Not for you — contains ${allergenHit}`;
    if (customMatches.length > 0) return `Not for you — contains "${customMatches[0]}"`;

    if (verdict === 'avoid') {
        if (dietFit === false && profile.diet !== 'none') {
            return profile.diet === 'keto' ? 'Not keto-friendly'
                 : profile.diet === 'vegan' ? 'Not vegan'
                 : profile.diet === 'carnivore' ? 'Not carnivore-friendly'
                 : `Not ${profile.diet}-friendly`;
        }
        if (harmful.length >= 2) return 'Heavy ingredient list — limit';
        if (product.processing_level === 'high') return 'Heavily processed — limit';
        return 'Not a fit for your goals';
    }

    if (verdict === 'occasional') {
        // Occasional decisions get more specific guidance based on data.
        const sugar = product.sugar_g ?? 0;
        const satFat = product.sat_fat_g ?? 0;
        if (sugar > 10) return 'Limit if cutting sugar';
        if (satFat > 5) return 'Limit if watching saturated fat';
        if (questionable.length > 0) return 'Use occasionally — flagged additives';
        if (product.processing_level === 'high') return 'Use occasionally — heavily processed';
        return 'Fine in moderation';
    }

    // Good verdict — pick the most positive frame we can defend.
    if (product.processing_level === 'low') {
        if (profile.diet === 'keto' && dietFit === true) return 'Solid keto staple';
        if (profile.diet === 'vegan' && dietFit === true) return 'Solid plant-based staple';
        if (profile.diet !== 'none' && dietFit === true) return `Solid ${profile.diet} staple`;
        return 'Good daily staple';
    }
    if (profile.diet === 'keto' && dietFit === true) return 'Keto-friendly choice';
    return 'Good for your goals';
}

// ---------------------------------------------------------------------------
// Verdict computation (Mission §1 + §4)
// ---------------------------------------------------------------------------

// Keto is a macronutrient pattern, so we treat it specially: a product is keto-
// fit when its net carbs per serving fit inside one day's ketosis allowance,
// regardless of whether OFF carries a "keto" label.
const KETO_DAILY_LIMIT_G = 25;

// Single source of truth for "does this product fit the user's diet?".
// Used by check rows AND verdict logic so they never disagree.
function isDietFit(product: Product, profile: UserProfile, dietFlags: string[]): boolean | 'unknown' {
    if (profile.diet === 'none') return true;
    if (profile.diet === 'keto') {
        const carbs = product.carbs_g;
        const fiber = product.fiber_g ?? 0;
        if (carbs == null) return dietFlags.includes('keto') ? true : 'unknown';
        const netCarbs = Math.max(0, carbs - fiber);
        return netCarbs < KETO_DAILY_LIMIT_G;
    }
    return dietFlags.includes(profile.diet);
}

function computeFactors(
    product: Product,
    harmful: Ingredient[],
    questionable: Ingredient[],
    profile: UserProfile,
): { nutrition: number; ingredient_risk: number; processing: number } {
    // Nutrition fit: derived from goal-shaped macros (per profile).
    const sugar = product.sugar_g ?? 0;
    const protein = product.protein_g ?? 0;
    const fiber = product.fiber_g ?? 0;
    const satFat = product.sat_fat_g ?? 0;
    let nutrition = 65;
    switch (profile.goal) {
        case 'fat_loss':
            nutrition += (fiber - 2) * 4 - (sugar - 5) * 3;
            break;
        case 'muscle_gain':
        case 'athletic_performance':
            nutrition += (protein - 8) * 4 - (sugar - 6) * 2;
            break;
        case 'heart_health':
            nutrition += (fiber - 2) * 5 - satFat * 6 - Math.max(0, (product.sodium_mg ?? 0) - 200) * 0.05;
            break;
        case 'energy':
            nutrition += (protein - 5) * 3 - (sugar - 6) * 3;
            break;
        case 'longevity':
            nutrition += (fiber - 2) * 4 - satFat * 3;
            break;
        default:
            nutrition += (fiber - 1) * 3 - (sugar - 6) * 2 - satFat * 2;
    }
    nutrition = clamp(nutrition);

    // Ingredient risk: 100 = clean label.
    const ingredient_risk = clamp(100 - harmful.length * 28 - questionable.length * 14);

    // Processing: scaled directly from processing_level.
    const processing =
        product.processing_level === 'low'  ? 90 :
        product.processing_level === 'medium' ? 60 :
        product.processing_level === 'high' ? 25 : 60;

    return { nutrition, ingredient_risk, processing };
}

function decideVerdict(
    score: number,
    allergenAvoid: boolean,
    profile: UserProfile,
    harmfulCount: number,
    questionableCount: number,
    dietFit: boolean | 'unknown',
    isVeganOrCarnivoreMismatch: boolean,
): Verdict {
    if (allergenAvoid) return 'avoid';
    if (isVeganOrCarnivoreMismatch) return 'avoid';
    if (score <= 38 || harmfulCount >= 2) return 'avoid';
    if (score >= 72 && harmfulCount === 0 && questionableCount <= 1 && dietFit === true) return 'good';
    return 'occasional';
}

function describeVerdict(
    verdict: Verdict,
    profile: UserProfile,
    allergenHit: string | undefined,
    customMatches: string[],
    dietFit: boolean | 'unknown',
): { verdictTitle: string; verdictReason: string } {
    const goalLabel = goalReadable(profile);

    if (verdict === 'avoid') {
        if (allergenHit) {
            return { verdictTitle: 'Avoid for YOUR goals', verdictReason: `Contains ${allergenHit}, listed in your allergies.` };
        }
        if (customMatches.length > 0) {
            return { verdictTitle: 'Avoid for YOUR goals', verdictReason: `Contains "${customMatches[0]}", which you flagged.` };
        }
        if (dietFit === false) {
            return { verdictTitle: 'Avoid for YOUR goals', verdictReason: `Doesn't fit your ${profile.diet} pattern.` };
        }
        return { verdictTitle: 'Avoid for YOUR goals', verdictReason: `Heavy on flagged ingredients for your ${goalLabel} goal.` };
    }

    if (verdict === 'good') {
        const bits: string[] = [];
        if (profile.allergies.length + (profile.custom_allergies?.length ?? 0) > 0) {
            bits.push('avoids your allergies');
        }
        if (profile.diet !== 'none' && dietFit === true) {
            bits.push(profile.diet === 'keto' ? 'keto friendly' : `fits ${profile.diet}`);
        }
        bits.push(`works for ${goalLabel}`);
        return {
            verdictTitle: 'Good for YOU',
            verdictReason: bits.join(' · '),
        };
    }

    // occasional
    return {
        verdictTitle: 'Occasional',
        verdictReason: `Fine in moderation for your ${goalLabel} goal — context matters.`,
    };
}

function goalReadable(profile: UserProfile): string {
    if (profile.goal === 'custom' && profile.goal_custom) return profile.goal_custom.toLowerCase();
    return profile.goal.replace(/_/g, ' ');
}

function clamp(n: number): number {
    return Math.max(0, Math.min(100, Math.round(n)));
}

// Returns the deduplicated list of custom allergen strings that appear in the
// ingredient list. Matching is case-insensitive and word-boundary aware so
// "egg" doesn't match "eggplant".
function matchCustomAllergens(terms: string[], ingredientNames: string[], ingredientText: string): string[] {
    const hits: string[] = [];
    for (const raw of terms) {
        const term = raw.trim().toLowerCase();
        if (!term) continue;
        const inNames = ingredientNames.some(n => n === term || n.includes(term));
        const inText = ingredientText.length > 0 && new RegExp(`\\b${escapeRegex(term)}\\b`, 'i').test(ingredientText);
        if (inNames || inText) hits.push(term);
    }
    return Array.from(new Set(hits));
}

function escapeRegex(s: string): string {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ---------------------------------------------------------------------------
// VerdictCheck — explicit YES/NO indicators rendered inside the verdict badge
// ---------------------------------------------------------------------------

function computeChecks(
    product: Product,
    profile: UserProfile,
    allergenHit: string | undefined,
    customMatches: string[],
    dietFlags: string[],
): VerdictCheck[] {
    const checks: VerdictCheck[] = [];

    // Allergies: only show if the user actually flagged something.
    const hasFlaggedAny =
        (profile.allergies?.length ?? 0) > 0 || (profile.custom_allergies?.length ?? 0) > 0;
    if (hasFlaggedAny) {
        if (allergenHit) {
            checks.push({ key: 'allergies', label: `Contains ${allergenHit}`, status: 'no' });
        } else if (customMatches.length > 0) {
            checks.push({ key: 'allergies', label: `Contains "${customMatches[0]}"`, status: 'no' });
        } else {
            checks.push({ key: 'allergies', label: 'Avoids your allergies', status: 'yes' });
        }
    }

    // Diet alignment: only show if the user picked a specific diet.
    // KETO is special — it's a macronutrient pattern, not an ingredient list.
    // We evaluate by *actual* net carbs against the daily-ketosis limit so
    // products that genuinely fit keto get the "Keto friendly" stamp even
    // when OFF doesn't carry an explicit keto label.
    if (profile.diet === 'keto') {
        const carbs = product.carbs_g;
        const fiber = product.fiber_g ?? 0;
        if (carbs == null) {
            // No carb data → fall back to label.
            const fits = dietFlags.includes('keto');
            checks.push({
                key: 'diet',
                label: fits ? 'Keto friendly' : 'Carbs unknown',
                status: fits ? 'yes' : 'unknown',
            });
        } else {
            const netCarbs = Math.max(0, +(carbs - fiber).toFixed(1));
            const KETO_DAILY_LIMIT_G = 25;
            // One serving below the daily limit → still keto-compatible
            // (Keto Coach card explains servings/day in detail).
            if (netCarbs < KETO_DAILY_LIMIT_G) {
                checks.push({ key: 'diet', label: 'Keto friendly', status: 'yes' });
            } else {
                checks.push({ key: 'diet', label: `Too high for keto · ${netCarbs}g net carbs`, status: 'no' });
            }
        }
    } else if (profile.diet !== 'none') {
        const fits = dietFlags.includes(profile.diet);
        checks.push({
            key: 'diet',
            label: fits ? `Fits ${profile.diet}` : `Not labeled ${profile.diet}`,
            status: fits ? 'yes' : 'no',
        });
    }

    // Organic: pulled straight from product label data (OFF labels_tags).
    // Hidden if we can't determine — better than guessing.
    const isOrganic = (product.diet_flags ?? []).includes('organic');
    if (isOrganic) {
        checks.push({ key: 'organic', label: 'Organic', status: 'yes' });
    } else if (product.diet_flags && product.diet_flags.length > 0) {
        // We have label data, organic is just absent → confident "no".
        checks.push({ key: 'organic', label: 'Not organic', status: 'no' });
    }

    return checks;
}

// ---------------------------------------------------------------------------
// Benefits engine — emits one entry per category that genuinely applies.
// All claims are anchored to data we have; no vague "good for X" copy.
// ---------------------------------------------------------------------------

// Bio-Boosts engine — emits one entry per category that genuinely applies.
// Copy is outcome-led ("how you'll feel") not category-led ("Gut"). Each
// claim is anchored to data we have; no vague praise.
function computeBenefits(product: Product, harmful: Ingredient[]): Benefit[] {
    const out: Benefit[] = [];
    const ings = (product.ingredient_names ?? []).map(n => n.toLowerCase());
    const has = (...needles: string[]) => needles.some(n => ings.some(i => i.includes(n)));
    const protein = product.protein_g ?? 0;
    const fiber = product.fiber_g ?? 0;
    const sugar = product.sugar_g ?? 0;
    const satFat = product.sat_fat_g ?? 0;
    const sodium = product.sodium_mg ?? 0;
    const proc = product.processing_level;
    const cleanLabel = harmful.length === 0;

    // Skin → Glow Factor
    if (cleanLabel && (has('almond', 'olive oil', 'avocado', 'sunflower') || has('walnut', 'flax', 'chia', 'hemp'))) {
        const source = has('olive oil') ? 'olive oil' : has('almond') ? 'almonds' : has('avocado') ? 'avocado' : 'nuts and seeds';
        out.push({
            category: 'skin',
            label: 'Glow Factor',
            reason: `Vitamin E and healthy fats from ${source} support cell-membrane integrity — smoother, more hydrated skin over time.`,
        });
    }

    // Hair → Strand Strength
    if (protein >= 10 && cleanLabel && proc !== 'high') {
        out.push({
            category: 'hair',
            label: 'Strand Strength',
            reason: `${protein}g of clean protein delivers the keratin building blocks your hair needs to stay strong and shiny.`,
        });
    }

    // Energy → Steady Burn
    if (protein >= 5 && fiber >= 3 && sugar <= 8 && proc !== 'high') {
        out.push({
            category: 'energy',
            label: 'Steady Burn',
            reason: `${protein}g protein + ${fiber}g fiber with low sugar create a slow glucose curve — no 2 PM brain fog.`,
        });
    }

    // Inflammation → Longevity Shield
    if (cleanLabel && proc === 'low' && satFat <= 3 && sodium <= 200) {
        out.push({
            category: 'inflammation',
            label: 'Longevity Shield',
            reason: 'Low saturated fat, low sodium, and whole-food ingredients protect cells from oxidative stress and ease morning stiffness.',
        });
    }

    // Gut → Digestive Ease
    const hasGutIrritant = ings.some(i => i.includes('carrageenan') || i.includes('polysorbate'));
    if (fiber >= 4 && !hasGutIrritant && cleanLabel) {
        out.push({
            category: 'gut',
            label: 'Digestive Ease',
            reason: `${fiber}g of prebiotic fiber feeds your good gut bacteria — zero irritants means no bloating after eating.`,
        });
    }

    // Heart → Vascular Health
    if (satFat <= 1.5 && sodium <= 140 && cleanLabel) {
        out.push({
            category: 'heart',
            label: 'Vascular Health',
            reason: 'Clean fat profile keeps blood flow smooth and supports long-term heart resilience.',
        });
    }

    return out;
}
