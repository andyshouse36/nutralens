import { NextResponse } from 'next/server';
import { normalizeOffProduct, offFields, userAgent } from '../../_normalize';

// GET /api/off/product/<barcode>
//
// Direct OpenFoodFacts barcode lookup. Returns `{ product: Product | null }`.
export async function GET(_request: Request, { params }: { params: { barcode: string } }) {
    const code = (params.barcode ?? '').trim();
    if (!code) return NextResponse.json({ product: null });

    const off = new URL(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json`);
    off.searchParams.set('fields', offFields());

    try {
        const res = await fetch(off, {
            headers: { 'User-Agent': userAgent(), Accept: 'application/json' },
            next: { revalidate: 3600 },
        });
        if (!res.ok) {
            return NextResponse.json({ product: null }, { status: res.status });
        }
        const json = await res.json();
        // OFF returns { status: 0 } when the barcode isn't in their DB.
        if (json.status !== 1 || !json.product) {
            return NextResponse.json({ product: null });
        }
        const product = normalizeOffProduct(json.product);
        return NextResponse.json({ product });
    } catch (err) {
        return NextResponse.json({ product: null, error: String(err) }, { status: 502 });
    }
}
