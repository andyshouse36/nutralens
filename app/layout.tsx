import './globals.css';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata = {
    title: 'Neutralens — Clarity through a lens',
    description: 'Personalized product intelligence for what you consume.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className={inter.variable}>
            <body className="antialiased font-sans bg-stone-50 text-stone-800">{children}</body>
        </html>
    );
}
