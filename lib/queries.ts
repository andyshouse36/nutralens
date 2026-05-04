import { supabase } from '../app/supabase';
import type { Product, Ingredient } from './types';
import { ingredientsFromSeed } from './seed';
import { getProductSearchProvider } from './providers/products';

// Three-layer data stack:
//   1. Supabase  — the user's own catalog (curated, our schema)
//   2. ProductSearchProvider — OpenFoodFacts via /api/off/* (real catalog)
//   3. Bundled seed — offline / dev fallback (8 products)
//
// Each query tries layers in order and stops at the first non-empty result.
// `getProductSearchProvider()` is the swap point for the real catalog layer.

const productProvider = getProductSearchProvider();

export async function fetchProductByBarcode(barcode: string): Promise<Product | null> {
    // 1) Supabase first — your own curated catalog wins.
    const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('barcode', barcode)
        .maybeSingle();
    if (!error && data) return data as Product;
    if (error && !String(error.message).includes('Could not find')) {
        console.warn('fetchProductByBarcode (supabase):', error.message);
    }

    // 2) OpenFoodFacts (or whichever provider getProductSearchProvider returns).
    return productProvider.getByBarcode(barcode);
}

export async function searchProducts(
    query: string,
    limit = 20,
    category: string | null = null,
): Promise<Product[]> {
    const q = query.trim();

    // 1) Supabase — your own catalog.
    const trySupabase = async (orderCol: string, includeCategory: boolean) => {
        let req = supabase.from('products').select('*').order(orderCol, { ascending: false }).limit(limit);
        if (q.length > 0) {
            const filters = [`name.ilike.%${q}%`, `brand.ilike.%${q}%`];
            if (includeCategory) filters.push(`category.ilike.%${q}%`);
            req = req.or(filters.join(','));
        }
        if (category && includeCategory) req = req.eq('category', category);
        return req;
    };
    let res = await trySupabase('base_score', true);
    if (res.error) res = await trySupabase('created_at', false);
    if (res.error) res = await trySupabase('id', false);
    const supaResults = (res.data ?? []) as Product[];
    if (supaResults.length > 0) return supaResults;

    // 2) Provider stack (OFF → seed fallback handled inside the stacked provider).
    return productProvider.search(q, { limit, category });
}

export async function fetchIngredients(names: string[]): Promise<Ingredient[]> {
    if (!names || names.length === 0) return [];
    const { data, error } = await supabase
        .from('ingredients')
        .select('*')
        .in('name', names);
    if (error) {
        if (!String(error.message).includes('Could not find the table')) {
            console.warn('fetchIngredients:', error.message);
        }
        return ingredientsFromSeed(names);
    }
    const remote = (data ?? []) as Ingredient[];
    if (remote.length === names.length) return remote;
    const have = new Set(remote.map(i => i.name));
    const fallback = ingredientsFromSeed(names).filter(i => !have.has(i.name));
    return [...remote, ...fallback];
}

// Pulls a wider candidate pool than the UI needs (default 12) so the
// alternatives ranker has enough variety to find true substitutes (same
// type-tokens / flavor / macros) inside the broad category.
export async function fetchAlternatives(category: string | null, excludeId: string, limit = 12): Promise<Product[]> {
    if (!category) return [];

    // 1) Supabase first.
    const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('category', category)
        .neq('id', excludeId)
        .order('base_score', { ascending: false })
        .limit(limit);
    if (!error && data && data.length > 0) return data as Product[];
    if (error && !String(error.message).includes('does not exist') && !String(error.message).includes('Could not find')) {
        console.warn('fetchAlternatives (supabase):', error.message);
    }

    // 2) Provider stack.
    return productProvider.alternatives(category, excludeId, limit);
}
