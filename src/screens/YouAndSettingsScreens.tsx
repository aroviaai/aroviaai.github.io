import React, { useState } from 'react';
import {
  Bell,
  BookOpenCheck,
  Box,
  Check,
  ChevronRight,
  Cloud,
  CloudOff,
  Download,
  Edit3,
  FileBarChart2,
  FlaskConical,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Utensils,
  Vibrate,
  X,
} from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { SCENARIO_CATALOG } from '../data/scenarios';
import { downloadStateJson } from '../lib/storage';
import { DEV_MODE } from '../lib/devMode';
import { PrakritiBar, ScreenHeader, ToggleSwitch } from '../components/ui/Primitives';

export const YouScreen: React.FC = () => {
  const {
    state,
    setTheme,
    navigate,
    replayOnboarding,
    unreadCount,
    toggleUnitSystem,
    setSleepTargetTime,
    updateUserProfile,
    backendHealth,
  } = useArovia();
  const [editOpen, setEditOpen] = useState(false);
  const [draftName, setDraftName] = useState(state.user.name);
  const [draftCity, setDraftCity] = useState(state.user.city);
  const [draftAge, setDraftAge] = useState(state.user.ageRange);
  const [draftLang, setDraftLang] = useState<'en' | 'en-hi'>(state.user.language);

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-28 animate-fade-in">
      <ScreenHeader title="You" />

      {/* Profile Header */}
      <div className="card-surface p-4 flex items-center gap-3.5">
        <div
          className="w-14 h-14 rounded-full flex items-center justify-center text-[22px] font-bold shrink-0"
          style={{ background: 'var(--brand-deep)', color: '#F3EDE3' }}
        >
          {state.user.initials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[19px] font-bold truncate">{state.user.name}</div>
          <div className="text-muted-arovia">
            {state.user.city} · Routine consistency: {state.user.routineStreakDays} days
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setDraftName(state.user.name);
            setDraftCity(state.user.city);
            setDraftAge(state.user.ageRange);
            setDraftLang(state.user.language);
            setEditOpen(true);
          }}
          aria-label="Edit profile"
          className="w-10 h-10 rounded-full flex items-center justify-center border-0 cursor-pointer shrink-0"
          style={{ background: 'var(--surface-inset)', color: 'var(--text-primary)' }}
        >
          <Edit3 size={16} />
        </button>
        <button
          type="button"
          onClick={() => setTheme(state.theme === 'dark' ? 'light' : 'dark')}
          aria-label="Toggle light or dark theme"
          className="w-10 h-10 rounded-full flex items-center justify-center border-0 cursor-pointer shrink-0"
          style={{ background: 'var(--surface-inset)', color: 'var(--text-primary)' }}
        >
          {state.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      {/* Edit Profile Sheet */}
      {editOpen && (
        <div
          className="absolute inset-0 z-50 flex items-end justify-center"
          style={{ background: 'rgba(0,0,0,0.6)' }}
          onClick={() => setEditOpen(false)}
        >
          <div
            className="w-full rounded-t-[26px] p-5 pb-8 flex flex-col gap-3 animate-sheet-up"
            style={{ background: 'var(--surface-sheet)', borderTop: '1px solid var(--border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>Edit Profile</span>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEditOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center border-0 cursor-pointer"
                style={{ background: 'var(--surface-inset)', color: 'var(--text-primary)' }}
              >
                <X size={16} />
              </button>
            </div>
            <input
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="Name"
              className="card-inset p-3 text-[14px] border outline-none"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
            <input
              value={draftCity}
              onChange={(e) => setDraftCity(e.target.value)}
              placeholder="City (seasonal context)"
              className="card-inset p-3 text-[14px] border outline-none"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={draftAge}
                onChange={(e) => setDraftAge(e.target.value)}
                aria-label="Age range"
                className="card-inset p-3 text-[13px] border outline-none"
                style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              >
                {['18–24', '25–34', '35–44', '45–54', '55+'].map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              <select
                value={draftLang}
                onChange={(e) => setDraftLang(e.target.value as 'en' | 'en-hi')}
                aria-label="Language"
                className="card-inset p-3 text-[13px] border outline-none"
                style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              >
                <option value="en">English</option>
                <option value="en-hi">English + Hindi</option>
              </select>
            </div>
            <button
              type="button"
              className="btn-primary-sage w-full"
              onClick={() => {
                updateUserProfile({ name: draftName, city: draftCity, ageRange: draftAge, language: draftLang });
                setEditOpen(false);
              }}
            >
              Save profile
            </button>
          </div>
        </div>
      )}

      {/* Separate Prakriti Card */}
      <button
        type="button"
        onClick={() => navigate({ name: 'prakriti_result' })}
        className="card-surface p-4 flex flex-col gap-2.5 text-left border-0 cursor-pointer w-full"
      >
        <div className="flex items-center justify-between w-full">
          <span className="label-caps" style={{ color: 'var(--brand-sand)' }}>
            Your Constitution (Prakriti)
          </span>
          <span className="text-muted-arovia">{state.prakriti.takenLabel} · {state.prakriti.questionnaireVersion}</span>
        </div>
        <div className="text-[20px] font-bold">{state.prakriti.typeLabel}</div>
        <PrakritiBar vata={state.prakriti.vata} pitta={state.prakriti.pitta} kapha={state.prakriti.kapha} />
      </button>

      {/* Menu Group */}
      <div className="card-surface px-4 py-1">
        {[
          { Icon: Smartphone, label: 'Band & Signal', sub: `${state.device.connectionState} · ${state.device.batteryLevel}% battery`, action: () => navigate({ name: 'device' }) },
          ...(DEV_MODE
            ? [
                { Icon: Box, label: '3D CAD Hardware Twin', sub: 'aroviaandfinalll.f3d · 10 parts & PCB fit audit', action: () => navigate({ name: 'hardware_cad' as const }) },
                { Icon: FlaskConical, label: 'Simulation & Engineering Lab', sub: 'Phase 2 replay · LTspice · KiCad · Zephyr 4.5', action: () => navigate({ name: 'engineering_lab' as const, tab: 'replay' as const }) },
              ]
            : []),
          { Icon: FileBarChart2, label: 'Weekly & Monthly Reports', sub: '8 wellness domains & factor frequency', action: () => navigate({ name: 'reports', period: 'weekly' }) },
          { Icon: Utensils, label: 'Food Diary & 6 Tastes', sub: `${state.foodLogs.length} meals logged today`, action: () => navigate({ name: 'food_diary' }) },
          { Icon: Sparkles, label: 'Ayurveda Hub', sub: 'Dosha Clock · Agni · 6 Seasons · Kitchen · Breath', action: () => navigate({ name: 'ayurveda_hub', tab: 'clock' }) },
          ...(DEV_MODE
            ? [
                { Icon: BookOpenCheck, label: 'Product Blueprint (57 items)', sub: `${Object.values(state.blueprintChecked).filter(Boolean).length}/57 reviewed · V1 / V1.5 / V2`, action: () => navigate({ name: 'blueprint' as const }) },
              ]
            : []),
          { Icon: RotateCcw, label: 'Prakriti & Vikriti history', sub: `${state.prakritiHistory.length} constitution · ${state.checkIns.length} check-ins`, action: () => navigate({ name: 'balance_history' }) },
          { Icon: Vibrate, label: 'Haptics & reminders', sub: `${state.haptics.filter((h) => h.enabled).length} scheduled`, action: () => navigate({ name: 'haptics' }) },
          { Icon: Bell, label: 'Notifications', sub: unreadCount > 0 ? `${unreadCount} unread` : 'All caught up', action: () => navigate({ name: 'notifications' }) },
          { Icon: Sliders, label: 'Customize Today', sub: 'Hero: Vata · Pitta · Kapha imbalance', action: () => navigate({ name: 'customize_today' }) },
          { Icon: Check, label: 'Weekly Routine Plan', sub: `${state.weeklyPlan.filter((p) => p.doneToday).length}/${state.weeklyPlan.length} done today`, action: () => navigate({ name: 'weekly_plan' }) },
          { Icon: Shield, label: 'Privacy & Data', sub: DEV_MODE ? `${backendHealth.online ? 'Server online' : 'Local-only mode'} · DPDP consents & export` : 'DPDP consents, export & data controls', action: () => navigate({ name: 'privacy' }) },
        ].map(({ Icon, label, sub, action }, idx) => (
          <button
            key={label}
            type="button"
            onClick={action}
            className="w-full py-3.5 flex items-center gap-3 bg-transparent border-0 cursor-pointer text-left"
            style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--border)' }}
          >
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'var(--surface-inset)', color: 'var(--brand-sage)' }}
            >
              <Icon size={17} />
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-[14.5px] font-semibold truncate">{label}</div>
              <div className="text-muted-arovia truncate">{sub}</div>
            </div>
            <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
          </button>
        ))}
      </div>

      {/* Preferences Quick Summary (Units & Wind-down Schedule from intern UX) */}
      <div className="card-surface px-4 py-1">
        <div className="py-3 flex items-center justify-between gap-3">
          <div>
            <div className="text-[14px] font-semibold">Wind-down target</div>
            <div className="text-muted-arovia">Gentle nightly cue (non-diagnostic)</div>
          </div>
          <input
            type="time"
            value={state.sleepTargetTime}
            onChange={(e) => setSleepTargetTime(e.target.value)}
            aria-label="Wind-down target time"
            className="card-inset px-2.5 h-9 text-[13px] font-semibold tabular-nums border outline-none"
            style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          />
        </div>
        <button
          type="button"
          onClick={toggleUnitSystem}
          className="w-full py-3 flex items-center justify-between bg-transparent border-0 cursor-pointer text-left"
          style={{ borderTop: '1px solid var(--border)' }}
        >
          <div>
            <div className="text-[14px] font-semibold">Units</div>
            <div className="text-muted-arovia">Temperature &amp; distance display</div>
          </div>
          <span className="text-[13px] font-semibold" style={{ color: 'var(--brand-sage)' }}>
            {state.unitSystem === 'metric' ? 'Metric (°C)' : 'Imperial (°F)'}
          </span>
        </button>
      </div>

      {/* Replay Onboarding (dev/testing mode only) */}
      {DEV_MODE && (
        <button
          type="button"
          onClick={replayOnboarding}
          className="btn-outline-sage w-full"
          style={{ borderColor: 'var(--border)' }}
        >
          Replay Onboarding Flow (S01–S09)
        </button>
      )}

      <div className="text-muted-arovia text-center pb-2">
        AROVIA.AI Companion App v1.0 · Wellness guidance, not a medical device.
      </div>
    </div>
  );
};

