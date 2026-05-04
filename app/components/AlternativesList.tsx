'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronUp } from 'lucide-react';
import type { ScoredProduct } from '../../lib/types';
import { ProductImage } from './ProductImage';

// Mission §5 — Better Alternatives.
// Max 3 results. Same product category (proxy for same use case / texture /
// taste profile). Each row carries an optional "Why choose this?" expand that
// generates a short comparative reason vs the current product (lower sugar,
// fewer flagged ingredients, lower processing, etc.).

const MAX_ALTERNATIVES = 3;

export function AlternativesList({
    items,
    current,
    onPick,
}: {
    items: ScoredProduct[];
    /** Optional — when provided, "Why choose this?" cites concrete deltas vs `current`. */
    current?: ScoredProduct;
    onPick?: (p: ScoredProduct) => void;
}) {
    // Cap to 3, ranked by lensScore. We trust scoring.ts to apply the user's
    // profile, so highest score = best fit for THIS user (not a generic best).
    const top = useMemo(
        () => [...items].sort((a, b) => b.lensScore - a.lensScore).slice(0, MAX_ALTERNATIVES),
        [items],
    );

    if (top.length === 0) return null;

    return (
        <div className="bg-lens-surface rounded-3xl shadow-lensSoft border border-lens-beige/60 p-5">
            <p className="text-[10px] font-semibold text-lens-muted uppercase tracking-[0.2em] mb-1">Better alternatives</p>
            <p className="text-[10px] text-lens-muted/80 mb-3">Same category, better profile for you.</p>

            <div className="space-y-2">
                {top.map(alt => (
                    <AltRow
                        key={alt.id}
                        alt={alt}
                        current={current}
                        onPick={onPick ? () => onPick(alt) : undefined}
                    />
                ))}
            </div>
        </div>
    );
}

function AltRow({
    alt,
    current,
    onPick,
}: {
    alt: ScoredProduct;
    current?: ScoredProduct;
    onPick?: () => void;
}) {
    const [open, setOpen] = useState(false);
    const reasons = useMemo(() => (current ? whyChooseThis(alt, current) : []), [alt, current]);

    return (
        <div className="bg-lens-bg rounded-2xl overflow-hidden">
            <div className="flex items-center gap-3 p-3">
                <ProductImage src={alt.image_url} alt={alt.name} size="md" />
                <button
                    onClick={onPick}
                    className="flex-1 min-w-0 text-left group"
                >
                    <p className="text-sm font-medium text-lens-ink truncate">{alt.name}</p>
                    {alt.matchReason && (
                        <p className="text-[10px] text-lens-leaf/80 truncate font-medium">{alt.matchReason}</p>
                    )}
                    <p className="text-[10px] text-lens-muted truncate">
                        {alt.brand}
                        {alt.decisionStatement && <span> · {alt.decisionStatement}</span>}
                    </p>
                </button>
                {onPick && (
                    <button
                        onClick={onPick}
                        className="w-8 h-8 rounded-full hover:bg-lens-leafSoft flex items-center justify-center transition-colors"
                        aria-label="Open alternative"
                    >
                        <ArrowUpRight className="w-4 h-4 text-lens-muted" />
                    </button>
                )}
            </div>

            {reasons.length > 0 && (
                <>
                    <button
                        onClick={() => setOpen(o => !o)}
                        className="w-full px-3 pb-3 flex items-center justify-between text-[10px] uppercase tracking-[0.15em] text-lens-muted hover:text-lens-leaf transition-colors"
                    >
                        <span>Why choose this?</span>
                        {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    {open && (
                        <div className="px-3 pb-3 space-y-1.5 border-t border-lens-beige/60 pt-3">
                            {reasons.map((r, i) => (
                                <div key={i} className="flex gap-2 items-start">
                                    <span className="w-1 h-1 rounded-full bg-lens-leaf mt-1.5 flex-shrink-0" />
                                    <p className="text-xs text-lens-ink/85 leading-relaxed">{r}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

// Generate concrete, factual reasons to choose the alternative over the
// current product. We only emit a reason when the data clearly supports it.
function whyChooseThis(alt: ScoredProduct, current: ScoredProduct): string[] {
    const reasons: string[] = [];

    // Score delta — the personalized fit improvement.
    const scoreDelta = alt.lensScore - current.lensScore;
    if (scoreDelta >= 8) {
        reasons.push(`Scores ${scoreDelta} points better for your profile.`);
    }

    // Sugar reduction.
    const altSugar = alt.sugar_g ?? 0;
    const curSugar = current.sugar_g ?? 0;
    if (curSugar > 0 && altSugar < curSugar - 1) {
        const pct = Math.round(((curSugar - altSugar) / curSugar) * 100);
        reasons.push(`${pct}% less sugar (${altSugar}g vs ${curSugar}g).`);
    }

    // Saturated fat reduction.
    const altSat = alt.sat_fat_g ?? 0;
    const curSat = current.sat_fat_g ?? 0;
    if (curSat > 1 && altSat < curSat - 0.5) {
        reasons.push(`Lower saturated fat (${altSat}g vs ${curSat}g).`);
    }

    // Protein gain (relevant for muscle / energy goals).
    const altProtein = alt.protein_g ?? 0;
    const curProtein = current.protein_g ?? 0;
    if (altProtein > curProtein + 2) {
        reasons.push(`More protein (${altProtein}g vs ${curProtein}g).`);
    }

    // Fiber gain.
    const altFiber = alt.fiber_g ?? 0;
    const curFiber = current.fiber_g ?? 0;
    if (altFiber > curFiber + 1) {
        reasons.push(`More fiber (${altFiber}g vs ${curFiber}g).`);
    }

    // Cleaner label.
    const altFlagged = alt.flaggedIngredients.length;
    const curFlagged = current.flaggedIngredients.length;
    if (altFlagged < curFlagged) {
        const diff = curFlagged - altFlagged;
        reasons.push(`Cleaner label — ${diff} fewer flagged ingredient${diff === 1 ? '' : 's'}.`);
    }

    // Processing level improvement.
    const procRank: Record<string, number> = { low: 0, medium: 1, high: 2 };
    const altP = alt.processing_level ? procRank[alt.processing_level] : null;
    const curP = current.processing_level ? procRank[current.processing_level] : null;
    if (altP != null && curP != null && altP < curP) {
        reasons.push(`Less processed (${alt.processing_level} vs ${current.processing_level}).`);
    }

    // Diet alignment improvement.
    if (alt.verdict === 'good' && current.verdict !== 'good') {
        reasons.push('Fits your profile better overall.');
    }

    return reasons.slice(0, 4);
}
