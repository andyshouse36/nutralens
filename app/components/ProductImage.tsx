'use client';

import { useState } from 'react';
import { Leaf } from 'lucide-react';

// Soft, on-brand product thumbnail. Shows the real product photo when
// available; falls back to a leaf placeholder so layout stays stable.
export function ProductImage({ src, alt, size = 'md' }: {
    src: string | null | undefined;
    alt?: string;
    size?: 'sm' | 'md' | 'lg';
}) {
    const [errored, setErrored] = useState(false);
    const dim = size === 'lg' ? 'w-20 h-20' : size === 'sm' ? 'w-11 h-11' : 'w-14 h-14';
    const radius = size === 'lg' ? 'rounded-3xl' : size === 'sm' ? 'rounded-xl' : 'rounded-2xl';
    const iconSize = size === 'lg' ? 'w-7 h-7' : size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';

    const showImage = !!src && !errored;

    return (
        <div className={`${dim} ${radius} bg-lens-leafSoft flex items-center justify-center overflow-hidden flex-shrink-0 border border-lens-beige/60`}>
            {showImage ? (
                // Plain <img> on purpose — these are remote URLs from any CDN
                // (OpenFoodFacts mirror in particular). Switching to next/image
                // would require whitelisting every CDN ahead of time.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={src}
                    alt={alt ?? ''}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    onError={() => setErrored(true)}
                />
            ) : (
                <Leaf className={`${iconSize} text-lens-leaf/70`} strokeWidth={1.6} />
            )}
        </div>
    );
}
