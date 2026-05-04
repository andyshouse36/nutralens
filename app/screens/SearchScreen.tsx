'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search, X, Flame, MapPin } from 'lucide-react';
import { searchProducts, fetchIngredients, fetchProductByBarcode, fetchAlternatives } from '../../lib/queries';
import { scoreProduct } from '../../lib/scoring';
import { rankAlternatives } from '../../lib/alternatives';
import type { Product, ScoredProduct, UserProfile } from '../../lib/types';
import { ProductDetail } from '../components/ProductDetail';
import { PricePanel } from '../components/PricePanel';
import { NearbyStores } from '../components/NearbyStores';
import { VerdictBadge } from '../components/VerdictBadge';
import { BenefitsPanel } from '../components/BenefitsPanel';
import { KetoSafetyCard } from '../components/KetoSafetyCard';
import { IngredientBreakdown } from '../components/IngredientBreakdown';
import { AlternativesList } from '../components/AlternativesList';
import { ProductImage } from '../components/ProductImage';
import { getStoreProvider, type Coordinates } from '../../lib/providers/store';

const CATEGORIES = ['snacks', 'breakfast', 'beverages', 'dairy', 'protein-powder', 'pantry'];

// PRD §3.8 — No-Scan Mode also asks for "Best ___ near me" suggestions.
// These are quick-access prompts that combine a category with location.
const NEAR_ME_PROMPTS: { label: string; category: string }[] = [
    { label: 'Best protein powder near me', category: 'protein-powder' },
    { label: 'Best breakfast near me',      category: 'breakfast' },
    { label: 'Best snacks near me',         category: 'snacks' },
    { label: 'Best pantry staples near me', category: 'pantry' },
];

