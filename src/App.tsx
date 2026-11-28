import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Car,
  Check,
  Copy,
  Home,
  KeyRound,
  Leaf,
  Loader2,
  MapPin,
  RefreshCw,
  Share2,
  ShieldAlert,
  Sparkles,
  Users,
  Wind,
  X,
} from 'lucide-react';
import { FollowUpChat } from './components/FollowUpChat';
import { HourlySmogChart } from './components/HourlySmogChart';
import { RecommendationCard } from './components/RecommendationCard';
import {
  COMMUTE_MODE_OPTIONS,
  HOUSEHOLD_MEMBER_OPTIONS,
  INDOOR_SETUP_OPTIONS,
  SCENARIO_PRESETS,
} from './data/presets';
import type {
  AirQualitySnapshot,
  AssistantPlanResponse,
  ChatMessage,
  HouseholdProfile,
} from './types';

function getAqiColors(severity: AirQualitySnapshot['severityLevel']) {
  switch (severity) {
    case 'Good':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'Moderate':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'Sensitive':
      return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'Unhealthy':
      return 'bg-rose-100 text-rose-800 border-rose-200';
    case 'Very Unhealthy':
      return 'bg-purple-100 text-purple-900 border-purple-200';
    case 'Hazardous':
      return 'bg-red-900 text-white border-red-950';
  }
}

type PillarTab = 'all' | 'routines' | 'indoor' | 'sustainable';

