'use client';

import { useState } from 'react';
import { Check, LogOut, LogIn, RotateCcw, Plus, X, Pencil } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { signOut } from '../../lib/auth';
import type { Allergy, Diet, Goal, Sensitivity, UserProfile } from '../../lib/types';
import { DIETS as DIET_REGISTRY, getDietInfo } from '../../lib/diets';
import { MacroBar } from '../components/MacroBar';

const GOALS: { value: Goal; label: string; helper: string }[] = [
    { value: 'general_wellness',     label: 'General wellness',     helper: 'Balanced, holistic guidance' },
    { value: 'fat_loss',             label: 'Fat loss',             helper: 'Lower sugar, higher fiber' },
    { value: 'muscle_gain',          label: 'Muscle gain',          helper: 'Reward protein, watch fillers' },
    { value: 'maintenance',          label: 'Maintenance',          helper: 'Steady, mindful intake' },
    { value: 'energy',               label: 'Energy & vitality',    helper: 'Steady fuel, fewer crashes' },
    { value: 'heart_health',         label: 'Heart health',         helper: 'Watch sat fat & sodium' },
    { value: 'athletic_performance', label: 'Athletic performance', helper: 'Recovery & training fuel' },
    { value: 'longevity',            label: 'Longevity',            helper: 'Whole foods, less processed' },
    { value: 'custom',               label: 'Something else',       helper: 'Tell us in your own words' },
];

// Diet list now sourced from `lib/diets.ts` — adds Alkaline + macro ratios.
const DIETS = DIET_REGISTRY;

const ALLERGIES: { value: Allergy; label: string }[] = [
    { value: 'nuts', label: 'Nuts' },
    { value: 'gluten', label: 'Gluten' },
    { value: 'dairy', label: 'Dairy' },
    { value: 'soy', label: 'Soy' },
    { value: 'eggs', label: 'Eggs' },
    { value: 'shellfish', label: 'Shellfish' },
];

const SENSITIVITIES: { value: Sensitivity; label: string; helper: string }[] = [
    { value: 'gut_health',   label: 'Gut sensitivity', helper: 'Flag carrageenan & similar irritants' },
    { value: 'inflammation', label: 'Inflammation',    helper: 'Penalize highly processed foods' },
    { value: 'blood_sugar',  label: 'Blood sugar',     helper: 'Stricter sugar limits' },
];

