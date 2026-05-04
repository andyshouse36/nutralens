'use client';

import { useEffect, useState } from 'react';
import { Tag, TrendingDown, TrendingUp, Loader2 } from 'lucide-react';
import { getPricingProvider, formatCents, type PriceSnapshot } from '../../lib/providers/pricing';

export function PricePanel({ productId, category, brand }: {
    productId: string;
    category: string | null;
    brand: string | null;
}) {
    const [snap, setSnap] = useState<PriceSnapshot | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        setLoading(true);
        getPricingProvider().forProduct(productId, { category, brand }).then(s => {
            if (active) { setSnap(s); setLoading(false); }
        });
        return () => { active = false; };
    }, [productId, category, brand]);

    if (loading || !snap) {
        return (
            <div className="bg-lens-surface rounded-3xl shadow-lensSoft border border-lens-beige/60 p-5 flex items-center gap-2 text-xs text-lens-muted">
                <Loader2 className="w-4 h-4 animate-spin" /> Pulling current prices…
            </div>
        );
    }

    const cheapest = snap.cheapest;
    const cheapestVsMedian = cheapest
        ? Math.round(((cheapest.price_cents - snap.median_cents) / snap.median_cents) * 100)
        : 0;

    return (
        <div className="bg-lens-surface rounded-3xl shadow-lensSoft border border-lens-beige/60 p-5 space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Tag className="w-3.5 h-3.5 text-lens-leaf" strokeWidth={1.7} />
                    <p className="text-[10px] font-semibold text-lens-muted uppercase tracking-[0.2em]">Price intelligence</p>
                </div>
                {snap.drop_alert && (
                    <span className="text-[10px] uppercase tracking-[0.15em] text-lens-leaf bg-lens-leafSoft px-2 py-0.5 rounded-full flex items-center gap-1">
                        <TrendingDown className="w-3 h-3" /> Price drop
                    </span>
                )}
            </div>

            {cheapest ? (
                <div className="bg-lens-leafSoft rounded-2xl p-4 flex items-center gap-3">
                    <div>
                        <p className="text-[10px] text-lens-muted uppercase tracking-widest">Cheapest near you</p>
                        <p className="text-2xl font-semibold text-lens-leaf leading-tight">{formatCents(cheapest.price_cents)}</p>
                        <p className="text-[10px] text-lens-muted mt-0.5">{cheapest.retailer_name} · {cheapest.unit}</p>
                    </div>
                    <div className="ml-auto text-right">
                        <p className="text-[10px] text-lens-muted uppercase tracking-widest">vs. median</p>
                        <p className={`text-sm font-medium ${cheapestVsMedian < 0 ? 'text-lens-leaf' : 'text-lens-ink'}`}>
                            {cheapestVsMedian > 0 ? '+' : ''}{cheapestVsMedian}%
                        </p>
                        <p className="text-[10px] text-lens-muted">{formatCents(snap.median_cents)}</p>
                    </div>
                </div>
            ) : (
                <div className="text-xs text-lens-muted">No retailer currently shows it in stock.</div>
            )}

            <div className="space-y-1">
                {snap.retailers.map(r => {
                    const delta = Math.round(((r.price_cents - snap.median_cents) / snap.median_cents) * 100);
                    const deltaTone = delta < -3 ? 'text-lens-leaf' : delta > 3 ? 'text-amber-700' : 'text-lens-muted';
                    return (
                        <div key={r.retailer_chain} className={`flex items-center gap-3 px-3 py-2.5 rounded-2xl ${r.in_stock ? 'bg-lens-bg' : 'bg-lens-bg/50 opacity-60'}`}>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-lens-ink truncate">{r.retailer_name}</p>
                                <p className="text-[10px] text-lens-muted">{r.in_stock ? 'In stock' : 'Out of stock'} · seen {timeAgo(r.last_seen)}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-sm font-medium text-lens-ink">{formatCents(r.price_cents)}</p>
                                <p className={`text-[10px] flex items-center justify-end gap-0.5 ${deltaTone}`}>
                                    {delta < 0 ? <TrendingDown className="w-3 h-3" /> : delta > 0 ? <TrendingUp className="w-3 h-3" /> : null}
                                    {delta > 0 ? '+' : ''}{delta}%
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>

            <Sparkline points={snap.history.map(h => h.median_cents)} />

            <p className="text-[9px] text-lens-muted/70 text-center">Estimated prices — real retailer feed comes online later.</p>
        </div>
    );
}

function Sparkline({ points }: { points: number[] }) {
    if (points.length === 0) return null;
    const min = Math.min(...points);
    const max = Math.max(...points);
    const range = max - min || 1;
    const W = 280, H = 36;
    const step = W / (points.length - 1);
    const path = points.map((p, i) => {
        const x = i * step;
        const y = H - ((p - min) / range) * (H - 4) - 2;
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(' ');
    return (
        <div>
            <p className="text-[10px] text-lens-muted uppercase tracking-widest mb-1">Median price · last 8 weeks</p>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-9">
                <path d={path} fill="none" stroke="#3F8F5C" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        </div>
    );
}

function timeAgo(iso: string): string {
    const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
    if (days <= 0) return 'today';
    if (days === 1) return 'yesterday';
    return `${days}d ago`;
}
