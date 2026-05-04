// PRD §3.4 — Location + Availability
//
// Scaffold-first: this module declares the StoreProvider interface that every
// real implementation must satisfy. The MVP ships MockStoreProvider with a
// seeded dataset; later we plug in a Firecrawl-backed provider or a retailer
// API behind the same interface (`getProvider()` is the only switch needed).

export type Coordinates = { lat: number; lng: number };

export type Store = {
    id: string;
    name: string;            // e.g. "Whole Foods Market"
    chain: string;           // canonical chain id, e.g. "whole-foods"
    address: string;
    location: Coordinates;
};

export type StoreAvailability = Store & {
    distance_miles: number;
    travel_minutes: number;
    in_stock: boolean;
};

export interface StoreProvider {
    /**
     * Returns the user's current coordinates, prompting the browser geolocation
     * permission if needed. Resolves to null if the user denies.
     */
    getCurrentLocation(): Promise<Coordinates | null>;

    /**
     * Returns the nearest stores carrying `productId`, sorted by distance.
     * Implementations may ignore productId for catalog-style chains.
     */
    nearestForProduct(productId: string, origin: Coordinates, limit?: number): Promise<StoreAvailability[]>;
}

// ---------- Mock implementation ------------------------------------------

const MOCK_STORES: Store[] = [
    { id: 's1', chain: 'whole-foods',  name: 'Whole Foods Market', address: '101 Market St',     location: { lat: 0,    lng: 0 } },
    { id: 's2', chain: 'trader-joes',  name: 'Trader Joe\'s',      address: '500 Castro St',     location: { lat: 0,    lng: 0 } },
    { id: 's3', chain: 'target',       name: 'Target',             address: '900 Mission Blvd',  location: { lat: 0,    lng: 0 } },
    { id: 's4', chain: 'walmart',      name: 'Walmart Neighborhood', address: '2200 Park Ave',  location: { lat: 0,    lng: 0 } },
    { id: 's5', chain: 'safeway',      name: 'Safeway',            address: '780 Geary Blvd',    location: { lat: 0,    lng: 0 } },
    { id: 's6', chain: 'sprouts',      name: 'Sprouts Farmers Market', address: '350 King St',  location: { lat: 0,    lng: 0 } },
];

// Pseudo-random but stable per (productId, storeId) so refreshes don't shuffle.
function stableHash(seed: string): number {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
        h ^= seed.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 0xffffffff;
}

function offsetCoord(origin: Coordinates, miles: number, bearingDeg: number): Coordinates {
    const milesPerLatDeg = 69.0;
    const milesPerLngDeg = 69.0 * Math.cos((origin.lat * Math.PI) / 180);
    const dx = miles * Math.sin((bearingDeg * Math.PI) / 180) / milesPerLngDeg;
    const dy = miles * Math.cos((bearingDeg * Math.PI) / 180) / milesPerLatDeg;
    return { lat: origin.lat + dy, lng: origin.lng + dx };
}

class MockStoreProvider implements StoreProvider {
    async getCurrentLocation(): Promise<Coordinates | null> {
        if (typeof window === 'undefined' || !navigator.geolocation) {
            return { lat: 37.7749, lng: -122.4194 }; // San Francisco fallback
        }
        return new Promise(resolve => {
            navigator.geolocation.getCurrentPosition(
                (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
                (_err) => resolve(null),
                { timeout: 10000, maximumAge: 60000 },
            );
        });
    }

    async nearestForProduct(productId: string, origin: Coordinates, limit = 5): Promise<StoreAvailability[]> {
        const out = MOCK_STORES.map((store, i) => {
            const seed = `${productId}-${store.id}`;
            const r = stableHash(seed);
            const distance_miles = Number((0.4 + r * 6.2).toFixed(1));
            const bearing = (i * 67 + Math.floor(r * 360)) % 360;
            const location = offsetCoord(origin, distance_miles, bearing);
            const in_stock = stableHash(seed + '-stock') > 0.18;
            const travel_minutes = Math.round(distance_miles * 4.2 + r * 3); // city driving estimate
            return { ...store, location, distance_miles, travel_minutes, in_stock };
        });
        out.sort((a, b) => Number(b.in_stock) - Number(a.in_stock) || a.distance_miles - b.distance_miles);
        return out.slice(0, limit);
    }
}

const mockProvider = new MockStoreProvider();

export function getStoreProvider(): StoreProvider {
    // Single point of swap. To plug in a real provider, return a different
    // implementation here gated by an env var or feature flag.
    return mockProvider;
}
