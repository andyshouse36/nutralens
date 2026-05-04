// PRD §4 / Mission §10 — Real product catalog provider.
//
// Scaffold-first. Three layers, swappable behind one interface:
//   1. MockProductProvider           — bundled seed (offline / dev fallback)
//   2. OpenFoodFactsProvider         — millions of real products, free, no key
//   3. (future) FirecrawlProvider    — retailer-specific scraping
//
// The active stack is composed in `getProductSearchProvider()`; queries.ts
// consumes this and never talks to a concrete provider directly.

import type { Product } from '../types';
import {
    SEEDED_PRODUCTS,
    findSeedByBarcode,
    searchSeed,
    alternativesFromSeed,
} from '../seed';

export interface ProductSearchProvider {
    /** Free-text search by product name / brand / category. */
    search(query: string, opts?: { limit?: number; category?: string | null }): Promise<Product[]>;

    /** Exact-match by retail barcode (UPC/EAN). */
    getByBarcode(barcode: string): Promise<Product | null>;

    /** Other products in the same category, ranked by base_score. */
    alternatives(category: string | null, excludeId: string, limit?: number): Promise<Product[]>;
}

// ---------- Mock (seed) implementation ------------------------------------

class MockProductProvider implements ProductSearchProvider {
    async search(query: string, opts: { limit?: number; category?: string | null } = {}): Promise<Product[]> {
        return searchSeed(query, opts.category ?? null, opts.limit ?? 20);
    }
    async getByBarcode(barcode: string): Promise<Product | null> {
        return findSeedByBarcode(barcode);
    }
    async alternatives(category: string | null, excludeId: string, limit = 4): Promise<Product[]> {
        return alternativesFromSeed(category, excludeId, limit);
    }
}

// ---------- OpenFoodFacts (real catalog) implementation -------------------
//
// Calls our own /api/off/* server routes which proxy to OpenFoodFacts and
// normalize the response into our `Product` shape. The proxy lets us set a
// proper User-Agent and add caching later without changing client code.

class OpenFoodFactsProvider implements ProductSearchProvider {
    async search(query: string, opts: { limit?: number; category?: string | null } = {}): Promise<Product[]> {
        const q = query.trim();
        if (q.length < 2) return [];
        const params = new URLSearchParams({ q, limit: String(opts.limit ?? 12) });
        if (opts.category) params.set('category', opts.category);
        try {
            const res = await fetch(`/api/off/search?${params.toString()}`);
            if (!res.ok) return [];
            const json = await res.json();
            return (json.products ?? []) as Product[];
        } catch (err) {
            console.warn('OFF search failed:', err);
            return [];
        }
    }
    async getByBarcode(barcode: string): Promise<Product | null> {
        const code = encodeURIComponent(barcode.trim());
        if (!code) return null;
        try {
            const res = await fetch(`/api/off/product/${code}`);
            if (!res.ok) return null;
            const json = await res.json();
            return (json.product ?? null) as Product | null;
        } catch (err) {
            console.warn('OFF barcode lookup failed:', err);
            return null;
        }
    }
    async alternatives(category: string | null, excludeId: string, limit = 4): Promise<Product[]> {
        if (!category) return [];
        // OpenFoodFacts categories use leading-language tags (e.g. "en:snacks").
        // We pass the raw category and let the server route do the right thing.
        const params = new URLSearchParams({ q: '', category, limit: String(limit + 1) });
        try {
            const res = await fetch(`/api/off/search?${params.toString()}`);
            if (!res.ok) return [];
            const json = await res.json();
            const list = (json.products ?? []) as Product[];
            return list.filter(p => p.id !== excludeId).slice(0, limit);
        } catch {
            return [];
        }
    }
}

// ---------- Composed provider: real first, seed fallback ------------------

class StackedProductProvider implements ProductSearchProvider {
    constructor(private readonly primary: ProductSearchProvider, private readonly fallback: ProductSearchProvider) {}

    async search(query: string, opts: { limit?: number; category?: string | null } = {}): Promise<Product[]> {
        const remote = await this.primary.search(query, opts);
        if (remote.length > 0) return remote;
        return this.fallback.search(query, opts);
    }
    async getByBarcode(barcode: string): Promise<Product | null> {
        const remote = await this.primary.getByBarcode(barcode);
        if (remote) return remote;
        return this.fallback.getByBarcode(barcode);
    }
    async alternatives(category: string | null, excludeId: string, limit = 4): Promise<Product[]> {
        const remote = await this.primary.alternatives(category, excludeId, limit);
        if (remote.length > 0) return remote;
        return this.fallback.alternatives(category, excludeId, limit);
    }
}

// Single point of swap. To disable OFF (e.g. offline dev), return the mock
// directly here. To add Firecrawl later, stack it as another primary layer.
const provider = new StackedProductProvider(
    new OpenFoodFactsProvider(),
    new MockProductProvider(),
);

export function getProductSearchProvider(): ProductSearchProvider {
    return provider;
}

// Re-export the seed for places that need a guaranteed offline list.
export { SEEDED_PRODUCTS };
