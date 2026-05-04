'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, FlaskConical, Plus, Minus } from 'lucide-react';
import type { Ingredient, SafetyLevel } from '../../lib/types';

// Mission §2 — full ingredient context layer.
//
// Replaces both the in-card "Ingredient breakdown" raw-text section and the
// flagged-only IngredientContextList. Renders every ingredient on the label,
// sorted by safety risk (harmful → questionable → unknown → safe), with a
// drop-down for the rest and per-ingredient learn-more (what / why / safety).

const DEFAULT_VISIBLE = 5;

const SAFETY_PRIORITY: Record<SafetyLevel | 'unknown', number> = {
    harmful: 3,
    questionable: 2,
    unknown: 1,
    safe: 0,
};

const VERDICT_FOR_SAFETY: Record<SafetyLevel, { label: string; tone: string; ringTone: string }> = {
    harmful:      { label: 'Limit',      tone: 'bg-lens-oliveSoft text-lens-olive', ringTone: 'border-lens-oliveBorder' },
    questionable: { label: 'Occasional', tone: 'bg-amber-50 text-amber-700',        ringTone: 'border-amber-200' },
    safe:         { label: 'Fine',       tone: 'bg-lens-leafSoft text-lens-leaf',   ringTone: 'border-lens-leaf/30' },
};

const UNKNOWN_VERDICT = { label: 'Limited info', tone: 'bg-lens-bg text-lens-muted', ringTone: 'border-lens-beige' };

type Row = {
    key: string;
    name: string;            // raw label (lowercase, may include qualifiers)
    displayName: string;     // capitalized for UI
    info: Ingredient | null;
    safety: SafetyLevel | 'unknown';
};

export function IngredientBreakdown({
    ingredientsText,
    ingredients,
}: {
    ingredientsText: string | null | undefined;
    ingredients: Ingredient[];
}) {
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    const [showAll, setShowAll] = useState(false);

    const rows = useMemo<Row[]>(() => {
        const parsed = parseIngredientList(ingredientsText ?? '');
        if (parsed.length === 0) return [];

        const lookup = new Map<string, Ingredient>();
        for (const ing of ingredients) lookup.set(ing.name.toLowerCase(), ing);

        // Build rows. For each parsed token, try exact match, then partial.
        const seen = new Set<string>();
        const out: Row[] = [];
        for (const name of parsed) {
            if (seen.has(name)) continue;
            seen.add(name);
            let info = lookup.get(name) ?? null;
            if (!info) {
                // Try a partial: e.g. parsed "olive oil extra virgin" → "olive oil".
                for (const [k, v] of Array.from(lookup.entries())) {
                    if (name.includes(k) || k.includes(name)) { info = v; break; }
                }
            }
            const safety: SafetyLevel | 'unknown' = info?.safety_level ?? 'unknown';
            out.push({
                key: name,
                name,
                displayName: info?.display_name ?? capitalize(name),
                info,
                safety,
            });
        }

        out.sort((a, b) => SAFETY_PRIORITY[b.safety] - SAFETY_PRIORITY[a.safety]);
        return out;
    }, [ingredientsText, ingredients]);

    if (rows.length === 0) return null;

    const visible = showAll ? rows : rows.slice(0, DEFAULT_VISIBLE);
    const hiddenCount = rows.length - visible.length;
    const flaggedCount = rows.filter(r => r.safety === 'harmful' || r.safety === 'questionable').length;

    return (
        <div className="bg-lens-surface rounded-3xl shadow-lensSoft border border-lens-beige/60 p-5">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <FlaskConical className="w-3.5 h-3.5 text-lens-leaf" strokeWidth={1.7} />
                    <p className="text-[10px] font-semibold text-lens-muted uppercase tracking-[0.2em]">Ingredient breakdown</p>
                </div>
                <span className="text-[10px] text-lens-muted">
                    {rows.length} ingredient{rows.length === 1 ? '' : 's'}
                    {flaggedCount > 0 && <span className="text-amber-700"> · {flaggedCount} flagged</span>}
                </span>
            </div>

            <div className="space-y-1.5">
                {visible.map(row => (
                    <Row
                        key={row.key}
                        row={row}
                        open={!!expanded[row.key]}
                        onToggle={() => setExpanded(s => ({ ...s, [row.key]: !s[row.key] }))}
                    />
                ))}
            </div>

            {hiddenCount > 0 && (
                <button
                    onClick={() => setShowAll(true)}
                    className="mt-3 w-full text-center text-[10px] uppercase tracking-[0.2em] text-lens-muted hover:text-lens-leaf transition-colors py-2 rounded-xl border border-lens-beige/60 hover:border-lens-leaf/40"
                >
                    Show all ingredients ({hiddenCount} more)
                </button>
            )}
            {showAll && rows.length > DEFAULT_VISIBLE && (
                <button
                    onClick={() => setShowAll(false)}
                    className="mt-3 w-full text-center text-[10px] uppercase tracking-[0.2em] text-lens-muted hover:text-lens-leaf transition-colors py-2"
                >
                    Show less
                </button>
            )}
        </div>
    );
}

