'use client';

import { useState } from 'react';
import { Mail, Lock, ArrowRight, Loader2, Leaf } from 'lucide-react';
import { signInWithPassword, signUpWithPassword } from '../../lib/auth';

type Mode = 'signin' | 'signup';

export function AuthScreen({ onContinueAsGuest }: { onContinueAsGuest: () => void }) {
    const [mode, setMode] = useState<Mode>('signin');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [info, setInfo] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    function valid() {
        return /\S+@\S+\.\S+/.test(email) && password.length >= 6;
    }

    async function submit() {
        if (!valid() || busy) return;
        setBusy(true);
        setError(null);
        setInfo(null);
        try {
            const fn = mode === 'signin' ? signInWithPassword : signUpWithPassword;
            const { data, error } = await fn(email, password);
            if (error) {
                setError(error.message);
                return;
            }
            // On signup Supabase often returns no session until email is confirmed.
            if (mode === 'signup' && !data.session) {
                setInfo('Check your inbox to confirm your email, then sign in.');
                setMode('signin');
                setPassword('');
            }
            // On signin success, the auth listener in page.tsx swaps to the main app.
        } catch (e: any) {
            setError(e?.message ?? 'Something went wrong. Try again in a moment.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="min-h-screen w-full bg-lens-bg flex flex-col items-center justify-center px-6 py-10">
            {/* Lens emblem */}
            <div className="relative w-24 h-24 mb-8 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-lens-leafSoft" />
                <div className="absolute inset-3 rounded-full border border-lens-leaf/30" />
                <div className="absolute inset-6 rounded-full border border-lens-leaf/40" />
                <div className="relative w-10 h-10 rounded-full bg-lens-surface shadow-lensSoft flex items-center justify-center">
                    <Leaf className="w-5 h-5 text-lens-leaf" strokeWidth={1.6} />
                </div>
            </div>

            <h1 className="text-3xl font-medium text-lens-ink tracking-tight">Neutralens</h1>
            <p className="text-sm text-lens-muted mt-1">Clarity through a lens</p>

            <div className="mt-10 w-full max-w-sm">
                {/* Mode toggle */}
                <div className="bg-lens-beige/60 rounded-full p-1 flex mb-6">
                    <button
                        onClick={() => { setMode('signin'); setError(null); setInfo(null); }}
                        className={`flex-1 py-2 text-xs uppercase tracking-[0.15em] rounded-full transition-colors ${
                            mode === 'signin' ? 'bg-lens-surface text-lens-ink shadow-lensSoft' : 'text-lens-muted'
                        }`}
                    >
                        Sign in
                    </button>
                    <button
                        onClick={() => { setMode('signup'); setError(null); setInfo(null); }}
                        className={`flex-1 py-2 text-xs uppercase tracking-[0.15em] rounded-full transition-colors ${
                            mode === 'signup' ? 'bg-lens-surface text-lens-ink shadow-lensSoft' : 'text-lens-muted'
                        }`}
                    >
                        Create account
                    </button>
                </div>

                {/* Email */}
                <label className="block bg-lens-surface rounded-2xl border border-lens-beige px-4 py-3 mb-3 focus-within:border-lens-leaf/60 transition-colors">
                    <span className="flex items-center gap-2 text-[10px] font-medium text-lens-muted uppercase tracking-[0.2em]">
                        <Mail className="w-3 h-3" /> Email
                    </span>
                    <input
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        placeholder="you@domain.com"
                        className="w-full mt-1 bg-transparent outline-none text-sm text-lens-ink placeholder:text-lens-muted/60"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
                    />
                </label>

                {/* Password */}
                <label className="block bg-lens-surface rounded-2xl border border-lens-beige px-4 py-3 mb-2 focus-within:border-lens-leaf/60 transition-colors">
                    <span className="flex items-center gap-2 text-[10px] font-medium text-lens-muted uppercase tracking-[0.2em]">
                        <Lock className="w-3 h-3" /> Password
                    </span>
                    <input
                        type="password"
                        autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                        placeholder={mode === 'signup' ? 'At least 6 characters' : '••••••••'}
                        className="w-full mt-1 bg-transparent outline-none text-sm text-lens-ink placeholder:text-lens-muted/60"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
                    />
                </label>

                {error && (
                    <div className="text-xs text-lens-olive bg-lens-oliveSoft border border-lens-oliveBorder rounded-2xl px-4 py-2.5 mt-2 leading-relaxed">
                        {error}
                    </div>
                )}
                {info && (
                    <div className="text-xs text-lens-leaf bg-lens-leafSoft border border-lens-leaf/20 rounded-2xl px-4 py-2.5 mt-2 leading-relaxed">
                        {info}
                    </div>
                )}

                <button
                    onClick={submit}
                    disabled={!valid() || busy}
                    className="w-full mt-4 py-3.5 rounded-2xl bg-lens-leaf text-white text-sm font-medium tracking-wide flex items-center justify-center gap-2 shadow-[0_8px_24px_-8px_rgba(63,143,92,0.5)] disabled:opacity-50 disabled:shadow-none active:scale-[0.99] transition-transform"
                >
                    {busy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                        <>
                            {mode === 'signin' ? 'Sign in' : 'Create account'}
                            <ArrowRight className="w-4 h-4" />
                        </>
                    )}
                </button>

                <button
                    onClick={onContinueAsGuest}
                    className="w-full mt-3 py-3 text-xs uppercase tracking-[0.2em] text-lens-muted hover:text-lens-ink transition-colors"
                >
                    Continue without an account
                </button>

                <p className="text-[10px] text-lens-muted/80 text-center mt-6 leading-relaxed">
                    Free to scan and search. Personalization, price tracking, and advanced insights unlock with Premium.
                </p>
            </div>
        </div>
    );
}
