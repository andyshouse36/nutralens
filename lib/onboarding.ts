// Tracks whether the user has completed the User Profile Setup wizard.
// Source of truth is local for guests; for signed-in users we also write a
// flag column on user_profiles so other devices skip onboarding too.

const KEY = 'neutralens.onboarded.v1';

export function isOnboardedLocal(): boolean {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(KEY) === '1';
}

export function markOnboardedLocal() {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(KEY, '1');
}

export function clearOnboardedLocal() {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(KEY);
}
