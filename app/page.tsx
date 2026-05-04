'use client';

import { useEffect, useState } from 'react';
import { ScanLine, Search, User, type LucideIcon } from 'lucide-react';
import { defaultProfile, loadProfile, saveProfile, fetchRemoteProfile, pushRemoteProfile } from '../lib/profile';
import { useSession } from '../lib/auth';
import type { UserProfile } from '../lib/types';
import { ScanScreen } from './screens/ScanScreen';
import { SearchScreen } from './screens/SearchScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { AuthScreen } from './screens/AuthScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { isOnboardedLocal, markOnboardedLocal, clearOnboardedLocal } from '../lib/onboarding';

type Tab = 'scan' | 'search' | 'profile';

export default function Home() {
    const session = useSession();
    const [guest, setGuest] = useState(false);
    const [tab, setTab] = useState<Tab>('scan');
    const [profile, setProfile] = useState<UserProfile>(defaultProfile);
    const [onboarded, setOnboarded] = useState(false);

    useEffect(() => { setProfile(loadProfile()); setOnboarded(isOnboardedLocal()); }, []);

    // Persist guest mode across reloads so anonymous users don't keep seeing the gate.
    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (window.localStorage.getItem('neutralens.guest') === '1') setGuest(true);
    }, []);
    function continueAsGuest() {
        if (typeof window !== 'undefined') window.localStorage.setItem('neutralens.guest', '1');
        setGuest(true);
    }

    // When the user signs in: pull their cloud profile if it exists; otherwise
    // upload the local one so they don't lose what they've configured as a guest.
    useEffect(() => {
        if (!session || session === 'loading') return;
        const userId = session.user.id;
        let active = true;
        (async () => {
            const remote = await fetchRemoteProfile(userId);
            if (!active) return;
            if (remote) {
                setProfile(remote);
                saveProfile(remote);
            } else {
                const local = loadProfile();
                await pushRemoteProfile(userId, local);
            }
        })();
        return () => { active = false; };
    }, [session]);

    function updateProfile(next: UserProfile) {
        setProfile(next);
        saveProfile(next);
        if (session && session !== 'loading') {
            pushRemoteProfile(session.user.id, next);
        }
    }

    function finishOnboarding(next: UserProfile) {
        updateProfile(next);
        markOnboardedLocal();
        setOnboarded(true);
    }

    function skipOnboarding() {
        markOnboardedLocal();
        setOnboarded(true);
    }

    function restartOnboarding() {
        clearOnboardedLocal();
        setOnboarded(false);
    }

    // Initial session check still resolving: render a calm placeholder.
    if (session === 'loading') {
        return (
            <main className="min-h-screen bg-lens-bg flex items-center justify-center">
                <div className="w-12 h-12 rounded-full border-2 border-lens-leaf/30 border-t-lens-leaf animate-spin" />
            </main>
        );
    }

    // Not signed in and hasn't chosen guest yet → gate behind AuthScreen.
    if (!session && !guest) {
        return <AuthScreen onContinueAsGuest={continueAsGuest} />;
    }

    // First launch (or user re-ran setup) → onboarding wizard.
    if (!onboarded) {
        return <OnboardingScreen initial={profile} onComplete={finishOnboarding} onSkip={skipOnboarding} />;
    }

    return (
        <main className="min-h-screen bg-lens-bg flex justify-center items-start sm:items-center p-0 sm:p-6">
            <div className="w-full max-w-[440px] sm:h-[880px] bg-lens-bg sm:rounded-[2.75rem] overflow-hidden flex flex-col sm:border sm:border-lens-beige sm:shadow-lens relative">

                {/* Header */}
                <header className="px-6 pt-12 pb-4 flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-medium text-lens-ink tracking-tight">Neutralens</h1>
                        <p className="text-[11px] text-lens-muted mt-0.5">Clarity through a lens</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-lens-leaf animate-pulse" />
                        <span className="text-[10px] text-lens-leaf uppercase tracking-[0.2em]">Live</span>
                    </div>
                </header>

                {/* Active screen */}
                <div className="flex-1 overflow-y-auto px-5 pb-28 pt-2">
                    {tab === 'scan' && <ScanScreen profile={profile} />}
                    {tab === 'search' && <SearchScreen profile={profile} />}
                    {tab === 'profile' && (
                        <ProfileScreen
                            profile={profile}
                            onChange={updateProfile}
                            session={session}
                            onSignedOut={() => {
                                if (typeof window !== 'undefined') window.localStorage.removeItem('neutralens.guest');
                                setGuest(false);
                            }}
                            onRestartOnboarding={restartOnboarding}
                        />
                    )}
                </div>

                {/* Floating bottom nav */}
                <nav className="absolute bottom-5 left-5 right-5 bg-lens-surface/90 backdrop-blur-xl rounded-full border border-lens-beige shadow-lens flex justify-around items-center py-2.5">
                    <NavItem icon={ScanLine} label="Scan"    active={tab === 'scan'}    onClick={() => setTab('scan')} />
                    <NavItem icon={Search}   label="Search"  active={tab === 'search'}  onClick={() => setTab('search')} />
                    <NavItem icon={User}     label="Profile" active={tab === 'profile'} onClick={() => setTab('profile')} />
                </nav>
            </div>
        </main>
    );
}

function NavItem({ icon: Icon, label, active, onClick }: {
    icon: LucideIcon;
    label: string;
    active: boolean;
    onClick: () => void;
}) {
    return (
        <button
            onClick={onClick}
            className={`flex flex-col items-center gap-0.5 px-5 py-1 rounded-full transition-colors ${
                active ? 'text-lens-leaf' : 'text-lens-muted hover:text-lens-ink'
            }`}
        >
            <Icon className="w-5 h-5" strokeWidth={active ? 2 : 1.5} />
            <span className="text-[9px] uppercase tracking-[0.15em]">{label}</span>
        </button>
    );
}
