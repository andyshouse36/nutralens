'use client';

import { CheckCircle2, AlertTriangle, MinusCircle, Check, X } from 'lucide-react';
import type { Verdict, VerdictCheck } from '../../lib/types';

// Mission §1 — Smart Results headline.
// Eyebrow says RESULTS (was VERDICT). The bare 0–100 score is replaced by
// the DecisionStatement chip in ProductDetail; this card focuses on the
// explicit YES/NO indicators below the headline.
//
// Severity tone: leaf-green (good), amber (occasional), olive (avoid).
// Pink/rose has been removed app-wide.
export function VerdictBadge({
    verdict,
    title,
    reason,
    checks,
}: {
    verdict: Verdict;
    title: string;
    reason: string;
    checks?: VerdictCheck[];
}) {
    const meta = META[verdict];
    const Icon = meta.icon;
    const visibleChecks = (checks ?? []).filter(c => c.status !== 'unknown');

    return (
        <div className={`rounded-3xl border ${meta.surface} px-5 py-4 shadow-lensSoft`}>
            <div className="flex items-center gap-4">
                <div className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 ${meta.iconBg}`}>
                    <Icon className={`w-5 h-5 ${meta.iconColor}`} strokeWidth={1.8} />
                </div>
                <div className="flex-1 min-w-0">
                    <p className={`text-[10px] font-semibold uppercase tracking-[0.2em] ${meta.eyebrow}`}>Results</p>
                    <p className={`text-base font-medium leading-tight ${meta.title}`}>{title}</p>
                    {visibleChecks.length === 0 && reason && (
                        <p className="text-xs text-lens-muted mt-0.5 leading-snug">{reason}</p>
                    )}
                </div>
            </div>

            {visibleChecks.length > 0 && (
                <div className="mt-4 pt-3 border-t border-current/10 space-y-2">
                    {visibleChecks.map(c => <CheckRow key={c.key} check={c} />)}
                </div>
            )}
        </div>
    );
}

function CheckRow({ check }: { check: VerdictCheck }) {
    const yes = check.status === 'yes';
    const Icon = yes ? Check : X;
    const tone = yes ? 'text-lens-leaf' : 'text-lens-olive';
    const dotBg = yes ? 'bg-lens-leaf/15 border-lens-leaf/40' : 'bg-lens-oliveSoft border-lens-oliveBorder';
    const labelTone = yes ? 'text-lens-ink' : 'text-lens-olive';
    return (
        <div className="flex items-center gap-3">
            <span className={`w-6 h-6 rounded-full border flex items-center justify-center flex-shrink-0 ${dotBg}`}>
                <Icon className={`w-3.5 h-3.5 ${tone}`} strokeWidth={3} />
            </span>
            <span className={`text-sm font-medium ${labelTone}`}>{check.label}</span>
        </div>
    );
}

const META = {
    good: {
        icon: CheckCircle2,
        surface: 'bg-lens-leafSoft border-lens-leaf/40',
        iconBg: 'bg-lens-leaf/15',
        iconColor: 'text-lens-leaf',
        eyebrow: 'text-lens-leaf',
        title: 'text-lens-ink',
    },
    occasional: {
        icon: AlertTriangle,
        surface: 'bg-amber-50 border-amber-200',
        iconBg: 'bg-amber-100',
        iconColor: 'text-amber-700',
        eyebrow: 'text-amber-700',
        title: 'text-lens-ink',
    },
    avoid: {
        icon: MinusCircle,
        surface: 'bg-lens-oliveSoft border-lens-oliveBorder',
        iconBg: 'bg-lens-olive/15',
        iconColor: 'text-lens-olive',
        eyebrow: 'text-lens-olive',
        title: 'text-lens-ink',
    },
} as const;
