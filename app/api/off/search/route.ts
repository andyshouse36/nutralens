import { NextResponse } from 'next/server';
import { normalizeOffProduct, offFields, userAgent } from '../_normalize';

// GET /api/off/search?q=<terms>&limit=<n>&category=<cat>
//
// Proxies to the OpenFoodFacts free search API and returns a normalized
// `{ products: Product[] }`. Caching: 1 hour at the edge — product metadata
// rarely changes day-to-day.
export async function GET(request: Request) {
    const url = new URL(request.url);
    const q = (url.searchParams.get('q') ?? '').trim();
    const limit = Math.min(parseInt(url.searchParams.get('limit') ?? '12', 10) || 12, 24);
    const category = url.searchParams.get('category') ?? '';

    // Either a query OR a category must be present.
    if (!q && !category) {
        return NextResponse.json({ products: [] });
    }

    // OpenFoodFacts Search-A-Licious — Elasticsearch-backed relevance search.
    // Returns relevance-ranked hits, so "coca cola" actually surfaces
    // Coca-Cola first (the v2 /search endpoint does no relevance ranking,
    // and the legacy cgi/search.pl returns empty bodies for anon callers).
    const off = new URL('https://search.openfoodfacts.org/search');
    off.searchParams.set('page_size', String(limit));
    if (q) off.searchParams.set('q', q);
    if (category) off.searchParams.set('categories_tags', category);

    try {
        const res = await fetch(off, {
            headers: { 'User-Agent': userAgent(), Accept: 'application/json' },
            // Cache for an hour to be a good citizen + keep the UI snappy.
            next: { revalidate: 3600 },
        });
        if (!res.ok) {
            return NextResponse.json({ products: [], error: `OFF responded ${res.status}` }, { status: 502 });
        }
        const json = await res.json();
        // Search-A-Licious returns `hits`; legacy/v2 returned `products`.
        const raw = Array.isArray(json.hits) ? json.hits
                  : Array.isArray(json.products) ? json.products
                  : [];
        const products = raw
            .map(normalizeOffProduct)
            .filter((p: any): p is NonNullable<typeof p> => !!p);
        return NextResponse.json({ products });
    } catch (err) {
        return NextResponse.json({ products: [], error: String(err) }, { status: 502 });
    }
}
