'use client';

import type { MacroRatio } from '../../lib/diets';

// Stacked horizontal bar showing the carb/protein/fat ratio for a diet.
// Three warm-palette segments add to 100. Two display modes:
//   compact = bar only (used inside diet tiles for a quick visual hint)
//   full    = bar + percentage labels + legend (used when a diet is selected)

const COLORS = {
    carbs:   '#D6B374',   // warm wheat
    protein: '#3F8F5C',   // lens-leaf primary
    fat:     '#8C7A5B',   // lens-earth deep
};

export function MacroBar({ macros, mode = 'compact', rationale }: {
    macros: MacroRatio;
    mode?: 'compact' | 'full';
    rationale?: string;
}) {
    const total = Math.max(1, macros.carbs + macros.protein + macros.fat);
    const cw = (macros.carbs   / total) * 100;
    const pw = (macros.protein / total) * 100;
    const fw = (macros.fat     / total) * 100;

    return (
        <div className="w-full">
            {/* The stacked bar itself */}
            <div
                className="h-2 rounded-full overflow-hidden flex bg-lens-beige/60"
                role="img"
                aria-label={`Macros: ${macros.carbs}% carbs, ${macros.protein}% protein, ${macros.fat}% fat`}
            >
                {cw > 0 && <span style={{ width: `${cw}%`, backgroundColor: COLORS.carbs   }} className="h-full transition-all duration-500" />}
                {pw > 0 && <span style={{ width: `${pw}%`, backgroundColor: COLORS.protein }} className="h-full transition-all duration-500" />}
                {fw > 0 && <span style={{ width: `${fw}%`, backgroundColor: COLORS.fat     }} className="h-full transition-all duration-500" />}
            </div>

            {mode === 'full' && (
                <>
                    <div className="grid grid-cols-3 gap-2 mt-3">
                        <Cell color={COLORS.carbs}   label="Carbs"   value={macros.carbs} />
                        <Cell color={COLORS.protein} label="Protein" value={macros.protein} />
                        <Cell color={COLORS.fat}     label="Fats"    value={macros.fat} />
                    </div>
                    {rationale && (
                        <p className="text-xs text-lens-muted leading-relaxed mt-3">{rationale}</p>
                    )}
                </>
            )}
        </div>
    );
}

function Cell({ color, label, value }: { color: string; label: string; value: number }) {
    return (
        <div className="bg-lens-bg rounded-2xl p-3">
            <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                <p className="text-[10px] font-medium text-lens-muted uppercase tracking-widest">{label}</p>
            </div>
            <p className="text-base font-medium text-lens-ink mt-1 tabular-nums">{value}%</p>
        </div>
    );
}