export const BalanceHistoryScreen: React.FC = () => {
  const { state, goBack, navigate } = useArovia();
  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="Balance History" onBack={goBack} />

      <div className="label-caps px-1" style={{ color: 'var(--brand-sand)' }}>
        Prakriti records (Questionnaire)
      </div>
      {state.prakritiHistory.map((p) => (
        <div key={p.id} className="card-surface p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[16px] font-bold">{p.typeLabel}</span>
            <span className="text-muted-arovia">{p.takenLabel} · {p.questionnaireVersion}</span>
          </div>
          <PrakritiBar vata={p.vata} pitta={p.pitta} kapha={p.kapha} height={12} />
          {p.conflictNote && <div className="text-[12px]" style={{ color: 'var(--brand-sand)' }}>{p.conflictNote}</div>}
        </div>
      ))}

      <div className="label-caps px-1 pt-2" style={{ color: 'var(--brand-sage)' }}>
        Weekly Vikriti check-ins
      </div>
      {state.checkIns.map((ci) => (
        <button
          key={ci.id}
          type="button"
          onClick={() => navigate({ name: 'vikriti_result' })}
          className="card-surface p-4 text-left border-0 cursor-pointer flex items-center justify-between"
        >
          <div>
            <div className="text-[14.5px] font-semibold">Week ending {ci.displayDate}</div>
            <div className="text-muted-arovia">{Object.keys(ci.answers).length} traits answered · {ci.windowDays}-day recall</div>
          </div>
          <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
        </button>
      ))}
    </div>
  );
};