function Row({ row, open, onToggle }: { row: Row; open: boolean; onToggle: () => void }) {
    const verdict = row.safety === 'unknown' ? UNKNOWN_VERDICT : VERDICT_FOR_SAFETY[row.safety as SafetyLevel];
    const Icon = open ? Minus : Plus;

    return (
        <div className="bg-lens-bg rounded-2xl overflow-hidden">
            <button
                onClick={onToggle}
                className="w-full flex items-center gap-3 p-3 text-left"
            >
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-lens-ink truncate">{row.displayName}</p>
                </div>
                <span className={`text-[10px] font-medium uppercase tracking-[0.15em] px-2.5 py-1 rounded-full ${verdict.tone}`}>
                    {verdict.label}
                </span>
                <span className={`w-6 h-6 rounded-full border ${verdict.ringTone} bg-white flex items-center justify-center`}>
                    <Icon className="w-3 h-3 text-lens-muted" strokeWidth={2} />
                </span>
            </button>

            {open && (
                <div className="px-3 pb-3 space-y-2 border-t border-lens-beige/60 pt-3">
                    <Fact label="What it is"   text={row.info?.description ?? unknownDescription(row.name)} />
                    <Fact label="Why it's used" text={row.info?.purpose ?? unknownPurpose(row.name)} />
                    <Fact label="Safety context" text={row.info?.dose_note ?? unknownSafety(row.safety)} />
                </div>
            )}
        </div>
    );
}

function Fact({ label, text }: { label: string; text: string }) {
    return (
        <div>
            <p className="text-[9px] font-semibold text-lens-muted uppercase tracking-[0.2em]">{label}</p>
            <p className="text-xs text-lens-ink/85 leading-relaxed mt-0.5">{text}</p>
        </div>
    );
}

// ---------- Parsing helpers --------------------------------------------------

// Splits a label-style ingredients string into individual ingredient tokens.
// Strips parenthetical sub-lists, lowercases, dedupes, and trims short noise.
function parseIngredientList(text: string): string[] {
    if (!text) return [];
    const cleaned = text.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ');
    const tokens = cleaned
        .split(/[,;]/)
        .map(s => s.trim().toLowerCase())
        .map(s => s.replace(/^\.+|\.+$/g, '').trim())
        .filter(s => s.length >= 2 && s.length <= 60);
    return Array.from(new Set(tokens));
}

function capitalize(s: string): string {
    return s.replace(/\b\w/g, c => c.toUpperCase());
}

// Best-effort copy when the ingredients DB doesn't have this entry yet.
function unknownDescription(name: string): string {
    return `${capitalize(name)} — we don't have detailed info on this ingredient yet.`;
}
function unknownPurpose(name: string): string {
    if (/color|colour|dye/.test(name)) return 'Used to add or stabilize color in food products.';
    if (/flavor|flavour/.test(name))   return 'Used to enhance or simulate a particular taste.';
    if (/preserv/.test(name))           return 'Used to extend shelf life and prevent spoilage.';
    if (/emulsif|stabili[sz]er|thicken/.test(name)) return 'Used to bind or thicken the food matrix.';
    if (/sweet|sugar|syrup/.test(name)) return 'Adds sweetness.';
    return 'Common in packaged food production.';
}
function unknownSafety(safety: 'safe' | 'questionable' | 'harmful' | 'unknown'): string {
    if (safety === 'unknown') return 'No verified safety data on file. Generally treat as occasional unless you know more about it.';
    return 'Context matters — moderation is the rule of thumb.';
}
