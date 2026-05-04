'use client';

import { Flag, ShieldCheck, ShieldAlert, Ban } from 'lucide-react';
import type { Product } from '../../lib/types';

// Keto coach card. Renders only when the user is on keto.
// Logic per the user's spec:
//   • Net carbs per serving = total_carbs - fiber
//   • Daily ketosis-safe limit ≈ 25g net carbs (mid of 20–30g range)
//   • GREEN  → max servings ≥ 3 ("Safe up to N servings/day, stays in ketosis range")
//   • YELLOW → 1–2 max servings ("Limit: N/day, partial ketosis disruption if exceeded")
//   • RED    → 1 serving meets/exceeds daily limit ("Kicks you out of ketosis", recovery 24–72h)
//
// Sugar is shown as a secondary signal, not the headline.

const DAILY_NET_CARBS_GRAMS = 25;

type Status = {
    flag: 'green' | 'yellow' | 'red';
    label: string;
    icon: typeof ShieldCheck;
    surface: string;
    iconBg: string;
    iconColor: string;
    eyebrow: string;
};

const STATUS_META: Record<Status['flag'], Omit<Status, 'flag' | 'label'>> = {
    green: {
        icon: ShieldCheck,
        surface: 'bg-lens-leafSoft border-lens-leaf/40',
        iconBg: 'bg-lens-leaf/15',
        iconColor: 'text-lens-leaf',
        eyebrow: 'text-lens-leaf',
    },
    yellow: {
        icon: ShieldAlert,
        surface: 'bg-amber-50 border-amber-200',
        iconBg: 'bg-amber-100',
        iconColor: 'text-amber-700',
        eyebrow: 'text-amber-700',
    },
    red: {
        icon: Ban,
        surface: 'bg-lens-oliveSoft border-lens-oliveBorder',
        iconBg: 'bg-lens-olive/15',
        iconColor: 'text-lens-olive',
        eyebrow: 'text-lens-olive',
    },
};

export function KetoSafetyCard({ product }: { product: Product }) {
    const carbs = product.carbs_g ?? 0;
    const fiber = product.fiber_g ?? 0;
    const sugar = product.sugar_g ?? 0;
    const netCarbs = Math.max(0, +(carbs - fiber).toFixed(1));

    // If we have no carb data, we can't keto-evaluate. Skip the card.
    if (product.carbs_g == null) return null;

    const maxServings = netCarbs <= 0 ? Infinity : Math.floor(DAILY_NET_CARBS_GRAMS / netCarbs);

    let flag: Status['flag'];
    let label: string;
    let headline: string;
    let detail: string;
    let recovery: string | null = null;

    if (netCarbs >= DAILY_NET_CARBS_GRAMS || maxServings === 0) {
        flag = 'red';
        label = 'Ketosis risk';
        headline = `${netCarbs}g net carbs — one serving meets or exceeds your daily ketosis limit.`;
        detail = 'Recommended: 0 servings/day. Eating this can pause fat-burning state.';
        recovery = '24–72 hours to re-enter ketosis once broken.';
    } else if (maxServings <= 2) {
        flag = 'yellow';
        label = 'Caution';
        headline = `${netCarbs}g net carbs — limit to ${maxServings} serving${maxServings === 1 ? '' : 's'}/day.`;
        detail = 'Going over may partially disrupt ketosis for the rest of the day.';
    } else {
        flag = 'green';
        label = 'Keto safe';
        const cap = isFinite(maxServings) ? maxServings : 5;
        headline = `${netCarbs}g net carbs — safe up to ${cap}+ servings/day.`;
        detail = 'Stays well within typical ketosis range.';
    }

    const meta = STATUS_META[flag];
    const Icon = meta.icon;

    return (
        <div className={`rounded-3xl border ${meta.surface} p-5 shadow-lensSoft`}>
            <div className="flex items-center gap-2 mb-3">
                <Flag className={`w-3.5 h-3.5 ${meta.iconColor}`} strokeWidth={1.8} />
                <p className={`text-[10px] font-semibold uppercase tracking-[0.2em] ${meta.eyebrow}`}>
                    Keto coach · {label}
                </p>
            </div>

            <div className="flex items-start gap-3">
                <span className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${meta.iconBg}`}>
                    <Icon className={`w-5 h-5 ${meta.iconColor}`} strokeWidth={1.8} />
                </span>
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-lens-ink leading-snug">{headline}</p>
                    <p className="text-xs text-lens-muted mt-1 leading-relaxed">{detail}</p>
                    {recovery && (
                        <p className="text-xs text-lens-olive/90 mt-1 leading-relaxed">{recovery}</p>
                    )}
                </div>
            </div>

            <div className="mt-4 pt-3 border-t border-current/10 grid grid-cols-3 gap-2 text-center">
                <Stat label="Net carbs" value={`${netCarbs}g`} hint="carbs − fiber" />
                <Stat label="Sugar" value={`${sugar}g`} hint="secondary" />
                <Stat label="Daily limit" value={`${DAILY_NET_CARBS_GRAMS}g`} hint="ketosis safe" />
            </div>

            <p className="text-[10px] text-lens-muted/80 mt-3 text-center leading-relaxed">
                Eating above this threshold may pause fat-burning state (ketosis).
            </p>
        </div>
    );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
    return (
        <div>
            <p className="text-[9px] font-medium text-lens-muted uppercase tracking-widest">{label}</p>
            <p className="text-sm font-medium text-lens-ink mt-0.5 tabular-nums">{value}</p>
            <p className="text-[9px] text-lens-muted">{hint}</p>
        </div>
    );
}
