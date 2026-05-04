// PRD §3.5 — Price Intelligence
//
// Scaffold-first: PricingProvider declares what every pricing source must
// return. MockPricingProvider produces stable, realistic prices per retailer
// so the UI works end-to-end. Real Firecrawl / retailer integrations slot in
// behind this same interface later.

export type RetailerPrice = {
    retailer_chain: string;       // 'whole-foods', 'target', etc. Joinable to store.chain.
    retailer_name: string;
    price_cents: number;
    unit: string;                 // e.g. 'per item', 'per oz'
    in_stock: boolean;
    last_seen: string;            // ISO date — when the price was observed
};

export type PriceSnapshot = {
    productId: string;
    retailers: RetailerPrice[];
    cheapest: RetailerPrice | null;
    median_cents: number;
    history: { iso_date: string; median_cents: number }[];  // last 8 weeks
    drop_alert: boolean;          // current cheapest is <= 90% of median
};

export interface PricingProvider {
    forProduct(productId: string, baseHint?: { category?: string | null; brand?: string | null }): Promise<PriceSnapshot>;
}

// ---------- Mock implementation ------------------------------------------

const RETAILERS: { chain: string; name: string; bias: number }[] = [
    { chain: 'whole-foods',  name: 'Whole Foods Market',     bias: 1.18 },
    { chain: 'sprouts',      name: 'Sprouts Farmers Market', bias: 1.10 },
    { chain: 'safeway',      name: 'Safeway',                bias: 1.04 },
    { chain: 'trader-joes',  name: "Trader Joe's",           bias: 0.93 },
    { chain: 'target',       name: 'Target',                 bias: 0.97 },
    { chain: 'walmart',      name: 'Walmart',                bias: 0.88 },
];

// Stable hash so the same product always shows the same baseline price.
function stableHash(seed: string): number {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
        h ^= seed.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 0xffffffff;
}

function categoryBaseCents(category: string | null | undefined): number {
    switch ((category ?? '').toLowerCase()) {
        case 'protein-powder': return 2999;
        case 'pantry':         return 1199;
        case 'dairy':          return 549;
        case 'breakfast':      return 499;
        case 'beverages':      return 299;
        case 'snacks':         return 379;
        default:               return 599;
    }
}

class MockPricingProvider implements PricingProvider {
    async forProduct(productId: string, hint?: { category?: string | null; brand?: string | null }): Promise<PriceSnapshot> {
        const base = categoryBaseCents(hint?.category);
        const drift = (stableHash(productId) - 0.5) * 0.4;  // ±20%
        const baseline = Math.round(base * (1 + drift));

        const today = new Date();
        const retailers: RetailerPrice[] = RETAILERS.map((r, i) => {
            const noise = (stableHash(productId + r.chain) - 0.5) * 0.18;
            const price = Math.max(99, Math.round(baseline * r.bias * (1 + noise)));
            const in_stock = stableHash(productId + r.chain + 'stock') > 0.15;
            const lastSeen = new Date(today);
            lastSeen.setDate(today.getDate() - Math.floor(stableHash(productId + r.chain + 'date') * 5));
            return {
                retailer_chain: r.chain,
                retailer_name: r.name,
                price_cents: price,
                unit: 'per item',
                in_stock,
                last_seen: lastSeen.toISOString(),
            };
        });

        retailers.sort((a, b) => Number(b.in_stock) - Number(a.in_stock) || a.price_cents - b.price_cents);
        const inStock = retailers.filter(r => r.in_stock);
        const cheapest = inStock[0] ?? null;
        const sorted = [...retailers].map(r => r.price_cents).sort((a, b) => a - b);
        const median_cents = sorted[Math.floor(sorted.length / 2)];

        // Synthetic 8-week price history with a soft downward drift.
        const history = Array.from({ length: 8 }, (_, w) => {
            const d = new Date(today);
            d.setDate(today.getDate() - (7 - w) * 7);
            const wob = (stableHash(productId + 'h' + w) - 0.5) * 0.06;
            return {
                iso_date: d.toISOString().slice(0, 10),
                median_cents: Math.round(median_cents * (1 + wob + (7 - w) * 0.005)),
            };
        });

        const drop_alert = !!cheapest && cheapest.price_cents <= median_cents * 0.9;

        return { productId, retailers, cheapest, median_cents, history, drop_alert };
    }
}

const mockProvider = new MockPricingProvider();

export function getPricingProvider(): PricingProvider {
    // Single point of swap. Plug in a Firecrawl-backed provider here later.
    return mockProvider;
}

export function formatCents(cents: number): string {
    return `$${(cents / 100).toFixed(2)}`;
}
