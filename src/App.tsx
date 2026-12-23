import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Box, FlaskConical, Moon, Sun, Wifi, X } from 'lucide-react';
import { AroviaProvider, useArovia } from './context/AroviaContext';
import { SCENARIO_CATALOG } from './data/scenarios';
import { DEV_MODE } from './lib/devMode';
import { BottomNav, FloatingAskButton } from './components/nav/BottomNav';
import { AroviaMark, AroviaWordmark, GlossaryTooltipSheet } from './components/ui/Primitives';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { BreathingModal } from './components/modals/BreathingModal';
import { TodayScreen } from './screens/TodayScreen';
import { DoshaDetailScreen } from './screens/DoshaDetailScreen';
import { RingDetailScreen } from './screens/RingDetailScreen';
import { TrendsScreen } from './screens/TrendsScreen';
import { MetricDetailScreen } from './screens/MetricDetailScreen';
import { InsightDetailScreen } from './screens/InsightDetailScreen';
import { DailyOutlookScreen } from './screens/DailyOutlookScreen';
import { SeasonalNoteScreen } from './screens/SeasonalNoteScreen';
import { AskSheet } from './screens/AskSheet';
import { AskFullScreen } from './screens/AskFullScreen';
import { LearnScreen } from './screens/LearnScreen';
import { LessonScreen } from './screens/LessonScreen';
import { GlossaryScreen } from './screens/GlossaryScreen';
const FlashcardsScreen = lazy(() =>
  import('./screens/FlashcardsScreen').then((m) => ({ default: m.FlashcardsScreen }))
);
import { WeeklyCheckInScreen } from './screens/WeeklyCheckInScreen';
import { ActivitiesScreen } from './screens/ActivitiesScreen';
import { VikritiResultScreen } from './screens/VikritiResultScreen';
import { PrakritiQuizScreen, PrakritiResultScreen } from './screens/PrakritiScreens';
import { AddActivityScreen, LiveActivityScreen, RhythmLogScreen } from './screens/RhythmAndActivityScreens';
const ActivityDetailScreen = lazy(() =>
  import('./screens/ActivityDetailScreen').then((m) => ({ default: m.ActivityDetailScreen }))
);
import { BleContractScreen, DeviceScreen, FitCalibrationScreen } from './screens/DeviceScreens';
const HardwareCadScreen = lazy(() =>
  import('./screens/HardwareCadScreen').then((m) => ({ default: m.HardwareCadScreen }))
);
const EngineeringLabScreen = lazy(() =>
  import('./screens/EngineeringLabScreen').then((m) => ({ default: m.EngineeringLabScreen }))
);
const ReportsScreen = lazy(() =>
  import('./screens/ReportsAndBlueprintScreens').then((m) => ({ default: m.ReportsScreen }))
);
const BlueprintScreen = lazy(() =>
  import('./screens/ReportsAndBlueprintScreens').then((m) => ({ default: m.BlueprintScreen }))
);
const AyurvedaHubScreen = lazy(() =>
  import('./screens/AyurvedaHubScreen').then((m) => ({ default: m.AyurvedaHubScreen }))
);
import {
  BalanceHistoryScreen,
  CustomizeTodayScreen,
  HapticsScreen,
  NotificationsScreen,
  PrivacyScreen,
  WeeklyPlanScreen,
  YouScreen,
} from './screens/YouAndSettingsScreens';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { DailyCheckInScreen } from './screens/DailyCheckInScreen';
import { FoodDiaryScreen } from './screens/FoodDiaryScreen';
import { MoodWellnessScreen, SleepScreen } from './screens/SleepAndMoodScreens';

const SHOW_MAIN_NAV = new Set(['today', 'trends', 'learn', 'activities', 'you']);
const SHOW_FLOATING_ASK = new Set(['dosha_detail', 'ring_detail', 'metric_detail', 'insight_detail', 'lesson', 'device', 'hardware_cad']);