export function App() {
  const [profile, setProfile] = useState<HouseholdProfile>(SCENARIO_PRESETS[0].profile);
  const [activePresetId, setActivePresetId] = useState<string>(SCENARIO_PRESETS[0].id);

  const [air, setAir] = useState<AirQualitySnapshot | null>(null);
  const [plan, setPlan] = useState<AssistantPlanResponse | null>(null);
  const [loadingPlan, setLoadingPlan] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<PillarTab>('all');
  const [copiedBrief, setCopiedBrief] = useState<boolean>(false);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [loadingChat, setLoadingChat] = useState<boolean>(false);

  const [userApiKey, setUserApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem('vayumitra_gemini_key') || '';
    } catch {
      return '';
    }
  });
  const [showKeyModal, setShowKeyModal] = useState<boolean>(false);
  const [draftApiKey, setDraftApiKey] = useState<string>(userApiKey);
  const [hasServerKey, setHasServerKey] = useState<boolean>(false);

  const fetchPlan = async (targetProfile: HouseholdProfile, keyOverride?: string) => {
    setLoadingPlan(true);
    setError(null);
    try {
      const res = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: targetProfile,
          userApiKey: keyOverride !== undefined ? keyOverride : userApiKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate action plan');
      }
      setAir(data.air);
      setPlan(data.plan);
      setChatMessages([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoadingPlan(false);
    }
  };

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setHasServerKey(Boolean(d.hasEnvGeminiKey)))
      .catch(() => {});

    fetchPlan(SCENARIO_PRESETS[0].profile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleArrayField = (
    field: 'householdMembers' | 'commuteModes' | 'indoorSetup',
    value: string
  ) => {
    setActivePresetId('custom');
    setProfile((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists
          ? prev[field].filter((item) => item !== value)
          : [...prev[field], value],
      };
    });
  };

  const applyPreset = (presetId: string) => {
    const found = SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePresetId(found.id);
    setProfile(found.profile);
    fetchPlan(found.profile);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPlan(profile);
  };

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftApiKey.trim();
    setUserApiKey(cleaned);
    try {
      if (cleaned) {
        localStorage.setItem('vayumitra_gemini_key', cleaned);
      } else {
        localStorage.removeItem('vayumitra_gemini_key');
      }
    } catch {
      // ignore storage errors
    }
    setShowKeyModal(false);
    fetchPlan(profile, cleaned);
  };

  const handleSendChat = async (question: string) => {
    if (!air || !plan) return;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: question,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...chatMessages, userMsg];
    setChatMessages(nextHistory);
    setLoadingChat(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          air,
          plan,
          history: nextHistory,
          question,
          userApiKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Chat failed');

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
        mode: data.mode,
      };
      setChatMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errMsg: ChatMessage = {
        id: `e-${Date.now()}`,
        role: 'assistant',
        content: `Could not fetch reply: ${err instanceof Error ? err.message : 'Unknown error'}`,
        timestamp: new Date().toISOString(),
      };
      setChatMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoadingChat(false);
    }
  };

  const handleCopyBrief = async () => {
    if (!plan) return;
    try {
      await navigator.clipboard.writeText(plan.communityShareBrief);
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 2200);
    } catch {
      // fallback ignored
    }
  };

  const isGeminiActive = plan?.mode === 'gemini-live' || Boolean(userApiKey) || hasServerKey;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-sky-700 text-white shadow-xs">
              <Wind className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
                  VayuMitra AI
                </h1>
                <span className="hidden rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700 sm:inline-block">
                  Urban Air Quality Assistant
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Context-aware winter smog survival, low-emission routines &amp; direct impact clarity
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                plan?.mode === 'gemini-live'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-slate-100 text-slate-700'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  plan?.mode === 'gemini-live' ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {plan?.mode === 'gemini-live'
                ? `Gemini Live (${plan.modelUsed})`
                : isGeminiActive
                  ? 'Gemini Ready'
                  : 'Smart Contextual Engine'}
            </span>

            <button
              type="button"
              onClick={() => {
                setDraftApiKey(userApiKey);
                setShowKeyModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <KeyRound className="h-3.5 w-3.5 text-teal-600" />
              {userApiKey ? 'Gemini Key Set' : 'Add Gemini Key'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* Left Sidebar: Context Intake */}
        <aside className="lg:col-span-4">
          <div className="sticky top-20 space-y-5">
            {/* Quick Scenario Switcher */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Instant Family &amp; City Scenarios
                </span>
                <span className="text-[11px] text-slate-400">1-Click Switch</span>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {SCENARIO_PRESETS.map((preset) => {
                  const active = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.id)}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        active
                          ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600'
                          : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900">{preset.label}</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">{preset.badge}</div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Context Form */}
            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Users className="h-4 w-4 text-teal-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  Your Location &amp; Household Context
                </h2>
              </div>

              {/* City & Neighborhood */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <MapPin className="h-3.5 w-3.5 text-teal-600" />
                    City / Metro Area
                  </label>
                  <input
                    type="text"
                    required
                    value={profile.city}
                    onChange={(e) => {
                      setActivePresetId('custom');
                      setProfile({ ...profile, city: e.target.value });
                    }}
                    placeholder="e.g., New Delhi, Lahore, Beijing, London"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Area / Locality
                    </label>
                    <input
                      type="text"
                      value={profile.neighborhood || ''}
                      onChange={(e) => {
                        setActivePresetId('custom');
                        setProfile({ ...profile, neighborhood: e.target.value });
                      }}
                      placeholder="e.g., Dwarka, Indiranagar"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      People
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={profile.householdSize}
                      onChange={(e) => {
                        setActivePresetId('custom');
                        setProfile({
                          ...profile,
                          householdSize: Math.max(1, Number(e.target.value) || 1),
                        });
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Household Makeup */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Household Makeup &amp; Sensitivities
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {HOUSEHOLD_MEMBER_OPTIONS.map((opt) => {
                    const selected = profile.householdMembers.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => toggleArrayField('householdMembers', opt)}
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                          selected
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Commute & Daily Routine */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Car className="h-3.5 w-3.5 text-sky-600" />
                  Daily Commute &amp; Travel Pattern
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {COMMUTE_MODE_OPTIONS.map((opt) => {
                    const selected = profile.commuteModes.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => toggleArrayField('commuteModes', opt)}
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                          selected
                            ? 'border-sky-600 bg-sky-600 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={profile.commuteHours}
                  onChange={(e) => {
                    setActivePresetId('custom');
                    setProfile({ ...profile, commuteHours: e.target.value });
                  }}
                  placeholder="Typical commute hours (e.g., 8–10 AM & 6–8 PM)"
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none"
                />
              </div>

              {/* Indoor Setup */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Home className="h-3.5 w-3.5 text-emerald-600" />
                  Indoor Home &amp; Cooking Setup
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {INDOOR_SETUP_OPTIONS.map((opt) => {
                    const selected = profile.indoorSetup.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => toggleArrayField('indoorSetup', opt)}
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                          selected
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Specific Question */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Specific Question or Priority (Optional)
                </label>
                <textarea
                  rows={2}
                  value={profile.customQuestion || ''}
                  onChange={(e) => {
                    setActivePresetId('custom');
                    setProfile({ ...profile, customQuestion: e.target.value });
                  }}
                  placeholder="e.g., Should my kids attend 7 AM school sports or stay indoors?"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loadingPlan}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loadingPlan ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating Tailored Plan...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 text-teal-400" />
                    Generate Tailored Air Plan
                  </>
                )}
              </button>
            </form>
          </div>
        </aside>

        {/* Right Main Content: Live AQI + Dynamic Recommendations */}
        <section className="space-y-6 lg:col-span-8">
          {error && (
            <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Live Air Quality Snapshot */}
          {air && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      {air.source === 'open-meteo-live'
                        ? 'Live Atmospheric Feed (Open-Meteo)'
                        : 'Seasonal Urban Smog Estimate'}
                    </span>
                    <button
                      type="button"
                      onClick={() => fetchPlan(profile)}
                      disabled={loadingPlan}
                      className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-200"
                    >
                      <RefreshCw className={`h-3 w-3 ${loadingPlan ? 'animate-spin' : ''}`} />
                      Refresh
                    </button>
                  </div>
                  <h2 className="mt-1 text-xl font-extrabold text-slate-900">
                    {air.locationName}
                    {air.country ? `, ${air.country}` : ''}
                  </h2>
                </div>

                <div className="flex items-center gap-3">
                  <div
                    className={`rounded-2xl border px-4 py-2 text-center ${getAqiColors(
                      air.severityLevel
                    )}`}
                  >
                    <div className="text-[11px] font-bold uppercase tracking-wide opacity-80">
                      US AQI
                    </div>
                    <div className="text-2xl font-extrabold leading-tight">
                      {air.currentUsAqi}
                    </div>
                    <div className="text-xs font-semibold">{air.severityLevel}</div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-slate-50 px-3 py-2">
                      <div className="text-[10px] font-semibold text-slate-400">PM2.5</div>
                      <div className="text-sm font-bold text-slate-800">{air.currentPm25}</div>
                      <div className="text-[10px] text-slate-400">µg/m³</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-3 py-2">
                      <div className="text-[10px] font-semibold text-slate-400">PM10</div>
                      <div className="text-sm font-bold text-slate-800">{air.currentPm10}</div>
                      <div className="text-[10px] text-slate-400">µg/m³</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-3 py-2">
                      <div className="text-[10px] font-semibold text-slate-400">NO₂</div>
                      <div className="text-sm font-bold text-slate-800">{air.currentNo2}</div>
                      <div className="text-[10px] text-slate-400">µg/m³</div>
                    </div>
                  </div>
                </div>
              </div>

              <HourlySmogChart
                hourly={air.hourlyForecast}
                peakWindow={air.peakSmogWindow}
                safeWindow={air.bestVentilationWindow}
              />
            </div>
          )}

          {/* Loading Skeleton */}
          {loadingPlan && !plan && (
            <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
              <p className="mt-3 text-sm font-semibold text-slate-700">
                Tailoring winter smog routines, indoor air hacks &amp; impact metrics...
              </p>
            </div>
          )}

          {/* Plan Output */}
          {plan && (
            <>
              {/* Summary + Schedule Advisory */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700">
                      <Sparkles className="h-3.5 w-3.5" />
                      {plan.headline}
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
                      {plan.riskSummary}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div className="rounded-xl border border-rose-200/80 bg-rose-50/70 p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
                      <ShieldAlert className="h-4 w-4" />
                      Avoid Peak Smog
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-rose-900/90">
                      {plan.dailyScheduleBanner.avoidOutdoors}
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                      <Wind className="h-4 w-4" />
                      Best Ventilation Window
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-emerald-900/90">
                      {plan.dailyScheduleBanner.safeWindow}
                    </p>
                  </div>
                  <div className="rounded-xl border border-sky-200/80 bg-sky-50/70 p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-sky-800">
                      <Activity className="h-4 w-4" />
                      Mask &amp; Protection Fit
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-sky-900/90">
                      {plan.dailyScheduleBanner.maskAdvisory}
                    </p>
                  </div>
                </div>
              </section>

              {/* Direct Impact Breakdown */}
              <section className="rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-900 to-slate-900 p-5 text-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-teal-300">
                      Direct Impact Breakdown
                    </span>
                    <h3 className="mt-0.5 text-lg font-extrabold">
                      {plan.directImpactBreakdown.overallExposureDrop}
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-teal-100">
                    <Leaf className="h-3.5 w-3.5 text-emerald-400" />
                    Personal Health + Community Emissions
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {plan.directImpactBreakdown.metrics.map((m, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-white/10 bg-white/5 p-3.5"
                    >
                      <div className="text-xs font-medium text-teal-200">{m.label}</div>
                      <div className="mt-1 text-2xl font-extrabold text-white">{m.value}</div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {m.explanation}
                      </p>
                    </div>
                  ))}
                </div>

                <p className="mt-4 rounded-xl bg-white/10 px-3.5 py-2.5 text-xs leading-relaxed text-teal-50">
                  <strong>Community Ripple Effect:</strong>{' '}
                  {plan.directImpactBreakdown.communityEmissionNote}
                </p>
              </section>

              {/* Category Filter Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
                  {(
                    [
                      ['all', 'All Tailored Pillars (9)'],
                      ['routines', 'Low-Emission Routines'],
                      ['indoor', 'Indoor Air Hacks'],
                      ['sustainable', 'Sustainable Alternatives'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveTab(id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        activeTab === id
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pillar 1: Low-Emission Daily Routines */}
              {(activeTab === 'all' || activeTab === 'routines') && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
                      <Car className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        Low-Emission Daily Routines
                      </h3>
                      <p className="text-xs text-slate-500">
                        Timing shifts &amp; commute adjustments synced to today&apos;s inversion curve
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {plan.lowEmissionRoutines.map((item) => (
                      <RecommendationCard key={item.id} item={item} accent="sky" />
                    ))}
                  </div>
                </div>
              )}

              {/* Pillar 2: Indoor Air Quality Hacks */}
              {(activeTab === 'all' || activeTab === 'indoor') && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                      <Home className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        Indoor Air Quality Hacks
                      </h3>
                      <p className="text-xs text-slate-500">
                        Room-level steps, filtration, and timed cross-ventilation for your home setup
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {plan.indoorAirHacks.map((item) => (
                      <RecommendationCard key={item.id} item={item} accent="emerald" />
                    ))}
                  </div>
                </div>
              )}

              {/* Pillar 3: Sustainable Alternatives */}
              {(activeTab === 'all' || activeTab === 'sustainable') && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                      <Leaf className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        Sustainable Lifestyle &amp; Community Alternatives
                      </h3>
                      <p className="text-xs text-slate-500">
                        Realistic swaps that cut neighborhood smog at its source
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {plan.sustainableAlternatives.map((item) => (
                      <RecommendationCard key={item.id} item={item} accent="amber" />
                    ))}
                  </div>
                </div>
              )}

              {/* Community WhatsApp / RWA Share Card */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Share2 className="h-4 w-4 text-teal-600" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Shareable Family &amp; Neighborhood Daily Brief
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyBrief}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                  >
                    {copiedBrief ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy for WhatsApp / RWA
                      </>
                    )}
                  </button>
                </div>
                <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-3.5 font-sans text-xs leading-relaxed text-slate-700">
                  {plan.communityShareBrief}
                </pre>
              </section>

              {/* Follow-up GenAI Chat */}
              <FollowUpChat
                messages={chatMessages}
                loading={loadingChat}
                onSend={handleSendChat}
              />
            </>
          )}
        </section>
      </main>

      {/* Gemini API Key Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-teal-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Connect Live Gemini GenAI
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Paste a Google Gemini API key to generate live dynamic plans and follow-up chat
              using Gemini Flash models. Leave blank to use the built-in Smart
              Contextual Engine. Your key is stored only in your browser&apos;s local storage.
            </p>
            <form onSubmit={handleSaveApiKey} className="mt-4 space-y-3">
              <input
                type="password"
                value={draftApiKey}
                onChange={(e) => setDraftApiKey(e.target.value)}
                placeholder="AIza..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowKeyModal(false)}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  Save &amp; Regenerate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
