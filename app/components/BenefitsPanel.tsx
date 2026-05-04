'use client';

import { Sparkle, Heart, Activity, Wind, Brain, Wheat, type LucideIcon } from 'lucide-react';
import type { Benefit, BenefitCategory } from '../../lib/types';

// Renders only when the engine emits at least one applicable benefit.
// Categories shown are evidence-anchored — every line cites the data point
// that earned the benefit (protein g, fiber g, low processing, etc.).

const CATEGORY_META: Record<BenefitCategory, { icon: LucideIcon; tone: string }> = {
    skin:         { icon: Sparkle,  tone: 'text-amber-700 bg-amber-50' },
    hair:         { icon: Wind,     tone: 'text-orange-700 bg-orange-50' },
    energy:       { icon: Activity, tone: 'text-lens-leaf bg-lens-leafSoft' },
    inflammation: { icon: Brain,    tone: 'text-purple-700 bg-purple-50' },
    gut:          { icon: Wheat,    tone: 'text-lens-leaf bg-lens-leafSoft' },
    heart:        { icon: Heart,    tone: 'text-amber-800 bg-amber-50' },
};

export function BenefitsPanel({ benefits }: { benefits: Benefit[] }) {
    if (!benefits || benefits.length === 0) return null;
    return (
        <div className="bg-lens-surface rounded-3xl shadow-lensSoft border border-lens-beige/60 p-5">
            <p className="text-[10px] font-semibold text-lens-muted uppercase tracking-[0.2em] mb-3">Benefits</p>
            <div className="space-y-2">
                {benefits.map(b => {
                    const meta = CATEGORY_META[b.category];
                    const Icon = meta.icon;
                    return (
                        <div key={b.category} className={`flex items-start gap-3 p-3 rounded-2xl ${meta.tone}`}>
                            <span className="w-7 h-7 rounded-full bg-white/60 flex items-center justify-center flex-shrink-0">
                                <Icon className="w-4 h-4" strokeWidth={1.7} />
                            </span>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium leading-tight">{b.label}</p>
                                <p className="text-xs opacity-80 mt-0.5 leading-relaxed">{b.reason}</p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