export const HapticsScreen: React.FC = () => {
  const { state, toggleHaptic, addHaptic, goBack, showToast } = useArovia();
  const [label, setLabel] = useState('');
  const [time, setTime] = useState('18:00');

  const testBuzz = (pattern: 'gentle_pulse' | 'double_tap' | 'long_wave') => {
    const ms = pattern === 'double_tap' ? [80, 90, 80] : pattern === 'long_wave' ? [260] : [110];
    if (navigator.vibrate) {
      navigator.vibrate(ms);
    }
    showToast(`Previewed ${pattern.replace('_', ' ')} (PPG pauses during buzz)`);
  };

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="Haptics & Reminders" onBack={goBack} />

      <div className="card-accent p-3.5 text-muted-arovia">
        Discreet wrist buzzes work silently on the screenless band. Optical pulse sampling pauses briefly while the motor runs.
      </div>

      <div className="card-surface px-4 py-1">
        {state.haptics.map((h, idx) => (
          <div
            key={h.id}
            className="py-3.5 flex items-center gap-3"
            style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--border)' }}
          >
            <div className="flex-1 min-w-0">
              <div className="text-[14.5px] font-semibold">{h.label}</div>
              <div className="text-muted-arovia tabular-nums">
                {h.time} · {h.days} · {h.description}
              </div>
              <button
                type="button"
                onClick={() => testBuzz(h.pattern)}
                className="text-[12px] font-semibold bg-transparent border-0 p-0 pt-1 cursor-pointer underline underline-offset-4"
                style={{ color: 'var(--brand-sage)' }}
              >
                Preview pulse
              </button>
            </div>
            <ToggleSwitch
              checked={h.enabled}
              onChange={() => toggleHaptic(h.id)}
              ariaLabel={`${h.label}, ${h.enabled ? 'on' : 'off'}`}
            />
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!label.trim()) return;
          addHaptic({
            label: label.trim(),
            time,
            pattern: 'gentle_pulse',
            enabled: true,
            days: 'Mon–Sun',
            description: 'Custom gentle pulse reminder.',
          });
          setLabel('');
        }}
        className="card-surface p-4 flex flex-col gap-2.5"
      >
        <span className="label-caps">Add custom cue</span>
        <div className="flex gap-2">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Evening tea pause"
            className="card-inset px-3 h-11 flex-1 text-[14px] border outline-none"
            style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          />
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="card-inset px-2 h-11 text-[13px] border outline-none tabular-nums"
            style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          />
        </div>
        <button type="submit" className="btn-outline-sage w-full">
          <Plus size={15} /> Add reminder
        </button>
      </form>
    </div>
  );
};

