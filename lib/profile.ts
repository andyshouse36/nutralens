import { supabase } from '../app/supabase';
import type { UserProfile } from './types';

const KEY = 'neutralens.profile.v1';

export const defaultProfile: UserProfile = {
    goal: 'general_wellness',
    goal_custom: null,
    diet: 'none',
    allergies: [],
    custom_allergies: [],
    sensitivities: [],
    avoid_additives: true,
};

export function loadProfile(): UserProfile {
    if (typeof window === 'undefined') return defaultProfile;
    try {
        const raw = window.localStorage.getItem(KEY);
        if (!raw) return defaultProfile;
        return { ...defaultProfile, ...JSON.parse(raw) };
    } catch {
        return defaultProfile;
    }
}

export function saveProfile(profile: UserProfile) {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(KEY, JSON.stringify(profile));
}

// Supabase round-trip — used when the user is signed in. Falls back silently
// if the user_profiles table isn't migrated yet so the UI still functions.
export async function fetchRemoteProfile(userId: string): Promise<UserProfile | null> {
    const { data, error } = await supabase
        .from('user_profiles')
        .select('goal, diet, allergies, sensitivities, avoid_additives')
        .eq('user_id', userId)
        .maybeSingle();
    if (error) {
        if (!String(error.message).includes('Could not find the table')) {
            console.warn('fetchRemoteProfile:', error.message);
        }
        return null;
    }
    if (!data) return null;
    return { ...defaultProfile, ...(data as Partial<UserProfile>) };
}

export async function pushRemoteProfile(userId: string, profile: UserProfile) {
    const { error } = await supabase
        .from('user_profiles')
        .upsert({ user_id: userId, ...profile, updated_at: new Date().toISOString() });
    if (error && !String(error.message).includes('Could not find the table')) {
        console.warn('pushRemoteProfile:', error.message);
    }
}