export function SearchScreen({ profile }: { profile: UserProfile }) {
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState<string | null>(null);
    const [results, setResults] = useState<Product[]>([]);
    const [selected, setSelected] = useState<ScoredProduct | null>(null);
    const [alternatives, setAlternatives] = useState<ScoredProduct[]>([]);
    const [loading, setLoading] = useState(false);
    const [origin, setOrigin] = useState<Coordinates | null>(null);

    // Try to grab location once for the "near me" badges. Silent if the user
    // hasn't granted permission yet — they'll get prompted from the scan screen.
    useEffect(() => {
        let active = true;
        getStoreProvider().getCurrentLocation().then(c => { if (active) setOrigin(c); });
        return () => { active = false; };
    }, []);

    useEffect(() => {
        const handle = setTimeout(async () => {
            setLoading(true);
            const all = await searchProducts(query, 20, category);
            setResults(all);
            setLoading(false);
        }, 250);
        return () => clearTimeout(handle);
    }, [query, category]);

    // PRD §3.8 — Trending products. Top items by base_score across the catalog.
    const trending = useMemo(() => {
        return [...results]
            .sort((a, b) => (b.base_score ?? 0) - (a.base_score ?? 0))
            .slice(0, 4);
    }, [results]);

    async function pick(p: Product) {
        // OFF search hits are lean (no ingredients_text). Refetch by barcode
        // to enrich before scoring so "Why" / Additives Risk / Ingredient
        // Breakdown all have real data.
        const full = (!p.ingredient_names || p.ingredient_names.length === 0) && p.barcode
            ? ((await fetchProductByBarcode(p.barcode)) ?? p)
            : p;
        const ings = await fetchIngredients(full.ingredient_names ?? []);
        const scored = scoreProduct(full, ings, profile);
        setSelected(scored);

        // Same alternatives flow as ScanScreen — wide pool, score each,
        // rank by similarity + improvement.
        const altProducts = await fetchAlternatives(full.category, full.id, 12);
        const scoredAlts = await Promise.all(altProducts.map(async alt => {
            const altIngs = await fetchIngredients(alt.ingredient_names ?? []);
            return scoreProduct(alt, altIngs, profile);
        }));
        setAlternatives(rankAlternatives(scored, scoredAlts));
    }

    function clearSelection() {
        setSelected(null);
        setAlternatives([]);
    }

    if (selected) {
        return (
            <div className="flex flex-col gap-4">
                <button onClick={clearSelection} className="self-start flex items-center gap-2 text-xs text-lens-muted hover:text-lens-ink transition-colors">
                    <X className="w-4 h-4" /> Back to search
                </button>
                <VerdictBadge
                    verdict={selected.verdict}
                    title={selected.verdictTitle}
                    reason={selected.verdictReason}
                    checks={selected.checks}
                />
                <ProductDetail product={selected} />
                <AlternativesList
                    items={alternatives}
                    current={selected}
                    onPick={(p) => pick(p)}
                />
                {profile.diet === 'keto' && <KetoSafetyCard product={selected} />}
                <BenefitsPanel benefits={selected.benefits} />
                <IngredientBreakdown
                    ingredientsText={selected.ingredients_text}
                    ingredients={selected.ingredients}
                />
                <PricePanel productId={selected.id} category={selected.category} brand={selected.brand} />
                <NearbyStores productId={selected.id} />
            </div>
        );
    }

    const noQuery = !query && !category;

    return (
        <div className="flex flex-col gap-4">
            <div className="bg-lens-surface rounded-3xl border border-lens-beige p-3 flex items-center gap-2 shadow-lensSoft">
                <Search className="w-4 h-4 text-lens-muted ml-2" />
                <input
                    type="text"
                    placeholder="Search products, brands…"
                    className="flex-1 bg-transparent rounded-2xl px-2 py-2 text-sm text-lens-ink placeholder:text-lens-muted/70 outline-none"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                />
                {query && (
                    <button onClick={() => setQuery('')} className="text-lens-muted hover:text-lens-ink transition-colors p-1">
                        <X className="w-4 h-4" />
                    </button>
                )}
            </div>

            <div className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-1 scrollbar-none">
                <Chip label="All" active={!category} onClick={() => setCategory(null)} />
                {CATEGORIES.map(c => (
                    <Chip key={c} label={c.replace('-', ' ')} active={category === c} onClick={() => setCategory(c)} />
                ))}
            </div>

            {noQuery && (
                <div>
                    <div className="flex items-center gap-2 mb-2 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-lens-leaf" strokeWidth={1.7} />
                        <p className="text-[10px] font-semibold text-lens-muted uppercase tracking-[0.2em]">
                            {origin ? 'Near me' : 'Browse by goal'}
                        </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        {NEAR_ME_PROMPTS.map(p => (
                            <button
                                key={p.label}
                                onClick={() => setCategory(p.category)}
                                className="text-left p-3 bg-lens-surface rounded-2xl border border-lens-beige hover:border-lens-leaf/40 hover:shadow-lensSoft transition-all"
                            >
                                <p className="text-xs font-medium text-lens-ink leading-snug">{p.label}</p>
                                <p className="text-[10px] text-lens-muted mt-0.5 capitalize">{p.category.replace('-', ' ')}</p>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {noQuery && trending.length > 0 && (
                <div>
                    <div className="flex items-center gap-2 mb-2 mt-2">
                        <Flame className="w-3.5 h-3.5 text-lens-leaf" strokeWidth={1.7} />
                        <p className="text-[10px] font-semibold text-lens-muted uppercase tracking-[0.2em]">Trending</p>
                    </div>
                    <div className="space-y-2">
                        {trending.map(p => (
                            <ProductRow key={p.id} product={p} onClick={() => pick(p)} />
                        ))}
                    </div>
                </div>
            )}

            {!noQuery && (
                <div className="space-y-2">
                    {loading && <p className="text-xs text-lens-muted text-center py-4">Looking…</p>}
                    {!loading && results.length === 0 && (
                        <p className="text-xs text-lens-muted text-center py-8">No products match. Try another term.</p>
                    )}
                    {results.map(p => (
                        <ProductRow key={p.id} product={p} onClick={() => pick(p)} />
                    ))}
                </div>
            )}
        </div>
    );
}

function ProductRow({ product, onClick }: { product: Product; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className="w-full bg-lens-surface rounded-2xl border border-lens-beige/60 p-3 flex items-center gap-3 hover:border-lens-leaf/40 hover:shadow-lensSoft transition-all text-left"
        >
            <ProductImage src={product.image_url} alt={product.name} size="md" />
            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-lens-ink truncate">{product.name}</p>
                <p className="text-[10px] text-lens-muted truncate capitalize">{product.brand}{product.category ? ` · ${product.category.replace(/-/g, ' ')}` : ''}</p>
            </div>
        </button>
    );
}

function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className={`flex-shrink-0 px-4 py-1.5 rounded-full text-xs capitalize transition-colors ${
                active
                    ? 'bg-lens-leaf text-white'
                    : 'bg-lens-surface text-lens-muted border border-lens-beige hover:border-lens-leaf/40'
            }`}
        >
            {label}
        </button>
    );
}