export const NotificationsScreen: React.FC = () => {
  const { state, markNotificationRead, markAllNotificationsRead, navigate, goBack } = useArovia();
  return (
    <div className="flex flex-col gap-3 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader
        title="Notifications"
        onBack={goBack}
        rightAction={
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="text-[12px] font-semibold bg-transparent border-0 cursor-pointer px-2 whitespace-nowrap"
            style={{ color: 'var(--brand-sage)' }}
          >
            Mark all
          </button>
        }
      />

      {state.notifications.map((n) => (
        <button
          key={n.id}
          type="button"
          onClick={() => {
            markNotificationRead(n.id);
            if (n.actionRoute) navigate(n.actionRoute);
          }}
          className="card-surface p-4 text-left border cursor-pointer flex flex-col gap-1"
          style={{ borderColor: n.read ? 'transparent' : 'var(--brand-sage)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[14.5px] font-semibold">{n.title}</span>
            <span className="text-muted-arovia shrink-0">{n.timeLabel}</span>
          </div>
          <p className="text-muted-arovia m-0">{n.body}</p>
          {n.actionLabel && (
            <span className="text-[12px] font-semibold pt-1" style={{ color: 'var(--brand-sage)' }}>
              {n.actionLabel} →
            </span>
          )}
        </button>
      ))}
    </div>
  );
};

export const PrivacyScreen: React.FC = () => {
  const {
    state,
    setTheme,
    setScenario,
    toggleConsent,
    toggleDevanagari,
    resetAllData,
    goBack,
    showToast,
    backendHealth,
    lastServerEval,
    syncBackendNow,
    pullBackendState,
    evaluateDoshaOnServer,
    uploadSampleTelemetryToServer,
  } = useArovia();
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="Privacy & Data" onBack={goBack} />

      {/* Appearance & Language */}
      <div className="label-caps px-1">Appearance &amp; Language</div>
      <div className="card-surface px-4 py-1">
        <div className="py-3.5 flex items-center justify-between gap-3">
          <div>
            <div className="text-[14px] font-semibold">Warm Ivory light mode</div>
            <div className="text-muted-arovia">Hybrid direction: Dark Graphite default or Warm Ivory</div>
          </div>
          <ToggleSwitch
            checked={state.theme === 'light'}
            onChange={() => setTheme(state.theme === 'dark' ? 'light' : 'dark')}
            ariaLabel="Toggle Warm Ivory light mode"
          />
        </div>
        <div className="py-3.5 flex items-center justify-between gap-3" style={{ borderTop: '1px solid var(--border)' }}>
          <div>
            <div className="text-[14px] font-semibold">Sanskrit Devanagari hints</div>
            <div className="text-muted-arovia">Prepares typography for Hindi support</div>
          </div>
          <ToggleSwitch
            checked={state.hintDevanagari}
            onChange={toggleDevanagari}
            ariaLabel="Toggle Devanagari script hints"
          />
        </div>
      </div>

      {/* Local Backend API Status & Controls (dev/testing mode only) */}
      {DEV_MODE && (
        <>
          <div className="label-caps px-1 pt-1 flex items-center gap-1.5" style={{ color: backendHealth.online ? 'var(--brand-sage)' : 'var(--text-muted)' }}>
            {backendHealth.online ? <Cloud size={13} /> : <CloudOff size={13} />}
            Local Backend Server (127.0.0.1:4174)
          </div>
          <div className="card-surface p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[13.5px] font-bold">
              {backendHealth.online ? 'Online · Sync Ready' : 'Offline · Local-Only Mode'}
            </div>
            <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
              {backendHealth.online
                ? `v${backendHealth.version ?? '1.0'} · ${backendHealth.telemetryBatches ?? 0} telemetry batches · LLM: ${backendHealth.llmProxyEnabled ? 'Gemini active' : 'Deterministic rules'}`
                : 'Start with `npm run server` in arovia-app/ for persistence & server scoring.'}
            </div>
          </div>
          <span
            className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full shrink-0"
            style={{
              background: backendHealth.online ? 'var(--brand-green-bg)' : 'var(--surface-inset)',
              color: backendHealth.online ? 'var(--brand-sage)' : 'var(--text-muted)',
            }}
          >
            {backendHealth.online ? 'Live' : 'Offline'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => syncBackendNow()} className="btn-outline-sage min-h-[38px] text-[12px]">
            <RefreshCw size={13} />
            Sync → Server
          </button>
          <button type="button" onClick={() => pullBackendState()} className="btn-outline-sage min-h-[38px] text-[12px]">
            <Download size={13} />
            Restore State
          </button>
          <button type="button" onClick={() => evaluateDoshaOnServer()} className="btn-outline-sage min-h-[38px] text-[12px]">
            <Sparkles size={13} />
            Score V/P/K
          </button>
          <button type="button" onClick={() => uploadSampleTelemetryToServer()} className="btn-outline-sage min-h-[38px] text-[12px]">
            <Upload size={13} />
            Send Batch
          </button>
        </div>

        {lastServerEval && (
          <div className="card-inset p-3 text-[12px] flex flex-col gap-1">
            <div className="font-bold flex items-center justify-between gap-2">
              <span className="whitespace-nowrap shrink-0" style={{ color: 'var(--brand-sage)' }}>Server Eval v1.0</span>
              <span className="tabular-nums whitespace-nowrap text-right">
                {lastServerEval.status === 'ok'
                  ? `V ${lastServerEval.vata}% · P ${lastServerEval.pitta}% · K ${lastServerEval.kapha}%`
                  : 'Withheld'}
              </span>
            </div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {lastServerEval.factors.slice(0, 3).join(' · ')}
            </div>
          </div>
        )}
        <div className="text-[11px]" style={{ color: 'var(--text-disabled)' }}>
          Optional LLM proxy uses <code>GEMINI_API_KEY</code> env var only (never stored in app code).
        </div>
      </div>
        </>
      )}

      {/* DPDP Act Versioned Consents */}
      <div className="label-caps px-1 pt-1">Consents (India DPDP Act)</div>
      <div className="card-surface px-4 py-1">
        {state.consents.map((c, idx) => (
          <div
            key={c.type}
            className="py-3.5 flex items-center gap-3"
            style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--border)' }}
          >
            <div className="flex-1 min-w-0">
              <div className="text-[14px] font-semibold">
                {c.label} <span className="text-muted-arovia">({c.version})</span>
              </div>
              <div className="text-muted-arovia">{c.description}</div>
              <div className="text-[12px] pt-0.5 tabular-nums" style={{ color: 'var(--text-disabled)' }}>
                Updated {new Date(c.timestamp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                {c.required ? ' · Required' : ''}
              </div>
            </div>
            <ToggleSwitch
              checked={c.granted}
              disabled={c.required}
              onChange={() => toggleConsent(c.type)}
              ariaLabel={`${c.label}, ${c.granted ? 'granted' : 'off'}`}
            />
          </div>
        ))}
      </div>

      {/* Mock Scenario Switcher (Spec §17.4, dev/testing mode only) */}
      {DEV_MODE && (
        <>
          <div className="label-caps px-1 pt-1 flex items-center gap-1.5" style={{ color: 'var(--brand-sage)' }}>
            <FlaskConical size={13} />
            Demo Data Scenarios (§17.4)
          </div>
          <div className="card-surface p-2 flex flex-col gap-1">
            {SCENARIO_CATALOG.map((sc) => {
              const active = state.scenario === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setScenario(sc.id)}
                  className="p-3 rounded-xl text-left border cursor-pointer flex items-center justify-between gap-2"
                  style={{
                    background: active ? 'var(--brand-green-bg)' : 'transparent',
                    borderColor: active ? 'var(--brand-sage)' : 'transparent',
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold truncate">{sc.label}</div>
                    <div className="text-muted-arovia">{sc.description}</div>
                  </div>
                  <span
                    className="text-[12px] font-semibold shrink-0 px-2 py-0.5 rounded-full"
                    style={{ background: 'var(--surface-inset)', color: active ? 'var(--brand-sage)' : 'var(--text-muted)' }}
                  >
                    {active ? 'Active' : sc.tag}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Export & Two-Step Deletion */}
      <div className="card-surface p-4 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={() => {
            downloadStateJson(state);
            showToast('Exported JSON archive');
          }}
          className="btn-outline-sage w-full"
        >
          <Download size={16} />
          Export my data (JSON)
        </button>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="w-full min-h-[44px] rounded-full border cursor-pointer text-[13px] font-semibold flex items-center justify-center gap-2 bg-transparent"
            style={{ borderColor: 'var(--brand-terracotta)', color: 'var(--brand-terracotta)' }}
          >
            <Trash2 size={15} />
            Delete account &amp; local data
          </button>
        ) : (
          <div className="card-inset p-3.5 flex flex-col gap-2.5 border" style={{ borderColor: 'var(--brand-terracotta)' }}>
            <div className="text-[13px] font-semibold">
              Erase all saved check-ins, logs, chats, and preferences from this device?
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={resetAllData}
                className="flex-1 min-h-[40px] rounded-full border-0 cursor-pointer text-[13px] font-semibold text-white"
                style={{ background: 'var(--brand-terracotta)' }}
              >
                Confirm delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="flex-1 min-h-[40px] rounded-full border cursor-pointer text-[13px] font-semibold bg-transparent"
                style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const CustomizeTodayScreen: React.FC = () => {
  const { state, updateTodayConfig, goBack } = useArovia();
  const c = state.todayConfig;

  const toggles: { key: keyof typeof c; label: string; sub: string }[] = [
    { key: 'showSignalAndPrakriti', label: 'Signal & Fit + Prakriti tiles', sub: 'Status and constitution cards' },
    { key: 'showCoachNote', label: 'Coach note', sub: 'Proactive Ask card on Today' },
    { key: 'showDailyOutlook', label: 'Daily Outlook banner', sub: 'Morning briefing entry' },
    { key: 'showActivities', label: 'Today’s activities', sub: 'Skin vs air and logged movement' },
    { key: 'showCoreVitals', label: 'Dosha Balance strip', sub: 'Vata, Pitta & Kapha imbalance snapshot cards' },
    { key: 'showSeasonalNote', label: 'Seasonal note', sub: 'Ambient climate context card' },
    { key: 'showWeeklyCheckInCard', label: 'Weekly check-in prompt', sub: 'Reminder when overdue' },
  ];

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="Customize Today" onBack={goBack} />

      <div className="label-caps px-1">Top Hero Rings</div>
      <div className="card-surface p-2 flex flex-col gap-1.5">
        {[
          {
            id: 'dosha_estimates' as const,
            title: 'Vata · Pitta · Kapha (Standard)',
            sub: 'Live dosha imbalance estimates from band & check-ins',
          },
          {
            id: 'core_signals' as const,
            title: 'Vata · Pitta · Kapha (Product Focus)',
            sub: 'Shows elevated Vata 70% view with wellness suggestions',
          },
        ].map((opt) => {
          const active = c.heroMode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => updateTodayConfig({ heroMode: opt.id })}
              className="p-3.5 rounded-xl text-left border cursor-pointer"
              style={{
                background: active ? 'var(--brand-green-bg)' : 'transparent',
                borderColor: active ? 'var(--brand-sage)' : 'transparent',
              }}
            >
              <div className="text-[14px] font-semibold">{opt.title}</div>
              <div className="text-muted-arovia">{opt.sub}</div>
            </button>
          );
        })}
      </div>

      <div className="label-caps px-1 pt-1">Home sections</div>
      <div className="card-surface px-4 py-1">
        {toggles.map((t, idx) => (
          <div
            key={t.key}
            className="py-3.5 flex items-center gap-3"
            style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--border)' }}
          >
            <div className="flex-1 min-w-0">
              <div className="text-[14px] font-semibold">{t.label}</div>
              <div className="text-muted-arovia">{t.sub}</div>
            </div>
            <ToggleSwitch
              checked={Boolean(c[t.key])}
              onChange={() => updateTodayConfig({ [t.key]: !c[t.key] })}
              ariaLabel={`Toggle ${t.label}`}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export const WeeklyPlanScreen: React.FC = () => {
  const { state, togglePlanItemToday, addPlanItem, goBack } = useArovia();
  const [title, setTitle] = useState('');

  const pct = Math.round(
    (state.weeklyPlan.reduce((sum, i) => sum + i.daysDone, 0) /
      Math.max(1, state.weeklyPlan.reduce((sum, i) => sum + i.targetDays, 0))) *
      100
  );

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader title="Weekly Plan" onBack={goBack} />

      <div className="card-accent p-4 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
            Routine consistency
          </span>
          <span className="text-[18px] font-bold tabular-nums">{pct}%</span>
        </div>
        <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--track)' }}>
          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'var(--brand-sage)' }} />
        </div>
        <div className="text-muted-arovia">Gentle anchors — no penalties for missed days.</div>
      </div>

      <div className="flex flex-col gap-2.5">
        {state.weeklyPlan.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => togglePlanItemToday(item.id)}
            className="card-surface p-4 flex items-center gap-3 text-left border-0 cursor-pointer w-full"
          >
            <span
              className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
              style={{
                background: item.doneToday ? 'var(--brand-deep)' : 'transparent',
                border: item.doneToday ? 'none' : '1.5px solid var(--border)',
                color: '#F3EDE3',
              }}
            >
              {item.doneToday && <Check size={15} strokeWidth={3} />}
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-[14.5px] font-semibold">{item.title}</div>
              <div className="text-muted-arovia">{item.cadence} · {item.description}</div>
            </div>
            <span className="text-[13px] font-bold tabular-nums" style={{ color: 'var(--brand-sage)' }}>
              {item.daysDone}/{item.targetDays}
            </span>
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          addPlanItem(title.trim(), 'Daily anchor', 'Custom routine habit');
          setTitle('');
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a calm habit..."
          className="card-inset px-3.5 h-12 flex-1 text-[14px] border outline-none rounded-full"
          style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
        />
        <button type="submit" className="btn-primary-sage px-5">
          Add
        </button>
      </form>
    </div>
  );
};