export function ProfileScreen({ profile, onChange, session, onSignedOut, onRestartOnboarding }: {
    profile: UserProfile;
    onChange: (next: UserProfile) => void;
    session: Session | null;
    onSignedOut: () => void;
    onRestartOnboarding: () => void;
}) {
    async function handleSignOut() {
        await signOut();
        onSignedOut();
    }

    function toggleAllergy(a: Allergy) {
        const has = profile.allergies.includes(a);
        onChange({ ...profile, allergies: has ? profile.allergies.filter(x => x !== a) : [...profile.allergies, a] });
    }
    function toggleSensitivity(s: Sensitivity) {
        const has = profile.sensitivities.includes(s);
        onChange({ ...profile, sensitivities: has ? profile.sensitivities.filter(x => x !== s) : [...profile.sensitivities, s] });
    }

    return (
        <div className="flex flex-col gap-6">
            <div>
                <h2 className="text-lg font-medium text-lens-ink">Personalize your lens</h2>
                <p className="text-xs text-lens-muted mt-1 leading-relaxed">
                    Your scores adjust to fit you. Nothing leaves this device until you sign in.
                </p>
            </div>

            {/* Account block */}
            <div className="bg-lens-surface rounded-3xl border border-lens-beige shadow-lensSoft p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-lens-leafSoft text-lens-leaf flex items-center justify-center">
                    {session ? <LogOut className="w-4 h-4" strokeWidth={1.6} /> : <LogIn className="w-4 h-4" strokeWidth={1.6} />}
                </div>
                <div className="flex-1 min-w-0">
                    {session ? (
                        <>
                            <p className="text-[10px] font-medium text-lens-muted uppercase tracking-[0.2em]">Signed in</p>
                            <p className="text-sm text-lens-ink truncate">{session.user.email}</p>
                        </>
                    ) : (
                        <>
                            <p className="text-[10px] font-medium text-lens-muted uppercase tracking-[0.2em]">Guest mode</p>
                            <p className="text-sm text-lens-ink">Sign in to sync across devices</p>
                        </>
                    )}
                </div>
                {session ? (
                    <button
                        onClick={handleSignOut}
                        className="px-4 py-2 text-xs uppercase tracking-[0.15em] rounded-full border border-lens-beige text-lens-muted hover:text-lens-ink hover:border-lens-leaf/40 transition-colors"
                    >
                        Sign out
                    </button>
                ) : (
                    <button
                        onClick={onSignedOut}
                        className="px-4 py-2 text-xs uppercase tracking-[0.15em] rounded-full bg-lens-leaf text-white"
                    >
                        Sign in
                    </button>
                )}
            </div>

            <Section label="Your goal">
                <div className="grid grid-cols-2 gap-2">
                    {GOALS.map(g => (
                        <Tile
                            key={g.value}
                            active={profile.goal === g.value}
                            onClick={() => onChange({ ...profile, goal: g.value })}
                            title={g.label}
                            helper={g.helper}
                            full={g.value === 'custom'}
                        />
                    ))}
                </div>
                {profile.goal === 'custom' && (
                    <div className="mt-2 bg-lens-surface rounded-2xl border border-lens-leaf/40 px-4 py-3 flex items-center gap-2">
                        <Pencil className="w-3.5 h-3.5 text-lens-muted" strokeWidth={1.7} />
                        <input
                            type="text"
                            placeholder="e.g. Lower cholesterol, post-pregnancy, marathon training…"
                            className="flex-1 bg-transparent outline-none text-sm text-lens-ink placeholder:text-lens-muted/60"
                            value={profile.goal_custom ?? ''}
                            onChange={(e) => onChange({ ...profile, goal_custom: e.target.value })}
                            maxLength={80}
                        />
                    </div>
                )}
            </Section>

            <Section label="Diet">
                <div className="flex flex-wrap gap-2 mb-3">
                    {DIETS.map(d => (
                        <Pill
                            key={d.value}
                            active={profile.diet === d.value}
                            onClick={() => onChange({ ...profile, diet: d.value })}
                            label={d.label}
                        />
                    ))}
                </div>
                {profile.diet !== 'none' && (
                    <div className="bg-lens-surface rounded-2xl border border-lens-leaf/30 p-4">
                        <p className="text-[10px] font-semibold text-lens-leaf uppercase tracking-[0.2em] mb-2">
                            {getDietInfo(profile.diet).label} · daily macro balance
                        </p>
                        <MacroBar
                            macros={getDietInfo(profile.diet).macros}
                            rationale={getDietInfo(profile.diet).rationale}
                            mode="full"
                        />
                    </div>
                )}
            </Section>

            <Section label="Allergies">
                <div className="flex flex-wrap gap-2 mb-3">
                    {ALLERGIES.map(a => (
                        <Pill
                            key={a.value}
                            active={profile.allergies.includes(a.value)}
                            onClick={() => toggleAllergy(a.value)}
                            label={a.label}
                        />
                    ))}
                </div>
                <CustomAllergyEditor
                    items={profile.custom_allergies}
                    onAdd={(t) => {
                        const term = t.trim().toLowerCase();
                        if (!term || profile.custom_allergies.includes(term)) return;
                        onChange({ ...profile, custom_allergies: [...profile.custom_allergies, term] });
                    }}
                    onRemove={(t) => onChange({ ...profile, custom_allergies: profile.custom_allergies.filter(x => x !== t) })}
                />
            </Section>

            <Section label="Sensitivities">
                <div className="space-y-2">
                    {SENSITIVITIES.map(s => (
                        <Tile
                            key={s.value}
                            active={profile.sensitivities.includes(s.value)}
                            onClick={() => toggleSensitivity(s.value)}
                            title={s.label}
                            helper={s.helper}
                            full
                        />
                    ))}
                </div>
            </Section>

            <Section label="Additives">
                <Tile
                    active={profile.avoid_additives}
                    onClick={() => onChange({ ...profile, avoid_additives: !profile.avoid_additives })}
                    title="Avoid artificial additives"
                    helper="Stricter penalties for flagged ingredients"
                    full
                />
            </Section>

            <button
                onClick={onRestartOnboarding}
                className="flex items-center justify-center gap-2 py-3 rounded-2xl border border-lens-beige text-xs uppercase tracking-[0.2em] text-lens-muted hover:text-lens-leaf hover:border-lens-leaf/40 transition-colors"
            >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.7} />
                Re-run setup
            </button>
        </div>
    );
}

