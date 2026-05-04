'use client';

// Circular score ring rendered with SVG. Color shifts from leaf-green (great)
// through earth-amber (okay) to clay-red (avoid) without using harsh reds.
export function ScoreRing({ score, size = 96, label = 'Lens Score' }: { score: number; size?: number; label?: string }) {
    const stroke = 8;
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const clamped = Math.max(0, Math.min(100, score));
    const dash = (clamped / 100) * circumference;

    const color =
        clamped >= 75 ? '#3F8F5C' :
        clamped >= 50 ? '#B68A3E' :
        '#B85C4A';

    return (
        <div className="flex flex-col items-center" style={{ width: size }}>
            <div className="relative" style={{ width: size, height: size }}>
                <svg width={size} height={size} className="-rotate-90">
                    <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        stroke="#F2EBDF"
                        strokeWidth={stroke}
                        fill="none"
                    />
                    <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        stroke={color}
                        strokeWidth={stroke}
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={`${dash} ${circumference - dash}`}
                        style={{ transition: 'stroke-dasharray 700ms ease-out, stroke 400ms ease-out' }}
                    />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-semibold text-lens-ink leading-none">{clamped}</span>
                    <span className="text-[9px] text-lens-muted uppercase tracking-widest mt-0.5">/ 100</span>
                </div>
            </div>
            <span className="text-[10px] font-medium text-lens-muted uppercase tracking-[0.2em] mt-2">{label}</span>
        </div>
    );
}
