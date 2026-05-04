'use client';

import { useEffect, useState } from 'react';
import { MapPin, Navigation, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { getStoreProvider, type Coordinates, type StoreAvailability } from '../../lib/providers/store';
import { MapView } from './MapView';

type Phase = 'idle' | 'requesting' | 'denied' | 'loading' | 'ready';

export function NearbyStores({ productId }: { productId: string }) {
    const [phase, setPhase] = useState<Phase>('idle');
    const [origin, setOrigin] = useState<Coordinates | null>(null);
    const [stores, setStores] = useState<StoreAvailability[]>([]);

    async function findNearby() {
        setPhase('requesting');
        const provider = getStoreProvider();
        const coords = await provider.getCurrentLocation();
        if (!coords) { setPhase('denied'); return; }
        setOrigin(coords);
        setPhase('loading');
        const list = await provider.nearestForProduct(productId, coords, 5);
        setStores(list);
        setPhase('ready');
    }

    // Auto-trigger only after the user explicitly opens the section once;
    // we reset stores when the productId changes so each scan refetches.
    useEffect(() => {
        if (phase === 'ready') {
            // Re-fetch for the new product if already authorized.
            (async () => {
                if (!origin) return;
                setPhase('loading');
                const list = await getStoreProvider().nearestForProduct(productId, origin, 5);
                setStores(list);
                setPhase('ready');
            })();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [productId]);

    return (
        <div className="bg-lens-surface rounded-3xl shadow-lensSoft border border-lens-beige/60 p-5">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-lens-leaf" strokeWidth={1.7} />
                    <p className="text-[10px] font-semibold text-lens-muted uppercase tracking-[0.2em]">Nearby stores</p>
                </div>
                {phase === 'ready' && (
                    <button onClick={findNearby} className="text-[10px] uppercase tracking-[0.15em] text-lens-muted hover:text-lens-leaf transition-colors">Refresh</button>
                )}
            </div>

            {phase === 'idle' && (
                <button
                    onClick={findNearby}
                    className="w-full py-3 rounded-2xl bg-lens-leaf text-white text-xs uppercase tracking-[0.15em] flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
                >
                    <Navigation className="w-3.5 h-3.5" />
                    Find this product near me
                </button>
            )}

            {phase === 'requesting' && (
                <div className="flex items-center gap-2 text-xs text-lens-muted py-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> Asking your browser for location…
                </div>
            )}

            {phase === 'denied' && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-xs text-amber-800 leading-relaxed">
                    Location access was denied. Enable it in your browser settings to see stores carrying this product, or browse alternatives.
                </div>
            )}

            {phase === 'loading' && (
                <div className="flex items-center gap-2 text-xs text-lens-muted py-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> Finding nearby retailers…
                </div>
            )}

            {phase === 'ready' && origin && (
                <div className="space-y-3">
                    <MapView origin={origin} stores={stores} />
                    <div className="space-y-1.5">
                        {stores.map(s => (
                            <div key={s.id} className="flex items-center gap-3 p-3 bg-lens-bg rounded-2xl">
                                <div className={`w-9 h-9 rounded-full flex items-center justify-center ${s.in_stock ? 'bg-lens-leafSoft text-lens-leaf' : 'bg-amber-50 text-amber-700'}`}>
                                    {s.in_stock ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-lens-ink truncate">{s.name}</p>
                                    <p className="text-[10px] text-lens-muted truncate">{s.address}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm font-medium text-lens-ink">{s.distance_miles} mi</p>
                                    <p className="text-[10px] text-lens-muted">~{s.travel_minutes} min</p>
                                </div>
                            </div>
                        ))}
                    </div>
                    <p className="text-[9px] text-lens-muted/70 text-center">Mock availability — real retailer data comes online later.</p>
                </div>
            )}
        </div>
    );
}