function CustomAllergyEditor({ items, onAdd, onRemove }: {
    items: string[];
    onAdd: (term: string) => void;
    onRemove: (term: string) => void;
}) {
    const [draft, setDraft] = useState('');
    function commit() {
        if (!draft.trim()) return;
        onAdd(draft);
        setDraft('');
    }
    return (
        <div>
            <div className="bg-lens-surface rounded-2xl border border-lens-beige px-3 py-2 flex items-center gap-2 focus-within:border-lens-leaf/60 transition-colors">
                <Plus className="w-3.5 h-3.5 text-lens-muted" strokeWidth={1.7} />
                <input
                    type="text"
                    placeholder="Add anything else (sesame, sulfites, MSG…)"
                    className="flex-1 bg-transparent outline-none text-sm text-lens-ink placeholder:text-lens-muted/60 py-1"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ',') {
                            e.preventDefault();
                            commit();
                        }
                    }}
                    maxLength={40}
                />
                {draft.trim() && (
                    <button onClick={commit} className="text-[10px] uppercase tracking-[0.15em] text-lens-leaf hover:text-lens-ink transition-colors">Add</button>
                )}
            </div>
            {items.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                    {items.map(t => (
                        <span key={t} className="inline-flex items-center gap-1 pl-3 pr-1.5 py-1 rounded-full bg-lens-oliveSoft text-lens-olive border border-lens-oliveBorder text-xs">
                            {t}
                            <button
                                onClick={() => onRemove(t)}
                                className="w-4 h-4 rounded-full hover:bg-lens-olive/10 transition-colors flex items-center justify-center"
                                aria-label={`Remove ${t}`}
                            >
                                <X className="w-3 h-3" strokeWidth={2} />
                            </button>
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div>
            <p className="text-[10px] font-semibold text-lens-muted uppercase tracking-[0.2em] mb-3">{label}</p>
            {children}
        </div>
    );
}

function Pill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className={`px-4 py-2 rounded-full text-xs transition-colors ${
                active
                    ? 'bg-lens-leaf text-white'
                    : 'bg-lens-surface text-lens-ink border border-lens-beige hover:border-lens-leaf/40'
            }`}
        >
            {label}
        </button>
    );
}

function Tile({ title, helper, active, onClick, full = false }: {
    title: string;
    helper?: string;
    active: boolean;
    onClick: () => void;
    full?: boolean;
}) {
    return (
        <button
            onClick={onClick}
            className={`relative ${full ? 'w-full' : ''} text-left rounded-2xl p-4 border transition-all ${
                active
                    ? 'bg-lens-leafSoft border-lens-leaf shadow-lensSoft'
                    : 'bg-lens-surface border-lens-beige hover:border-lens-leaf/40'
            }`}
        >
            {active && (
                <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-lens-leaf text-white flex items-center justify-center">
                    <Check className="w-3 h-3" strokeWidth={3} />
                </div>
            )}
            <p className={`text-sm font-medium ${active ? 'text-lens-leaf' : 'text-lens-ink'}`}>{title}</p>
            {helper && <p className="text-[10px] text-lens-muted mt-1 leading-relaxed pr-6">{helper}</p>}
        </button>
    );
}
