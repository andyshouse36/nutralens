'use client';

import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../app/supabase';

// Reactive Supabase session hook. Returns null until the initial check resolves
// so we can show a calm splash instead of flashing the wrong screen.
export function useSession() {
    const [session, setSession] = useState<Session | null | 'loading'>('loading');

    useEffect(() => {
        let active = true;
        supabase.auth.getSession().then(({ data }) => {
            if (active) setSession(data.session ?? null);
        });
        const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
            setSession(next ?? null);
        });
        return () => { active = false; sub.subscription.unsubscribe(); };
    }, []);

    return session;
}

export async function signInWithPassword(email: string, password: string) {
    return supabase.auth.signInWithPassword({ email: email.trim(), password });
}

export async function signUpWithPassword(email: string, password: string) {
    return supabase.auth.signUp({ email: email.trim(), password });
}

export async function signOut() {
    return supabase.auth.signOut();
}
