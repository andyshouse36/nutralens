'use client';

import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import type { Coordinates, StoreAvailability } from '../../lib/providers/store';

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

// Mapbox map with the user's location pinned and one pin per store.
// Falls back to a static lens-themed placeholder if no token is configured.
export function MapView({ origin, stores }: { origin: Coordinates; stores: StoreAvailability[] }) {
    const containerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<mapboxgl.Map | null>(null);

    useEffect(() => {
        if (!MAPBOX_TOKEN || !containerRef.current) return;
        mapboxgl.accessToken = MAPBOX_TOKEN;

        const map = new mapboxgl.Map({
            container: containerRef.current,
            style: 'mapbox://styles/mapbox/light-v11',
            center: [origin.lng, origin.lat],
            zoom: 12.5,
            attributionControl: false,
            interactive: true,
        });
        mapRef.current = map;

        // User pin (leaf-green)
        const youEl = document.createElement('div');
        youEl.className = 'w-4 h-4 rounded-full bg-[#3F8F5C] border-2 border-white shadow-[0_0_0_4px_rgba(63,143,92,0.18)]';
        new mapboxgl.Marker({ element: youEl }).setLngLat([origin.lng, origin.lat]).addTo(map);

        // Store pins
        for (const s of stores) {
            const el = document.createElement('div');
            el.className = `w-3 h-3 rounded-full border border-white shadow ${s.in_stock ? 'bg-[#26352B]' : 'bg-[#B68A3E]'}`;
            new mapboxgl.Marker({ element: el }).setLngLat([s.location.lng, s.location.lat]).addTo(map);
        }

        // Fit map to all points
        if (stores.length > 0) {
            const bounds = new mapboxgl.LngLatBounds();
            bounds.extend([origin.lng, origin.lat]);
            for (const s of stores) bounds.extend([s.location.lng, s.location.lat]);
            map.fitBounds(bounds, { padding: 40, maxZoom: 13.5, duration: 0 });
        }

        return () => { map.remove(); mapRef.current = null; };
    }, [origin.lat, origin.lng, stores]);

    if (!MAPBOX_TOKEN) {
        return (
            <div className="h-44 rounded-2xl bg-gradient-to-br from-lens-leafSoft via-lens-bg to-lens-beige border border-lens-beige flex items-center justify-center">
                <p className="text-[10px] text-lens-muted uppercase tracking-[0.2em]">Map preview unavailable — set NEXT_PUBLIC_MAPBOX_TOKEN</p>
            </div>
        );
    }

    return <div ref={containerRef} className="h-44 rounded-2xl overflow-hidden border border-lens-beige" />;
}
