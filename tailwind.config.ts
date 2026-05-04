import type { Config } from 'tailwindcss';

const config: Config = {
    content: ['./app/**/*.{js,ts,jsx,tsx,mdx}'],
    theme: {
        extend: {
            fontFamily: {
                sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
            },
            colors: {
                lens: {
                    bg: '#FAF7F2',       // warm off-white background
                    surface: '#FFFFFF',
                    beige: '#F2EBDF',    // soft beige
                    sand: '#E8DFD0',
                    leaf: '#3F8F5C',     // primary green accent
                    leafSoft: '#E6F2EA',
                    earth: '#8C7A5B',    // earth-tone secondary
                    ink: '#26352B',      // soft near-black for text (no harsh black)
                    muted: '#7A8079',
                    // Olive replaces rose/pink everywhere — calm, on-brand
                    // severity tone (used for "avoid" / "no" / "harmful").
                    olive: '#6F7B4A',        // deeper olive for icons + text
                    oliveSoft: '#F0F3DE',    // very pale olive for surfaces
                    oliveBorder: '#D9DFC0',  // subtle olive border
                },
            },
            boxShadow: {
                lens: '0 10px 40px -12px rgba(38, 53, 43, 0.18)',
                lensSoft: '0 4px 20px -6px rgba(38, 53, 43, 0.10)',
            },
            keyframes: {
                breathe: {
                    '0%, 100%': { transform: 'scale(1)', opacity: '0.7' },
                    '50%': { transform: 'scale(1.04)', opacity: '1' },
                },
                ripple: {
                    '0%': { transform: 'scale(0.8)', opacity: '0.6' },
                    '100%': { transform: 'scale(2.2)', opacity: '0' },
                },
            },
            animation: {
                breathe: 'breathe 3.5s ease-in-out infinite',
                ripple: 'ripple 2.5s ease-out infinite',
            },
        },
    },
    plugins: [],
};
export default config;
