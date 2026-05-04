'use client';

import { Sparkles, Info, ShieldCheck, ShieldAlert, FlaskConical } from 'lucide-react';
import type { ScoredProduct, Ingredient } from '../../lib/types';
import { ProductImage } from './ProductImage';
import { DecisionStatement } from './DecisionStatement';

// Reason rows. We removed the "AlertCircle (!)" alarmist icon for negatives —
// they now share Info with warnings, and the colored surface communicates
// severity calmly. Negatives use olive (cool severity), warnings use amber
// (soft caution), positives use leaf-green.
const reasonIcon = {
    positive: Sparkles,
    warning: Info,
    negative: Info,
};
const reasonColor = {
    positive: 'text-lens-leaf bg-lens-leafSoft',
    warning: 'text-amber-700 bg-amber-50',
    negative: 'text-lens-olive bg-lens-oliveSoft',
};

const safetyMeta = {
    safe:         { label: 'Safe',      color: 'bg-lens-leafSoft text-lens-leaf border-lens-leaf/30' },
    questionable: { label: 'Caution',   color: 'bg-amber-50 text-amber-700 border-amber-200' },
    harmful:      { label: 'Limit',     color: 'bg-lens-oliveSoft text-lens-olive border-lens-oliveBorder' },
} as const;

export function ProductDetail({ product }: { product: ScoredProduct }) {
    return (
        <div className="bg-lens-surface rounded-3xl shadow-lens border border-lens-beige/60 overflow-hidden">
            <div className="p-6 pb-5 flex items-start gap-4">
                <ProductImage src={product.image_url} alt={product.name} size="lg" />
                <div className="flex-1 min-w-0">
                    {product.brand && (
                        <p className="text-[10px] font-medium text-lens-leaf uppercase tracking-[0.2em] mb-1">{product.brand}</p>
                    )}
                    <h2 className="text-xl font-medium text-lens-ink leading-tight">{product.name}</h2>
                    {product.serving_size && (
                        <p className="text-xs text-lens-muted mt-1 mb-3">Per {product.serving_size}</p>
                    )}
                    {/* Decision statement replaces the bare 0–100 ScoreRing as
                        the headline answer. Numeric score still drives sorting
                        + alternatives logic internally. */}
                    <DecisionStatement verdict={product.verdict} statement={product.decisionStatement} />
                </div>
            </div>

            <NutritionPanel product={product} />

            {product.reasons.length > 0 && (
                <div className="px-6 pb-5 space-y-2">
                    <div className="flex items-center gap-2 mb-2">
                        <Sparkles className="w-3.5 h-3.5 text-lens-leaf" />
                        <p className="text-[10px] font-semibold text-lens-muted uppercase tracking-[0.2em]">Why</p>
                    </div>
                    {product.reasons.slice(0, 5).map((r, i) => {
                        const Icon = reasonIcon[r.kind];
                        return (
                            <div key={i} className={`flex gap-2.5 p-3 rounded-2xl ${reasonColor[r.kind]}`}>
                                <Icon className="w-4 h-4 flex-shrink-0 mt-0.5" />
                                <p className="text-xs leading-relaxed">{r.text}</p>
                            </div>
                        );
                    })}
                </div>
            )}

            <AdditivesPanel flagged={product.flaggedIngredients} processing={product.processing_level} />
        </div>
    );
}

function NutritionPanel({ product }: { product: ScoredProduct }) {
    const cells: { label: string; value: string | number }[] = [
        { label: 'Cal',      value: product.calories ?? '—' },
        { label: 'Protein',  value: fmt(product.protein_g, 'g') },
        { label: 'Carbs',    value: fmt(product.carbs_g,   'g') },
        { label: 'Sugar',    value: fmt(product.sugar_g,   'g') },
        { label: 'Fat',      value: fmt(product.fat_g,     'g') },
        { label: 'Sat fat',  value: fmt(product.sat_fat_g, 'g') },
        { label: 'Fiber',    value: fmt(product.fiber_g,   'g') },
        { label: 'Sodium',   value: fmt(product.sodium_mg, 'mg') },
    ].filter(c => c.value !== '—' || c.label === 'Cal');

    return (
        <div className="px-6 mb-5">
            <p className="text-[10px] font-semibold text-lens-muted uppercase tracking-[0.2em] mb-2">Nutrition</p>
            <div className="grid grid-cols-4 gap-2">
                {cells.map(c => (
                    <div key={c.label} className="bg-lens-bg rounded-2xl p-3 text-center">
                        <p className="text-[9px] font-medium text-lens-muted uppercase tracking-widest">{c.label}</p>
                        <p className="text-sm font-medium text-lens-ink mt-0.5">{c.value}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}

function AdditivesPanel({ flagged, processing }: {
    flagged: Ingredient[];
    processing: string | null;
}) {
    const harmful = flagged.filter(i => i.safety_level === 'harmful').length;
    const caution = flagged.filter(i => i.safety_level === 'questionable').length;
    const riskLabel =
        harmful > 0 ? 'Limit' :
        caution > 0 ? 'Some caution' :
        'Clean label';
    const riskColor =
        harmful > 0 ? 'text-lens-olive' :
        caution > 0 ? 'text-amber-700' :
        'text-lens-leaf';
    const RiskIcon = harmful > 0 ? ShieldAlert : ShieldCheck;

    return (
        <div className="px-6 pb-5">
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    <FlaskConical className="w-3.5 h-3.5 text-lens-leaf" strokeWidth={1.7} />
                    <p className="text-[10px] font-semibold text-lens-muted uppercase tracking-[0.2em]">Additives risk</p>
                </div>
                <div className={`flex items-center gap-1.5 ${riskColor}`}>
                    <RiskIcon className="w-3.5 h-3.5" strokeWidth={1.7} />
                    <span className="text-[10px] font-medium uppercase tracking-[0.15em]">{riskLabel}</span>
                </div>
            </div>

            {flagged.length === 0 ? (
                <div className="bg-lens-leafSoft rounded-2xl p-3 text-xs text-lens-leaf">
                    No additives or processing risks detected.
                    {processing === 'low' && ' Minimally processed.'}
                </div>
            ) : (
                <div className="flex flex-wrap gap-1.5">
                    {flagged.map(i => {
                        const meta = safetyMeta[(i.safety_level ?? 'safe') as keyof typeof safetyMeta];
                        return (
                            <span
                                key={i.id}
                                title={i.description ?? undefined}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium border ${meta.color}`}
                            >
                                <span className="w-1 h-1 rounded-full bg-current" />
                                {i.display_name ?? i.name}
                                <span className="opacity-60 text-[9px] uppercase tracking-wider ml-1">{meta.label}</span>
                            </span>
                        );
                    })}
                </div>
            )}

            {processing && (
                <p className="text-[10px] text-lens-muted mt-2">
                    Processing level: <span className="text-lens-ink capitalize">{processing}</span>
                </p>
            )}
        </div>
    );
}

function fmt(n: number | null | undefined, suffix: string): string {
    if (n === null || n === undefined) return '—';
    return `${n}${suffix}`;
}
