'use client';

import { useState } from 'react';
import { ScanLine, Loader2, Search } from 'lucide-react';
import { fetchProductByBarcode, fetchIngredients, fetchAlternatives, searchProducts } from '../../lib/queries';
import { scoreProduct } from '../../lib/scoring';
import { rankAlternatives } from '../../lib/alternatives';
import type { Product, ScoredProduct, UserProfile } from '../../lib/types';
import { ProductDetail } from '../components/ProductDetail';
import { AlternativesList } from '../components/AlternativesList';
import { NearbyStores } from '../components/NearbyStores';
import { PricePanel } from '../components/PricePanel';
import { VerdictBadge } from '../components/VerdictBadge';
import { BenefitsPanel } from '../components/BenefitsPanel';
import { KetoSafetyCard } from '../components/KetoSafetyCard';
import { IngredientBreakdown } from '../components/IngredientBreakdown';
import { ProductImage } from '../components/ProductImage';

export function ScanScreen({ profile }: { profile: UserProfile }) {
    const [scanning, setScanning] = useState(false);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<ScoredProduct | null>(null);
    const [alternatives, setAlternatives] = useState<ScoredProduct[]>([]);
    const [manualBarcode, setManualBarcode] = useState('');
    const [missedBarcode, setMissedBarcode] = useState<string | null>(null);
    const [nameQuery, setNameQuery] = useState('');
    const [nameMatches, setNameMatches] = useState<Product[]>([]);
    const [searchingName, setSearchingName] = useState(false);

    async function scoreAndSet(product: Product) {
        const ingredients = await fetchIngredients(product.ingredient_names ?? []);
        const scored = scoreProduct(product, ingredients, profile);
        setResult(scored);

        // Wide candidate pool → score each → rank by similarity + improvement.
        // The ranker (lib/alternatives.ts) ensures alternatives feel like real
        // substitutes (same crunch / fizzy lift / creamy texture / etc.) and
        // not just any product in the same broad category.
        const altProducts = await fetchAlternatives(product.category, product.id, 12);
        const scoredAlts = await Promise.all(altProducts.map(async alt => {
            const altIngs = await fetchIngredients(alt.ingredient_names ?? []);
            return scoreProduct(alt, altIngs, profile);
        }));
        setAlternatives(rankAlternatives(scored, scoredAlts));
    }

    async function runLookup(barcode: string) {
        setLoading(true);
        setMissedBarcode(null);
        setNameMatches([]);
        setNameQuery('');
        setAlternatives([]);
        try {
            const product = await fetchProductByBarcode(barcode);
            if (!product) {
                setResult(null);
                setMissedBarcode(barcode);
                return;
            }
            await scoreAndSet(product);
        } finally {
            setLoading(false);
        }
    }

    async function runNameSearch(q: string) {
        const term = q.trim();
        if (term.length < 2) { setNameMatches([]); return; }
        setSearchingName(true);
        try {
            const matches = await searchProducts(term, 8);
            setNameMatches(matches);
        } finally {
            setSearchingName(false);
        }
    }

    async function pickFromName(p: Product) {
        setMissedBarcode(null);
        setNameMatches([]);
        setNameQuery('');
        setLoading(true);
        try {
            // Search rows from OpenFoodFacts are lean — they may lack
            // ingredients_text / ingredient_names. Refetch by barcode to
            // enrich before scoring so "Why for you" + Additives Risk work.
            const enriched = (!p.ingredient_names || p.ingredient_names.length === 0) && p.barcode
                ? (await fetchProductByBarcode(p.barcode)) ?? p
                : p;
            await scoreAndSet(enriched);
        } finally { setLoading(false); }
    }

    function startScan(input?: string) {
        const trimmed = (input ?? '').trim();
        setResult(null);
        setMissedBarcode(null);
        setNameMatches([]);

        // If the user typed letters, treat the input as a product/brand name.
        // We skip the "no barcode match" detour and show name results directly.
        if (trimmed && /[^\d]/.test(trimmed)) {
            setMissedBarcode(trimmed);
            setNameQuery(trimmed);
            runNameSearch(trimmed);
            return;
        }

        // Numeric or empty → existing barcode flow with the lens animation.
        const target = trimmed || '123456789';
        setScanning(true);
        setNameQuery('');
        setTimeout(() => {
            setScanning(false);
            runLookup(target);
        }, 1400);
    }

    return (
        <div className="flex flex-col gap-5">
            {/* Lens viewfinder */}
            <div className="relative h-72 rounded-3xl overflow-hidden bg-gradient-to-br from-lens-beige via-lens-bg to-lens-leafSoft border border-lens-beige flex items-center justify-center">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.7)_0%,_transparent_60%)]" />

                {/* Concentric lens rings */}
                <div className="relative w-44 h-44 flex items-center justify-center">
                    {scanning && (
                        <>
                            <span className="absolute inset-0 rounded-full border border-lens-leaf/40 animate-ripple" />
                            <span className="absolute inset-0 rounded-full border border-lens-leaf/30 animate-ripple" style={{ animationDelay: '0.8s' }} />
                        </>
                    )}
                    <div className="absolute inset-4 rounded-full border border-lens-leaf/30" />
                    <div className="absolute inset-10 rounded-full border border-lens-leaf/40" />
                    <div className={`relative w-20 h-20 rounded-full bg-lens-surface shadow-lens flex items-center justify-center ${scanning ? 'animate-breathe' : ''}`}>
                        <ScanLine className="w-8 h-8 text-lens-leaf" strokeWidth={1.5} />
                    </div>
                </div>

                <p className="absolute bottom-5 left-0 right-0 text-center text-[10px] uppercase tracking-[0.3em] text-lens-muted">
                    {scanning ? 'Reading label…' : 'Point lens at a product'}
                </p>
            </div>

            {/* Manual entry — accepts a barcode (numeric) or a product/brand name. */}
            <div className="bg-lens-surface rounded-3xl border border-lens-beige p-3 flex gap-2 shadow-lensSoft">
                <input
                    type="text"
                    placeholder="Barcode or product name"
                    className="flex-1 bg-transparent rounded-2xl px-4 py-3 text-sm text-lens-ink placeholder:text-lens-muted/70 outline-none"
                    value={manualBarcode}
                    onChange={(e) => setManualBarcode(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') startScan(manualBarcode); }}
                />
                <button
                    onClick={() => startScan(manualBarcode)}
                    disabled={scanning || loading}
                    className="bg-lens-ink text-lens-bg px-5 rounded-2xl text-xs font-medium uppercase tracking-wider active:scale-95 transition-transform disabled:opacity-50"
                >
                    Analyze
                </button>
            </div>

            {/* Big scan button */}
            <button
                onClick={() => startScan()}
                disabled={scanning || loading}
                className="self-center mt-2 mb-2 group relative"
            >
                <span className="absolute inset-0 rounded-full bg-lens-leaf/20 group-hover:bg-lens-leaf/30 transition-colors animate-breathe" />
                <span className="relative w-20 h-20 rounded-full bg-lens-leaf text-white flex items-center justify-center shadow-[0_8px_30px_-6px_rgba(63,143,92,0.5)] active:scale-95 transition-transform">
                    {scanning || loading
                        ? <Loader2 className="w-7 h-7 animate-spin" strokeWidth={2} />
                        : <ScanLine className="w-7 h-7" strokeWidth={2} />}
                </span>
            </button>

            {missedBarcode && !result && (
                <div className="bg-lens-surface rounded-3xl border border-lens-beige p-5 shadow-lensSoft">
                    {/[^\d]/.test(missedBarcode) ? (
                        <>
                            <p className="text-sm font-medium text-lens-ink">Searching for <span className="text-lens-leaf">{missedBarcode}</span></p>
                            <p className="text-xs text-lens-muted mt-1 leading-relaxed">Pick a result below, or refine the name.</p>
                        </>
                    ) : (
                        <>
                            <p className="text-sm font-medium text-lens-ink">No match for barcode <span className="text-lens-leaf">{missedBarcode}</span></p>
                            <p className="text-xs text-lens-muted mt-1 leading-relaxed">Try entering the product or brand name instead.</p>
                        </>
                    )}

                    <div className="mt-4 flex items-center gap-2 bg-lens-bg rounded-2xl border border-lens-beige px-3">
                        <Search className="w-4 h-4 text-lens-muted" />
                        <input
                            type="text"
                            placeholder="Item or brand name…"
                            className="flex-1 bg-transparent py-3 text-sm text-lens-ink placeholder:text-lens-muted/70 outline-none"
                            value={nameQuery}
                            onChange={(e) => { setNameQuery(e.target.value); runNameSearch(e.target.value); }}
                            autoFocus
                        />
                    </div>

                    {searchingName && <p className="text-xs text-lens-muted text-center mt-3">Looking…</p>}

                    {!searchingName && nameQuery.trim().length >= 2 && nameMatches.length === 0 && (
                        <p className="text-xs text-lens-muted text-center mt-3">No matches yet. Try a different spelling.</p>
                    )}

                    {nameMatches.length > 0 && (
                        <div className="mt-3 space-y-2">
                            {nameMatches.map(p => (
                                <button
                                    key={p.id}
                                    onClick={() => pickFromName(p)}
                                    className="w-full flex items-center gap-3 p-2.5 bg-lens-bg rounded-2xl hover:bg-lens-leafSoft transition-colors text-left"
                                >
                                    <ProductImage src={p.image_url} alt={p.name} size="sm" />
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-lens-ink truncate">{p.name}</p>
                                        <p className="text-[10px] text-lens-muted truncate">{p.brand}{p.category ? ` · ${p.category.replace(/-/g, ' ')}` : ''}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {result && (
                <VerdictBadge
                    verdict={result.verdict}
                    title={result.verdictTitle}
                    reason={result.verdictReason}
                    checks={result.checks}
                />
            )}
            {result && <ProductDetail product={result} />}
            {/* Better Alternatives sits right under the product card so the
                user can pivot fast when the verdict is "Avoid". Empty state
                shows below when the ranker found no real substitutes. */}
            {result && (
                <AlternativesList
                    items={alternatives}
                    current={result}
                    onPick={(p) => setResult(p)}
                />
            )}
            {result && profile.diet === 'keto' && <KetoSafetyCard product={result} />}
            {result && <BenefitsPanel benefits={result.benefits} />}
            {result && (
                <IngredientBreakdown
                    ingredientsText={result.ingredients_text}
                    ingredients={result.ingredients}
                />
            )}
            {result && (
                <PricePanel productId={result.id} category={result.category} brand={result.brand} />
            )}
            {result && (
                <NearbyStores productId={result.id} />
            )}
        </div>
    );
}