type IPhonePreset = 'iphone16' | 'iphone16pm';
const IPHONE_PRESETS: Record<IPhonePreset, { label: string; short: string; width: number; height: number; outerR: number; innerR: number }> = {
  iphone16: { label: 'iPhone 16', short: '393×852', width: 393, height: 852, outerR: 56, innerR: 47 },
  iphone16pm: { label: 'Pro Max', short: '440×956', width: 440, height: 956, outerR: 58, innerR: 49 },
};

const AroviaShell: React.FC = () => {
  const {
    route,
    state,
    setTheme,
    setScenario,
    navigate,
    openAsk,
    toast,
    scenarioDrawerOpen,
    setScenarioDrawerOpen,
    breathingOpen,
    closeBreathing,
    addActivity,
    toggleRhythmItem,
  } = useArovia();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [demoLabOpen, setDemoLabOpen] = useState(false);
  const [iphonePreset, setIphonePreset] = useState<IPhonePreset>('iphone16');
  const [viewport, setViewport] = useState(() => ({
    vw: typeof window !== 'undefined' ? window.innerWidth : 1440,
    vh: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  useEffect(() => {
    const onResize = () => setViewport({ vw: window.innerWidth, vh: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const preset = IPHONE_PRESETS[iphonePreset];
  const isFramed = viewport.vw >= 640;
  const bezelPad = 9;
  const frameScale = isFramed
    ? Math.min(1, (viewport.vh - 24) / (preset.height + bezelPad * 2), (viewport.vw - 24) / (preset.width + bezelPad * 2))
    : 1;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [route]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && demoLabOpen) setDemoLabOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [demoLabOpen]);

  const showNav = SHOW_MAIN_NAV.has(route.name);
  const showFloatingAsk = SHOW_FLOATING_ASK.has(route.name);
  const routeKey = JSON.stringify(route);

  const renderScreen = () => {
    switch (route.name) {
      case 'onboarding':
        return <OnboardingScreen initialStep={route.step} />;
      case 'today':
        return <TodayScreen />;
      case 'dosha_detail':
        return <DoshaDetailScreen dosha={route.dosha} />;
      case 'ring_detail':
        return <RingDetailScreen ring={route.ring} />;
      case 'trends':
        return <TrendsScreen initialMetric={route.metric} initialRange={route.range} />;
      case 'metric_detail':
        return <MetricDetailScreen metric={route.metric} />;
      case 'insight_detail':
        return <InsightDetailScreen insightId={route.insightId} />;
      case 'daily_outlook':
        return <DailyOutlookScreen />;
      case 'seasonal_note':
        return <SeasonalNoteScreen />;
      case 'ask_full':
        return <AskFullScreen threadId={route.threadId} />;
      case 'learn':
        return <LearnScreen initialCategory={route.category} />;
      case 'activities':
        return <ActivitiesScreen />;
      case 'lesson':
        return <LessonScreen lessonId={route.lessonId} />;
      case 'glossary':
        return <GlossaryScreen highlightTerm={route.highlightTerm} />;
      case 'flashcards':
        return <FlashcardsScreen initialTab={route.initialTab} initialDeck={route.initialDeck} />;
      case 'weekly_checkin':
        return <WeeklyCheckInScreen />;
      case 'daily_checkin':
        return <DailyCheckInScreen initialPeriod={route.period} />;
      case 'food_diary':
        return <FoodDiaryScreen />;
      case 'sleep':
        return <SleepScreen />;
      case 'mood_wellness':
        return <MoodWellnessScreen />;
      case 'reports':
        return <ReportsScreen initialPeriod={route.period} />;
      case 'blueprint':
        return <BlueprintScreen />;
      case 'vikriti_result':
        return <VikritiResultScreen />;
      case 'prakriti_quiz':
        return <PrakritiQuizScreen isRetake={route.isRetake} />;
      case 'prakriti_result':
        return <PrakritiResultScreen />;
      case 'rhythm_log':
        return <RhythmLogScreen />;
      case 'live_activity':
        return <LiveActivityScreen initialCategory={route.category} />;
      case 'add_activity':
        return <AddActivityScreen initialCategory={route.category} />;
      case 'activity_detail':
        return <ActivityDetailScreen activityId={route.activityId} />;
      case 'device':
        return <DeviceScreen />;
      case 'fit_calibration':
        return <FitCalibrationScreen />;
      case 'ble_contract':
        return <BleContractScreen />;
      case 'hardware_cad':
        return <HardwareCadScreen />;
      case 'engineering_lab':
        return <EngineeringLabScreen initialTab={route.tab} />;
      case 'ayurveda_hub':
        return <AyurvedaHubScreen initialTab={route.tab} />;
      case 'you':
        return <YouScreen />;
      case 'balance_history':
        return <BalanceHistoryScreen />;
      case 'haptics':
        return <HapticsScreen />;
      case 'notifications':
        return <NotificationsScreen />;
      case 'privacy':
        return <PrivacyScreen />;
      case 'customize_today':
        return <CustomizeTodayScreen />;
      case 'weekly_plan':
        return <WeeklyPlanScreen />;
      default:
        return <TodayScreen />;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-full w-full relative flex items-center justify-center overflow-hidden">
        {/* Minimal Flagship Brand Lockup (top-left, wide desktop) */}
        <div className="hidden lg:flex items-center gap-2.5 fixed top-5 left-5 z-20 select-none">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 glass-pill"
            style={{ borderColor: 'var(--border-accent)' }}
          >
            <AroviaMark size={22} tone={state.theme === 'dark' ? 'light' : 'dark'} />
          </div>
          <div className="flex flex-col">
            <div className="h-5 flex items-center justify-start">
              <AroviaWordmark height={18} />
            </div>
            <span className="text-[11.5px] font-medium mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Smart Band Companion
            </span>
          </div>
        </div>

        {/* Minimal Floating Glass Controls (top-right, desktop only) */}
        <div className="hidden lg:flex items-center gap-1.5 fixed top-5 right-5 z-20">
          <button
            type="button"
            onClick={() => setTheme(state.theme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle theme"
            className="glass-pill h-9 px-3 rounded-full flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer transition hover:brightness-105"
            style={{ color: 'var(--text-primary)' }}
          >
            {state.theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            <span className="hidden xl:inline">{state.theme === 'dark' ? 'Warm Ivory' : 'Dark'}</span>
          </button>

          {DEV_MODE && (
            <>
              <button
                type="button"
                onClick={() => navigate({ name: 'hardware_cad' })}
                className="glass-pill h-9 px-3 rounded-full flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer transition hover:brightness-105"
                style={{ color: 'var(--text-primary)' }}
              >
                <Box size={14} style={{ color: 'var(--brand-sage)' }} />
                <span>CAD 3D</span>
              </button>

              <button
                type="button"
                onClick={() => setDemoLabOpen((v) => !v)}
                className="glass-pill h-9 px-3 rounded-full flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer transition hover:brightness-105"
                style={{
                  color: demoLabOpen ? 'var(--brand-sage)' : 'var(--text-primary)',
                  borderColor: demoLabOpen ? 'var(--brand-sage)' : 'var(--border)',
                }}
              >
                <FlaskConical size={14} />
                <span>Demo Lab</span>
              </button>
            </>
          )}
        </div>

        {/* Collapsible Desktop Demo Lab Drawer (dev/testing mode only) */}
        <AnimatePresence>
          {DEV_MODE && demoLabOpen && (
            <motion.aside
              key="demo-lab"
              initial={{ opacity: 0, x: 24, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              className="hidden lg:flex flex-col gap-3.5 w-[310px] max-h-[calc(100vh-100px)] overflow-y-auto scroll-clean fixed top-20 right-7 z-40 glass-pill rounded-[24px] p-4"
              style={{ color: 'var(--text-primary)' }}
            >
              <div className="flex items-center justify-between">
                <span className="label-caps flex items-center gap-1.5" style={{ color: 'var(--brand-sage)' }}>
                  <FlaskConical size={13} />
                  Demo Lab
                </span>
                <button
                  type="button"
                  aria-label="Close Demo Lab"
                  onClick={() => setDemoLabOpen(false)}
                  className="w-7 h-7 rounded-full flex items-center justify-center border-0 cursor-pointer"
                  style={{ background: 'var(--surface-inset)', color: 'var(--text-muted)' }}
                >
                  <X size={14} />
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider px-1" style={{ color: 'var(--text-muted)' }}>
                  iPhone Size
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['iphone16', 'iphone16pm'] as IPhonePreset[]).map((key) => {
                    const p = IPHONE_PRESETS[key];
                    const active = iphonePreset === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setIphonePreset(key)}
                        className="px-2.5 py-2 rounded-xl border cursor-pointer text-left transition"
                        style={{
                          background: active ? 'var(--brand-green-bg)' : 'transparent',
                          borderColor: active ? 'var(--brand-sage)' : 'var(--border)',
                          color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                        }}
                      >
                        <div className="text-[12px] font-semibold leading-tight">{p.label}</div>
                        <div className="text-[11px] tabular-nums opacity-75">{p.short}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="h-[1px]" style={{ background: 'var(--border)' }} />

              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider px-1 mb-0.5" style={{ color: 'var(--text-muted)' }}>
                  Data Scenarios
                </span>
                {SCENARIO_CATALOG.map((sc) => {
                  const active = state.scenario === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setScenario(sc.id)}
                      className="px-3 py-2 rounded-xl text-left border cursor-pointer flex items-center justify-between gap-2 transition"
                      style={{
                        background: active ? 'var(--brand-green-bg)' : 'transparent',
                        borderColor: active ? 'var(--brand-sage)' : 'transparent',
                        color: active ? 'var(--brand-sage)' : 'var(--text-secondary)',
                      }}
                    >
                      <span className="text-[12.5px] font-semibold truncate">{sc.label}</span>
                      <span className="text-[11px] opacity-75 shrink-0">{sc.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              <div className="h-[1px]" style={{ background: 'var(--border)' }} />

              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider px-1" style={{ color: 'var(--text-muted)' }}>
                  Jump To Experience
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 'Onboarding', fn: () => navigate({ name: 'onboarding', step: 0 }) },
                    { label: 'Today', fn: () => navigate({ name: 'today' }) },
                    { label: 'Vata Detail', fn: () => navigate({ name: 'dosha_detail', dosha: 'vata' }) },
                    { label: 'Trends', fn: () => navigate({ name: 'trends', metric: 'delta_t' }) },
                    { label: 'Daily Check-in', fn: () => navigate({ name: 'daily_checkin' }) },
                    { label: 'Food Diary', fn: () => navigate({ name: 'food_diary' }) },
                    { label: 'Sleep (est.)', fn: () => navigate({ name: 'sleep' }) },
                    { label: 'Mood & Stress', fn: () => navigate({ name: 'mood_wellness' }) },
                    { label: 'Reports', fn: () => navigate({ name: 'reports', period: 'weekly' }) },
                    { label: 'Blueprint 57', fn: () => navigate({ name: 'blueprint' }) },
                    { label: 'Ask Sheet', fn: () => openAsk({ label: 'Vata imbalance, Today', screenName: 'today', dosha: 'vata' }) },
                    { label: 'Check-in', fn: () => navigate({ name: 'weekly_checkin' }) },
                    { label: 'Vikriti', fn: () => navigate({ name: 'vikriti_result' }) },
                    { label: 'Evidence', fn: () => navigate({ name: 'insight_detail', insightId: 'insight-primary' }) },
                    { label: 'Band', fn: () => navigate({ name: 'device' }) },
                    { label: 'CAD 3D Twin', fn: () => navigate({ name: 'hardware_cad' }) },
                    { label: 'Sim Lab', fn: () => navigate({ name: 'engineering_lab', tab: 'replay' }) },
                    { label: 'Ayurveda Hub', fn: () => navigate({ name: 'ayurveda_hub', tab: 'clock' }) },
                    { label: 'Privacy', fn: () => navigate({ name: 'privacy' }) },
                    { label: 'BLE Spec', fn: () => navigate({ name: 'ble_contract' }) },
                  ].map((j) => (
                    <button
                      key={j.label}
                      type="button"
                      onClick={() => {
                        j.fn();
                        setDemoLabOpen(false);
                      }}
                      className="card-inset px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold cursor-pointer transition hover:brightness-110"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {j.label}
                    </button>
                  ))}
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Quiet Corner Caption (bottom-left, xl desktop only) */}
        <div
          className="hidden xl:flex items-center gap-2 fixed bottom-5 left-6 text-[11.5px] select-none"
          style={{ color: 'var(--text-muted)' }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--brand-sage)' }} />
          <span>Measurable signals, personal context, responsible wellness insights.</span>
        </div>

        {/* Exact iPhone Device Frame on Desktop (scales proportionally to keep true aspect ratio) / Full-Bleed on Mobile */}
        <div
          className={isFramed ? 'device-bezel flex items-center justify-center shrink-0' : 'w-full h-full flex items-center justify-center'}
          style={
            isFramed
              ? {
                  padding: bezelPad,
                  borderRadius: preset.outerR,
                  transform: frameScale < 1 ? `scale(${frameScale.toFixed(4)})` : undefined,
                  transformOrigin: 'center center',
                }
              : undefined
          }
        >
          <main
            className="app-canvas relative overflow-hidden flex flex-col shrink-0"
            style={
              isFramed
                ? {
                    width: preset.width,
                    height: preset.height,
                    borderRadius: preset.innerR,
                  }
                : {
                    width: '100%',
                    height: '100%',
                  }
            }
          >
            {/* Whisper-quiet iOS-style status bar (desktop device showcase only) — solid top surface so scrolled content never slices under notch */}
            <div
              className="hidden sm:flex items-center justify-between px-7 pt-2.5 pb-2 shrink-0 select-none z-20 relative"
              style={{
                background: 'var(--bg-top)',
              }}
            >
              <span className="text-[12.5px] font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                9:41
              </span>
              <div
                aria-hidden="true"
                className="device-notch w-[104px] h-[27px] rounded-full flex items-center justify-end pr-2.5"
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#161C22', boxShadow: 'inset 0 0 2px rgba(111,162,135,0.45)' }} />
              </div>
              <div className="flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                <Wifi size={13} strokeWidth={2.2} />
                <div className="w-[21px] h-[10.5px] rounded-[3px] border p-[1.2px] flex items-center" style={{ borderColor: 'currentColor', opacity: 0.85 }}>
                  <div className="h-full w-[82%] rounded-[1.5px]" style={{ background: 'currentColor' }} />
                </div>
              </div>
            </div>

            {/* Scrollable Screen Container with gentle transition */}
            <div
              ref={scrollRef}
              className={`relative z-0 flex-1 w-full overflow-x-hidden scroll-clean ${
                route.name === 'ask_full' || route.name === 'onboarding' || route.name === 'weekly_checkin' || route.name === 'prakriti_quiz' || route.name === 'live_activity'
                  ? 'overflow-hidden'
                  : 'overflow-y-auto'
              }`}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={routeKey}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="min-h-full"
                >
                  <Suspense
                    fallback={
                      <div className="h-full flex items-center justify-center p-10 text-muted-arovia">
                        Loading view…
                      </div>
                    }
                  >
                    {renderScreen()}
                  </Suspense>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Bottom Navigation Dock */}
            {showNav && <BottomNav />}

            {/* Pinned Floating Ask Orb on Detail Screens */}
            {showFloatingAsk && (
              <FloatingAskButton
                onClick={() =>
                  openAsk({
                    label:
                      route.name === 'dosha_detail'
                        ? `${route.dosha.charAt(0).toUpperCase() + route.dosha.slice(1)} imbalance`
                        : route.name === 'device'
                        ? 'Band & Signal'
                        : route.name === 'ring_detail'
                        ? route.ring.charAt(0).toUpperCase() + route.ring.slice(1)
                        : 'This view',
                    screenName: route.name,
                    dosha: route.name === 'dosha_detail' ? route.dosha : undefined,
                    metric: route.name === 'metric_detail' ? route.metric : undefined,
                    lessonId: route.name === 'lesson' ? route.lessonId : undefined,
                  })
                }
              />
            )}

            {/* Contextual Ask Bottom Sheet */}
            <AskSheet />

            {/* Tap-to-learn Ayurvedic Glossary Tooltip */}
            <GlossaryTooltipSheet />

            {/* Guided Nadi Shodhana Breathing Modal (pinned to phone frame above BottomNav!) */}
            <BreathingModal
              open={breathingOpen}
              onClose={closeBreathing}
              onComplete={(mins) => {
                addActivity({
                  title: 'Nadi Shodhana Breathing',
                  category: 'pranayama',
                  valueChip: `${mins}m`,
                  chipTone: 'sage',
                  timeRange: new Date().toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  }),
                  durationMin: mins,
                  dateOffset: 0,
                });
                const todayRhythm = state.rhythmLogs['2026-12-19'];
                if (!todayRhythm?.items.find((i) => i.id === 'breathing_break')?.done) {
                  toggleRhythmItem('2026-12-19', 'breathing_break');
                }
              }}
            />

            {/* Mobile Scenario Drawer (dev/testing mode only) */}
            {DEV_MODE && scenarioDrawerOpen && (
              <div
                className="absolute inset-0 z-50 flex items-end justify-center lg:hidden"
                style={{ background: 'rgba(0,0,0,0.6)' }}
                onClick={() => setScenarioDrawerOpen(false)}
              >
                <div
                  className="w-full rounded-t-[26px] p-4 pb-8 max-h-[75%] overflow-y-auto scroll-clean animate-sheet-up flex flex-col gap-2"
                  style={{ background: 'var(--surface-sheet)' }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="label-caps">Scenarios</span>
                    <button
                      type="button"
                      onClick={() => setScenarioDrawerOpen(false)}
                      className="w-8 h-8 rounded-full flex items-center justify-center border-0"
                      style={{ background: 'var(--surface-inset)', color: 'var(--text-primary)' }}
                    >
                      <X size={16} />
                    </button>
                  </div>
                  {SCENARIO_CATALOG.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setScenario(sc.id)}
                      className="card-surface p-3 text-left border cursor-pointer"
                      style={{ borderColor: state.scenario === sc.id ? 'var(--brand-sage)' : 'transparent' }}
                    >
                      <div className="text-[13px] font-semibold">{sc.label}</div>
                      <div className="text-muted-arovia">{sc.description}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Subtle iPhone Home Indicator (desktop device showcase only) */}
            {isFramed && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[7px] w-[134px] h-[5px] rounded-full z-[45]"
                style={{
                  background: state.theme === 'dark' ? 'rgba(255,255,255,0.28)' : 'rgba(31,75,67,0.24)',
                }}
              />
            )}

            {/* Toast Notification */}
            <AnimatePresence>
              {toast && (
                <motion.div
                  key={toast.id}
                  initial={{ opacity: 0, y: 12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.18 }}
                  role="status"
                  aria-live="polite"
                  className="absolute left-1/2 -translate-x-1/2 bottom-[96px] z-[60] px-4 py-2 rounded-full text-[12.5px] font-semibold shadow-2xl whitespace-nowrap pointer-events-none glass-pill"
                  style={{
                    color: 'var(--text-primary)',
                    borderColor: 'var(--brand-sage)',
                  }}
                >
                  {toast.message}
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AroviaProvider>
        <AroviaShell />
      </AroviaProvider>
    </ErrorBoundary>
  );
}
