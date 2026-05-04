'use client';

import { useState } from 'react';
import { ArrowRight, ArrowLeft, Check, Leaf, Salad, ShieldOff, Activity, X, Plus, Pencil } from 'lucide-react';
import type { Allergy, Diet, Goal, Sensitivity, UserProfile } from '../../lib/types';
import { defaultProfile } from '../../lib/profile';
import { DIETS as DIET_REGISTRY, getDietInfo } from '../../lib/diets';
import { MacroBar } from '../components/MacroBar';

type StepId = 'welcome' | 'goal' | 'diet' | 'allergies' | 'sensitivities' | 'done';

const STEPS: StepId[] = ['welcome', 'goal', 'diet', 'allergies', 'sensitivities', 'done'];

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

// Diet list now sourced from `lib/diets.ts` — single source of truth for
// labels, helpers, and macro ratios. Add/remove diets there, never here.
const DIETS = DIET_REGISTRY;

const ALLERGIES: { value: Allergy; label: string }[] = [
    { value: 'nuts',      label: 'Tree nuts' },
    { value: 'gluten',    label: 'Gluten' },
    { value: 'dairy',     label: 'Dairy' },
    { value: 'soy',       label: 'Soy' },
    { value: 'eggs',      label: 'Eggs' },
    { value: 'shellfish', label: 'Shellfish' },
];

const SENSITIVITIES: { value: Sensitivity; label: string; helper: string }[] = [
    { value: 'gut_health',   label: 'Gut sensitivity', helper: 'Flag carrageenan & similar irritants' },
    { value: 'inflammation', label: 'Inflammation',    helper: 'Penalize highly processed foods' },
    { value: 'blood_sugar',  label: 'Blood sugar',     helper: 'Stricter sugar limits' },
];

