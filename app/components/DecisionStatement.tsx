'use client';

import { CheckCircle2, AlertTriangle, MinusCircle } from 'lucide-react';
import type { Verdict } from '../../lib/types';

// Replaces the 0–100 ScoreRing as the headline call-to-action.
// Short Apple-style statement: "Good daily staple" / "Limit if cutting sugar" /
// "Not keto-friendly". The verdict drives icon + tone; the statement comes
// straight from the engine so wording stays consistent with profile context.
export function DecisionStatement({ verdict, statement }: { verdict: Verdict; statement: string }) {
    const meta = META[verdict];
    const Icon = meta.icon;
    return (
        <div className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 ${meta.surface}`}>
            <Icon className={`w-4 h-4 ${meta.icon_color}`} strokeWidth={1.8} />
            <span className={`text-sm font-medium leading-tight ${meta.text}`}>{statement}</span>
        </div>
    );
}

const META = {
    good: {
        icon: CheckCircle2,
        surface: 'bg-lens-leafSoft border border-lens-leaf/30',
        icon_color: 'text-lens-leaf',
        text: 'text-lens-leaf',
    },
    occasional: {
        icon: AlertTriangle,
        surface: 'bg-amber-50 border border-amber-200',
        icon_color: 'text-amber-700',
        text: 'text-amber-800',
    },
    avoid: {
        icon: MinusCircle,
        surface: 'bg-lens-oliveSoft border border-lens-oliveBorder',
        icon_color: 'text-lens-olive',
        text: 'text-lens-olive',
    },
} as const;