export function OnboardingScreen({ initial, onComplete, onSkip }: {
    initial: UserProfile;
    onComplete: (profile: UserProfile) => void;
    onSkip: () => void;
}) {
    const [stepIdx, setStepIdx] = useState(0);
    const [profile, setProfile] = useState<UserProfile>({ ...defaultProfile, ...initial });
    const step = STEPS[stepIdx];

    const next = () => setStepIdx(i => Math.min(STEPS.length - 1, i + 1));
    const back = () => setStepIdx(i => Math.max(0, i - 1));

    function toggle<T extends string>(arr: T[], v: T): T[] {
        return arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];
    }

    return (
        <div className="min-h-screen w-full bg-lens-bg flex flex-col">
            {/* Header */}
            <header className="px-6 pt-12 pb-4 flex items-center justify-between max-w-md w-full mx-auto">
                <div>
                    <h1 className="text-xl font-medium text-lens-ink tracking-tight">Calibrate your lens</h1>
                    <p className="text-[11px] text-lens-muted mt-0.5">A few calm questions — your scores adjust to fit you.</p>
                </div>
                {step !== 'done' && (
                    <button onClick={onSkip} className="text-[10px] uppercase tracking-[0.2em] text-lens-muted hover:text-lens-ink transition-colors">Skip</button>
                )}
            </header>

            {/* Progress dots */}
            <div className="flex justify-center gap-1.5 mb-4">
                {STEPS.map((s, i) => (
                    <span
                        key={s}
                        className={`h-1.5 rounded-full transition-all ${
                            i < stepIdx ? 'w-6 bg-lens-leaf'
                            : i === stepIdx ? 'w-10 bg-lens-leaf'
                            : 'w-1.5 bg-lens-beige'
                        }`}
                    />
                ))}
            </div>

            {/* Step content */}
            <div className="flex-1 max-w-md w-full mx-auto px-6 pb-32">
                {step === 'welcome' && <Welcome />}

                {step === 'goal' && (
                    <Step
                        icon={<Leaf className="w-5 h-5 text-lens-leaf" strokeWidth={1.7} />}
                        title="What's your goal?"
                        helper="The single most important input — every score adjusts around this. Don't see yours? Pick Something else."
                    >
                        <div className="grid grid-cols-2 gap-2">
                            {GOALS.map(g => (
                                <Tile
                                    key={g.value}
                                    active={profile.goal === g.value}
                                    onClick={() => setProfile({ ...profile, goal: g.value })}
                                    title={g.label}
                                    helper={g.helper}
                                    full={g.value === 'custom'}
                                />
                            ))}
                        </div>

                        {profile.goal === 'custom' && (
                            <div className="mt-3 bg-lens-surface rounded-2xl border border-lens-leaf/40 px-4 py-3 flex items-center gap-2">
                                <Pencil className="w-3.5 h-3.5 text-lens-muted" strokeWidth={1.7} />
                                <input
                                    type="text"
                                    placeholder="e.g. Lower cholesterol, post-pregnancy, training for a marathon…"
                                    className="flex-1 bg-transparent outline-none text-sm text-lens-ink placeholder:text-lens-muted/60"
                                    value={profile.goal_custom ?? ''}
                                    onChange={(e) => setProfile({ ...profile, goal_custom: e.target.value })}
                                    autoFocus
                                    maxLength={80}
                                />
                            </div>
                        )}
                    </Step>
                )}

                {step === 'diet' && (
                    <Step
                        icon={<Salad className="w-5 h-5 text-lens-leaf" strokeWidth={1.7} />}
                        title="How do you eat?"
                        helper="Pick the one that fits best. The bar shows the typical carbs / protein / fats balance — tap any pattern to see the full breakdown."
                    >
                        <div className="space-y-2">
                            {DIETS.map(d => (
                                <DietTile
                                    key={d.value}
                                    active={profile.diet === d.value}
                                    onClick={() => setProfile({ ...profile, diet: d.value })}
                                    info={d}
                                />
                            ))}
                        </div>
                    </Step>
                )}

                {step === 'allergies' && (
                    <Step
                        icon={<ShieldOff className="w-5 h-5 text-lens-leaf" strokeWidth={1.7} />}
                        title="Anything you avoid?"
                        helper="If a product carries an allergen you've flagged, the score clamps down hard."
                    >
                        <div className="flex flex-wrap gap-2 mb-5">
                            {ALLERGIES.map(a => (
                                <Pill
                                    key={a.value}
                                    active={profile.allergies.includes(a.value)}
                                    onClick={() => setProfile({ ...profile, allergies: toggle(profile.allergies, a.value) })}
                                    label={a.label}
                                />
                            ))}
                        </div>

                        <CustomAllergyInput
                            items={profile.custom_allergies}
                            onAdd={(t) => setProfile({ ...profile, custom_allergies: addUnique(profile.custom_allergies, t) })}
                            onRemove={(t) => setProfile({ ...profile, custom_allergies: profile.custom_allergies.filter(x => x !== t) })}
                        />

                        <p className="text-[10px] text-lens-muted mt-3 leading-relaxed">
                            None apply? Leave them all unselected and continue.
                        </p>
                    </Step>
                )}

                {step === 'sensitivities' && (
                    <Step
                        icon={<Activity className="w-5 h-5 text-lens-leaf" strokeWidth={1.7} />}
                        title="Your body's signals"
                        helper="Optional. Helps us flag the right ingredients with extra care."
                    >
                        <div className="space-y-2">
                            {SENSITIVITIES.map(s => (
                                <Tile
                                    key={s.value}
                                    active={profile.sensitivities.includes(s.value)}
                                    onClick={() => setProfile({ ...profile, sensitivities: toggle(profile.sensitivities, s.value) })}
                                    title={s.label}
                                    helper={s.helper}
                                    full
                                />
                            ))}
                            <Tile
                                active={profile.avoid_additives}
                                onClick={() => setProfile({ ...profile, avoid_additives: !profile.avoid_additives })}
                                title="Avoid artificial additives"
                                helper="Stricter penalties for flagged ingredients overall"
                                full
                            />
                        </div>
                    </Step>
                )}

                {step === 'done' && <Done profile={profile} />}
            </div>

            {/* Footer nav */}
            <div className="fixed left-0 right-0 bottom-0 bg-gradient-to-t from-lens-bg via-lens-bg/95 to-transparent pt-8 pb-6">
                <div className="max-w-md mx-auto px-6 flex items-center gap-3">
                    {stepIdx > 0 && step !== 'done' && (
                        <button
                            onClick={back}
                            className="w-12 h-12 rounded-2xl bg-lens-surface border border-lens-beige flex items-center justify-center text-lens-muted hover:text-lens-ink transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                        </button>
                    )}
                    {step !== 'done' ? (
                        <button
                            onClick={next}
                            className="flex-1 py-3.5 rounded-2xl bg-lens-leaf text-white text-sm font-medium tracking-wide flex items-center justify-center gap-2 shadow-[0_8px_24px_-8px_rgba(63,143,92,0.5)] active:scale-[0.99] transition-transform"
                        >
                            {step === 'welcome' ? 'Begin' : 'Continue'}
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    ) : (
                        <button
                            onClick={() => onComplete(profile)}
                            className="flex-1 py-3.5 rounded-2xl bg-lens-leaf text-white text-sm font-medium tracking-wide flex items-center justify-center gap-2 shadow-[0_8px_24px_-8px_rgba(63,143,92,0.5)] active:scale-[0.99] transition-transform"
                        >
                            Start scanning
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

function Welcome() {
    return (
        <div className="flex flex-col items-center text-center pt-8 pb-4">
            {/* Lens emblem */}
            <div className="relative w-32 h-32 mb-8 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-lens-leafSoft animate-breathe" />
                <div className="absolute inset-3 rounded-full border border-lens-leaf/30" />
                <div className="absolute inset-7 rounded-full border border-lens-leaf/40" />
                <div className="relative w-14 h-14 rounded-full bg-lens-surface shadow-lens flex items-center justify-center">
                    <Leaf className="w-6 h-6 text-lens-leaf" strokeWidth={1.5} />
                </div>
            </div>

            <h2 className="text-2xl font-medium text-lens-ink leading-tight">A clearer view of what you eat</h2>
            <p className="text-sm text-lens-muted mt-3 leading-relaxed max-w-xs">
                Neutralens scores every product against <em className="not-italic text-lens-ink">your</em> goals, allergies, and sensitivities — not a generic average.
            </p>

            {/* Two-step process timeline — vertical with a connecting line so it
                reads as a single flow, not two parallel facts. */}
            <div className="mt-10 w-full max-w-xs text-left">
                <ProcessStep number={1} title="Quick setup" helper="4 questions, under a minute" connect />
                <ProcessStep number={2} title="Adjust anytime" helper="Right from your profile" />
            </div>
        </div>
    );
}

function ProcessStep({ number, title, helper, connect }: {
    number: number;
    title: string;
    helper: string;
    connect?: boolean;
}) {
    return (
        <div className="flex gap-4">
            <div className="flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-lens-leafSoft text-lens-leaf flex items-center justify-center text-sm font-medium">
                    {number}
                </div>
                {connect && <div className="w-px flex-1 bg-lens-beige min-h-[24px] my-1" />}
            </div>
            <div className={connect ? 'pb-5' : ''}>
                <p className="text-base font-medium text-lens-ink leading-tight">{title}</p>
                <p className="text-sm text-lens-muted mt-1 leading-relaxed">{helper}</p>
            </div>
        </div>
    );
}

function Done({ profile }: { profile: UserProfile }) {
    const goalLabel = profile.goal === 'custom'
        ? (profile.goal_custom?.trim() || 'Custom goal')
        : profile.goal.replace(/_/g, ' ');
    const allergyList = [
        ...profile.allergies,
        ...profile.custom_allergies,
    ];
    const summary = [
        ['Goal',          goalLabel],
        ['Diet',          profile.diet === 'none' ? 'No preference' : profile.diet],
        ['Allergies',     allergyList.length === 0 ? 'None' : allergyList.join(', ')],
        ['Sensitivities', profile.sensitivities.length === 0 ? 'None' : profile.sensitivities.join(', ').replace(/_/g, ' ')],
    ] as const;

    return (
        <div className="flex flex-col items-center text-center pt-8 pb-4">
            <div className="relative w-24 h-24 mb-6 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-lens-leafSoft" />
                <div className="relative w-12 h-12 rounded-full bg-lens-leaf flex items-center justify-center">
                    <Check className="w-6 h-6 text-white" strokeWidth={2.4} />
                </div>
            </div>
            <h2 className="text-2xl font-medium text-lens-ink leading-tight">Your lens is calibrated</h2>
            <p className="text-sm text-lens-muted mt-2 leading-relaxed max-w-xs">
                You'll see scores tuned for your profile from your very first scan.
            </p>

            <div className="mt-6 w-full bg-lens-surface rounded-3xl border border-lens-beige p-5 space-y-3">
                {summary.map(([label, value]) => (
                    <div key={label} className="flex items-start justify-between gap-4">
                        <span className="text-[10px] font-medium text-lens-muted uppercase tracking-[0.2em] mt-1">{label}</span>
                        <span className="text-sm text-lens-ink text-right capitalize">{value}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

function Step({ icon, title, helper, children }: {
    icon: React.ReactNode;
    title: string;
    helper: string;
    children: React.ReactNode;
}) {
    return (
        <div className="pt-4">
            <div className="flex items-center gap-2 mb-2">
                {icon}
                <p className="text-[10px] font-semibold text-lens-muted uppercase tracking-[0.2em]">Step</p>
            </div>
            <h2 className="text-2xl font-medium text-lens-ink leading-tight">{title}</h2>
            <p className="text-sm text-lens-muted mt-2 leading-relaxed mb-6">{helper}</p>
            {children}
        </div>
    );
}

function Pill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className={`px-4 py-2.5 rounded-full text-sm transition-colors ${
                active
                    ? 'bg-lens-leaf text-white'
                    : 'bg-lens-surface text-lens-ink border border-lens-beige hover:border-lens-leaf/40'
            }`}
        >
            {label}
        </button>
    );
}

function DietTile({ info, active, onClick }: {
    info: {
        label: string;
        helper: string;
        macros: { carbs: number; protein: number; fat: number };
        rationale: string;
    };
    active: boolean;
    onClick: () => void;
}) {
    return (
        <button
            onClick={onClick}
            className={`relative w-full text-left rounded-2xl p-5 border transition-all ${
                active
                    ? 'bg-lens-leafSoft border-lens-leaf shadow-lensSoft'
                    : 'bg-lens-surface border-lens-beige hover:border-lens-leaf/40'
            }`}
        >
            {active && (
                <div className="absolute top-4 right-4 w-6 h-6 rounded-full bg-lens-leaf text-white flex items-center justify-center">
                    <Check className="w-3.5 h-3.5" strokeWidth={3} />
                </div>
            )}
            <p className={`text-lg font-medium leading-tight pr-8 ${active ? 'text-lens-leaf' : 'text-lens-ink'}`}>
                {info.label}
            </p>
            <p className="text-sm text-lens-muted mt-1 leading-relaxed pr-6">{info.helper}</p>

            <div className="mt-3">
                <MacroBar macros={info.macros} mode="compact" />
                <p className="text-xs text-lens-muted mt-2 tabular-nums">
                    {info.macros.carbs}% Carbs · {info.macros.protein}% Protein · {info.macros.fat}% Fats
                </p>
            </div>

            {/* Drop-down: expanded breakdown lives inside the same tile when selected. */}
            {active && (
                <div className="mt-4 pt-4 border-t border-lens-leaf/20">
                    <p className="text-[10px] font-semibold text-lens-leaf uppercase tracking-[0.2em] mb-2">
                        Daily macro balance
                    </p>
                    <MacroBar
                        macros={info.macros}
                        rationale={info.rationale}
                        mode="full"
                    />
                </div>
            )}
        </button>
    );
}

function addUnique(arr: string[], raw: string): string[] {
    const term = raw.trim().toLowerCase();
    if (!term) return arr;
    if (arr.includes(term)) return arr;
    return [...arr, term];
}

function CustomAllergyInput({ items, onAdd, onRemove }: {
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
            <p className="text-[10px] font-semibold text-lens-muted uppercase tracking-[0.2em] mb-2">Anything else</p>
            <div className="bg-lens-surface rounded-2xl border border-lens-beige px-3 py-2 flex items-center gap-2 focus-within:border-lens-leaf/60 transition-colors">
                <Plus className="w-3.5 h-3.5 text-lens-muted" strokeWidth={1.7} />
                <input
                    type="text"
                    placeholder="Type an ingredient and press Enter (e.g. sesame, sulfites, MSG)"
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
                <div className="flex flex-wrap gap-1.5 mt-3">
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
