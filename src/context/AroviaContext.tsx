import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { buildScenarioBundle, createInitialState, type ScenarioBundle } from '../data/scenarios';
import {
  askViaBackend,
  checkBackendHealth,
  eraseBackendState,
  evaluateDoshaViaBackend,
  pullStateFromBackend,
  pushStateToBackend,
  uploadTelemetryBatch,
  type BackendHealth,
  type ServerDoshaEvaluation,
} from '../lib/apiClient';
import { AGNI_PROFILES, type AgniStateKey } from '../data/ayurveda';
import {
  buildDynamicSeasonalNote,
  fetchWeatherForCity,
  fetchWeatherForCurrentGps,
  isWeatherCacheFresh,
  loadCachedWeather,
  type DynamicSeasonalNote,
  type LiveWeatherSnapshot,
} from '../lib/seasonalWeather';
import {
  buildContextualOpening,
  computeDynamicDoshaAdjustments,
  computePrakritiResult,
  computeRoutineCompletion,
  computeVikritiAssessment,
  generateAskResponse,
} from '../lib/domain';
import {
  connectAroviaBleDevice,
  encodeHapticCmd,
  encodePpgModeCmd,
  type BleLiveConnection,
} from '../lib/bleClient';
import { clearAroviaState, loadAroviaState, saveAroviaState } from '../lib/storage';
import type {
  ActivityEntry,
  AroviaState,
  AskContext,
  BandPowerMode,
  ChatMessage,
  ConsentType,
  DaySummarySnapshot,
  EveningCheckIn,
  FoodLogEntry,
  HapticReminder,
  MainTab,
  MorningCheckIn,
  ScenarioId,
  ScreenRoute,
  ThemeMode,
  TodayConfig,
  WeeklyCheckIn,
} from '../types/arovia';

interface ToastInfo {
  id: number;
  message: string;
}

interface AroviaContextValue {
  state: AroviaState;
  bundle: ScenarioBundle;
  currentDay: DaySummarySnapshot;
  route: ScreenRoute;
  activeTab: MainTab;
  navigate: (next: ScreenRoute) => void;
  goBack: () => void;
  switchTab: (tab: MainTab) => void;
  // Ask sheet
  askOpen: boolean;
  askContext: AskContext;
  openAsk: (ctx?: Partial<AskContext>) => void;
  closeAsk: () => void;
  sendAskMessage: (text: string) => void;
  setChatFeedback: (threadId: string, msgId: string, feedback: 'up' | 'down') => void;
  startNewThread: (ctx?: AskContext) => void;
  selectThread: (threadId: string) => void;
  // State actions
  setTheme: (theme: ThemeMode) => void;
  setScenario: (scenario: ScenarioId) => void;
  setDateOffset: (offset: number) => void;
  triggerSync: () => void;
  isSyncing: boolean;
  connectPhysicalBand: () => Promise<void>;
  disconnectPhysicalBand: () => void;
  sendLiveHapticCmd: (waveformId?: number) => Promise<void>;
  toggleDeviceFeature: (feature: 'location' | 'haptics') => void;
  setBandPowerMode: (mode: BandPowerMode) => void;
  updateFitStatus: (good: boolean) => void;
  unpairAndResetBand: () => void;
  toggleConsent: (type: ConsentType) => void;
  toggleRhythmItem: (dateKey: string, itemId: string) => void;
  saveRhythmNotes: (dateKey: string, notes: string) => void;
  addActivity: (entry: Omit<ActivityEntry, 'id'>) => void;
  deleteActivity: (id: string) => void;
  updateUserProfile: (patch: { name?: string; city?: string; ageRange?: string; language?: 'en' | 'en-hi' }) => void;
  deleteChatThread: (threadId: string) => void;
  saveManualSleep: (entry: { durationHours: number; bedTime: string; wakeTime: string; note?: string }) => void;
  submitPrakriti: (answers: Record<string, string>, isRetake?: boolean) => void;
  submitWeeklyCheckIn: (answers: Record<string, string>, notes?: string) => void;
  completeLesson: (lessonId: string, quizIndex: number, isCorrect: boolean) => void;
  rateInsight: (insightId: string, helpful: boolean) => void;
  updateTodayConfig: (patch: Partial<TodayConfig>) => void;
  togglePlanItemToday: (planId: string) => void;
  addPlanItem: (title: string, cadence: string, description: string) => void;
  toggleHaptic: (id: string) => void;
  addHaptic: (item: Omit<HapticReminder, 'id'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  completeOnboarding: (
    name?: string,
    city?: string,
    consentsPatch?: { data?: boolean; chat?: boolean; location?: boolean; notifications?: boolean }
  ) => void;
  replayOnboarding: () => void;
  toggleDevanagari: () => void;
  logHydration: (amountMl?: number) => void;
  setSleepTargetTime: (time: string) => void;
  toggleUnitSystem: () => void;
  addFoodLog: (entry: Omit<FoodLogEntry, 'id' | 'dateKey'>) => void;
  removeFoodLog: (id: string) => void;
  saveMorningCheckIn: (entry: Omit<MorningCheckIn, 'dateKey' | 'savedAt'>) => void;
  saveEveningCheckIn: (entry: Omit<EveningCheckIn, 'dateKey' | 'savedAt'>) => void;
  saveAgniState: (agni: AgniStateKey) => void;
  saveTongueObservation: (id: string, label: string) => void;
  backendHealth: BackendHealth;
  lastServerEval: ServerDoshaEvaluation | null;
  seasonalNote: DynamicSeasonalNote;
  liveWeather: LiveWeatherSnapshot | null;
  weatherLoading: boolean;
  weatherError: string | null;
  refreshSeasonalWeather: (cityOverride?: string) => Promise<void>;
  useGpsLocationForSeason: () => Promise<void>;
  syncBackendNow: () => Promise<void>;
  pullBackendState: () => Promise<void>;
  evaluateDoshaOnServer: () => Promise<ServerDoshaEvaluation | null>;
  uploadSampleTelemetryToServer: () => Promise<void>;
  toggleBlueprintItem: (itemId: string) => void;
  resetBlueprintChecklist: () => void;
  resetAllData: () => void;
  // Active Glossary Tooltip Modal
  activeGlossaryTermId: string | null;
  openGlossaryTooltip: (termId: string) => void;
  closeGlossaryTooltip: () => void;
  // Breathing Modal
  breathingOpen: boolean;
  openBreathing: () => void;
  closeBreathing: () => void;
  // Toast
  toast: ToastInfo | null;
  showToast: (message: string) => void;
  // Demo Drawer
  scenarioDrawerOpen: boolean;
  setScenarioDrawerOpen: (open: boolean) => void;
  // Unread notifications count
  unreadCount: number;
}

const AroviaContext = createContext<AroviaContextValue | null>(null);

function routeToTab(route: ScreenRoute): MainTab {
  switch (route.name) {
    case 'trends':
    case 'metric_detail':
      return 'trends';
    case 'learn':
    case 'lesson':
    case 'glossary':
    case 'flashcards':
    case 'ayurveda_hub':
      return 'learn';
    case 'you':
    case 'device':
    case 'fit_calibration':
    case 'ble_contract':
    case 'hardware_cad':
    case 'engineering_lab':
    case 'haptics':
    case 'notifications':
    case 'privacy':
    case 'customize_today':
    case 'balance_history':
    case 'prakriti_result':
    case 'prakriti_quiz':
      return 'you';
    case 'activities':
      return 'activities';
    default:
      return 'today';
  }
}

export const AroviaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AroviaState>(() => loadAroviaState());
  const [history, setHistory] = useState<ScreenRoute[]>([{ name: 'today' }]);
  const [askOpen, setAskOpen] = useState(false);
  const [askContext, setAskContext] = useState<AskContext>({
    label: 'Vata imbalance, Today',
    screenName: 'today',
    dosha: 'vata',
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [backendHealth, setBackendHealth] = useState<BackendHealth>({ online: false });
  const [lastServerEval, setLastServerEval] = useState<ServerDoshaEvaluation | null>(null);
  const [liveWeather, setLiveWeather] = useState<LiveWeatherSnapshot | null>(() => loadCachedWeather(state.user.city));
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const bleConnRef = React.useRef<BleLiveConnection | null>(null);
  const [activeGlossaryTermId, setActiveGlossaryTermId] = useState<string | null>(null);
  const [breathingOpen, setBreathingOpen] = useState(false);
  const [toast, setToast] = useState<ToastInfo | null>(null);
  const [scenarioDrawerOpen, setScenarioDrawerOpen] = useState(false);

  const route = history[history.length - 1] ?? { name: 'today' };
  const activeTab = useMemo(() => routeToTab(route), [route]);

  const bundle = useMemo(() => buildScenarioBundle(state.scenario), [state.scenario]);
  const currentDay = useMemo(() => {
    const base = bundle.days.find((d) => d.offset === state.selectedDateOffset) ?? bundle.days[0];
    if (base.offset !== 0 || !base.hasData || base.vataPct === null || base.pittaPct === null || base.kaphaPct === null) {
      return base;
    }
    const adj = computeDynamicDoshaAdjustments(state, base);
    const clampP = (n: number) => Math.max(4, Math.min(92, Math.round(n)));
    return {
      ...base,
      vataPct: clampP(base.vataPct + adj.vataDelta),
      pittaPct: clampP(base.pittaPct + adj.pittaDelta),
      kaphaPct: clampP(base.kaphaPct + adj.kaphaDelta),
    };
  }, [bundle.days, state]);

  // Sync theme attribute to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#14191C' : '#F3EDE3');
  }, [state.theme]);

  // Persist to localStorage
  useEffect(() => {
    saveAroviaState(state);
  }, [state]);

  // Check optional local Node backend health on mount
  useEffect(() => {
    let active = true;
    checkBackendHealth().then((h) => {
      if (active) setBackendHealth(h);
    });
    return () => {
      active = false;
    };
  }, []);

  const seasonalNote = useMemo(
    () =>
      buildDynamicSeasonalNote({
        city: state.user.city,
        weather: liveWeather,
        bandAmbientC: currentDay.ambientTemp,
        bandHumidity: currentDay.humidity,
        unitSystem: state.unitSystem,
      }),
    [state.user.city, state.unitSystem, liveWeather, currentDay.ambientTemp, currentDay.humidity]
  );

  // Auto-sync live weather when city changes or cache expires (>30 min)
  useEffect(() => {
    const city = state.user.city.trim();
    if (!city) return;
    const cached = loadCachedWeather(city);
    if (cached && isWeatherCacheFresh(cached)) {
      setLiveWeather(cached);
      setWeatherError(null);
      return;
    }
    if (cached) {
      setLiveWeather(cached);
    }
    let active = true;
    setWeatherLoading(true);
    setWeatherError(null);
    fetchWeatherForCity(city)
      .then((snap) => {
        if (!active) return;
        setLiveWeather(snap);
        setWeatherError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setWeatherError(err instanceof Error ? err.message : 'Unable to refresh weather');
      })
      .finally(() => {
        if (active) setWeatherLoading(false);
      });
    return () => {
      active = false;
    };
  }, [state.user.city]);

  const showToast = useCallback((message: string) => {
    const id = Date.now();
    setToast({ id, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 2800);
  }, []);

  const navigate = useCallback((next: ScreenRoute) => {
    setHistory((prev) => {
      const top = prev[prev.length - 1];
      if (top && JSON.stringify(top) === JSON.stringify(next)) return prev;
      return [...prev.slice(-18), next];
    });
  }, []);

  const goBack = useCallback(() => {
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : [{ name: 'today' }]));
  }, []);

  const switchTab = useCallback((tab: MainTab) => {
    setHistory([{ name: tab }]);
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const setScenario = useCallback(
    (scenario: ScenarioId) => {
      const nextBundle = buildScenarioBundle(scenario);
      setState((prev) => {
        const nextPrakriti = nextBundle.prakritiOverride
          ? { ...prev.prakriti, ...nextBundle.prakritiOverride }
          : { ...prev.prakriti, conflictNote: undefined };
        const nextVikriti = nextBundle.vikritiOverride
          ? { ...prev.vikriti, ...nextBundle.vikritiOverride }
          : {
              ...prev.vikriti,
              status: 'active' as const,
              confidence: 'medium' as const,
              confidenceReason: 'Based on 2 weekly check-ins and 94% usable PPG data.',
            };
        return {
          ...prev,
          scenario,
          device: {
            ...nextBundle.device,
            locationLogsEnabled: prev.device.locationLogsEnabled,
            hapticRemindersEnabled: scenario === 'low_battery_charging' ? false : prev.device.hapticRemindersEnabled,
          },
          prakriti: nextPrakriti,
          vikriti: nextVikriti,
          selectedDateOffset: 0,
        };
      });
      setScenarioDrawerOpen(false);
      showToast(`Scenario loaded: ${scenario.replace(/_/g, ' ')}`);
    },
    [showToast]
  );

  const setDateOffset = useCallback((offset: number) => {
    const clamped = Math.max(-6, Math.min(0, offset));
    setState((prev) => ({ ...prev, selectedDateOffset: clamped }));
  }, []);

  const triggerSync = useCallback(() => {
    if (isSyncing) return;
    setIsSyncing(true);
    window.setTimeout(() => {
      setIsSyncing(false);
      setState((prev) => ({
        ...prev,
        scenario: prev.scenario === 'missing_sync' ? 'normal_week' : prev.scenario,
        device: {
          ...prev.device,
          connectionState: prev.device.isCharging ? 'charging' : 'connected',
          lastSyncAt: new Date().toISOString(),
          lastSyncLabel: 'just now',
          usablePpgPercent: prev.device.strapFit === 'rejected' ? 41 : 94,
        },
      }));
      showToast('Band synced · UTC time aligned');
    }, 1100);
  }, [isSyncing, showToast]);

  const toggleDeviceFeature = useCallback(
    (feature: 'location' | 'haptics') => {
      setState((prev) => {
        if (feature === 'location') {
          const next = !prev.device.locationLogsEnabled;
          return {
            ...prev,
            device: { ...prev.device, locationLogsEnabled: next },
            consents: prev.consents.map((c) =>
              c.type === 'location_opt_in'
                ? { ...c, granted: next, timestamp: new Date().toISOString() }
                : c
            ),
          };
        }
        return {
          ...prev,
          device: { ...prev.device, hapticRemindersEnabled: !prev.device.hapticRemindersEnabled },
        };
      });
      showToast(feature === 'location' ? 'Location opt-in updated' : 'Haptic reminders updated');
    },
    [showToast]
  );

  const connectPhysicalBand = useCallback(async () => {
    setIsSyncing(true);
    const res = await connectAroviaBleDevice({
      onFrame: () => {
        setState((prev) => ({
          ...prev,
          device: {
            ...prev.device,
            bleMode: 'live_ble',
            bleFramesReceived: (prev.device.bleFramesReceived ?? 0) + 1,
            lastSyncLabel: 'live stream',
          },
        }));
      },
      onBattery: (pct) => {
        setState((prev) => ({ ...prev, device: { ...prev.device, batteryLevel: pct } }));
      },
      onStatus: (st) => {
        setState((prev) => ({
          ...prev,
          device: {
            ...prev.device,
            batteryLevel: st.socPct,
            strapFit: st.strapState === 'LOOSE' ? 'rejected' : 'good',
            strapFitNote: `Live FSR402: ${st.fsrMv} mV (${st.strapState})`,
          },
        }));
      },
    });
    setIsSyncing(false);
    if (res.ok) {
      bleConnRef.current = res.connection;
      setState((prev) => ({
        ...prev,
        device: {
          ...prev.device,
          name: res.connection.deviceName,
          connectionState: 'connected',
          bleMode: 'live_ble',
          lastSyncLabel: 'connected via BLE',
        },
      }));
      showToast(`Connected live to ${res.connection.deviceName}`);
    } else {
      setState((prev) => ({
        ...prev,
        device: { ...prev.device, bleMode: 'simulated' },
      }));
      showToast(res.reason);
    }
  }, [showToast]);

  const disconnectPhysicalBand = useCallback(() => {
    bleConnRef.current?.disconnect();
    bleConnRef.current = null;
    setState((prev) => ({
      ...prev,
      device: { ...prev.device, bleMode: 'simulated', lastSyncLabel: 'disconnected' },
    }));
    showToast('Switched back to simulated band mode');
  }, [showToast]);

  const sendLiveHapticCmd = useCallback(
    async (waveformId = 1) => {
      if (bleConnRef.current) {
        await bleConnRef.current.sendCommand(encodeHapticCmd(waveformId)).catch(() => undefined);
      }
      if (navigator.vibrate) navigator.vibrate(120);
      showToast('Haptic command 0x02 sent · 200 ms PPG blank');
    },
    [showToast]
  );

  const unpairAndResetBand = useCallback(() => {
    bleConnRef.current?.disconnect();
    bleConnRef.current = null;
    setState((prev) => ({
      ...prev,
      device: {
        ...prev.device,
        bleMode: 'simulated',
        bleFramesReceived: 0,
        lastSyncLabel: 'reset · simulated',
      },
    }));
    showToast('Band pairing cleared locally');
  }, [showToast]);

  const setBandPowerMode = useCallback(
    (mode: BandPowerMode) => {
      const labels: Record<BandPowerMode, string> = {
        perf_3led: '3-LED 100 Hz (~73.9 h est.)',
        workout_green50: 'Green 50 Hz (~135.5 h est.)',
        daily_green25: 'Daily 25 Hz (~214.2 h est.)',
        sleep_lp: 'Sleep LP (~655.6 h est.)',
      };
      const opcodeEnum: 0 | 1 | 2 = mode === 'perf_3led' ? 0 : mode === 'workout_green50' ? 1 : 2;
      if (bleConnRef.current) {
        bleConnRef.current.sendCommand(encodePpgModeCmd(opcodeEnum)).catch(() => undefined);
      }
      setState((prev) => ({
        ...prev,
        device: { ...prev.device, powerMode: mode },
      }));
      showToast(`BLE opcode 0x03 → ${labels[mode]}`);
    },
    [showToast]
  );

  const updateFitStatus = useCallback(
    (good: boolean) => {
      setState((prev) => ({
        ...prev,
        scenario: !good ? 'loose_strap' : prev.scenario === 'loose_strap' ? 'normal_week' : prev.scenario,
        device: {
          ...prev.device,
          strapFit: good ? 'good' : 'rejected',
          strapFitNote: good ? 'Snug, good contact verified' : 'Loose contact — tighten one notch',
          usablePpgPercent: good ? 95 : 41,
        },
      }));
      showToast(good ? 'Fit calibration saved · snug contact' : 'Simulated loose contact');
    },
    [showToast]
  );

  const toggleConsent = useCallback(
    (type: ConsentType) => {
      setState((prev) => ({
        ...prev,
        consents: prev.consents.map((c) => {
          if (c.type !== type || c.required) return c;
          return { ...c, granted: !c.granted, timestamp: new Date().toISOString() };
        }),
        device:
          type === 'location_opt_in'
            ? { ...prev.device, locationLogsEnabled: !prev.device.locationLogsEnabled }
            : prev.device,
      }));
      showToast('Consent preference saved with timestamp');
    },
    [showToast]
  );

  const toggleRhythmItem = useCallback((dateKey: string, itemId: string) => {
    setState((prev) => {
      const existing = prev.rhythmLogs[dateKey];
      if (!existing) return prev;
      return {
        ...prev,
        rhythmLogs: {
          ...prev.rhythmLogs,
          [dateKey]: {
            ...existing,
            savedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }),
            items: existing.items.map((item) => (item.id === itemId ? { ...item, done: !item.done } : item)),
          },
        },
      };
    });
  }, []);

  const saveRhythmNotes = useCallback(
    (dateKey: string, notes: string) => {
      setState((prev) => {
        const existing = prev.rhythmLogs[dateKey];
        if (!existing) return prev;
        return {
          ...prev,
          rhythmLogs: {
            ...prev.rhythmLogs,
            [dateKey]: {
              ...existing,
              notes,
              savedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }),
            },
          },
        };
      });
      showToast('Daily Rhythm log saved');
    },
    [showToast]
  );

  const addActivity = useCallback(
    (entry: Omit<ActivityEntry, 'id'>) => {
      setState((prev) => ({
        ...prev,
        activities: [{ ...entry, id: `act-${Date.now()}` }, ...prev.activities],
      }));
      showToast(`Logged ${entry.title}`);
    },
    [showToast]
  );

  const deleteActivity = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        activities: prev.activities.filter((a) => a.id !== id),
      }));
      showToast('Activity removed');
    },
    [showToast]
  );

  const updateUserProfile = useCallback(
    (patch: { name?: string; city?: string; ageRange?: string; language?: 'en' | 'en-hi' }) => {
      setState((prev) => {
        const nextName = patch.name?.trim() || prev.user.name;
        return {
          ...prev,
          user: {
            ...prev.user,
            ...patch,
            name: nextName,
            initials: nextName.charAt(0).toUpperCase(),
          },
        };
      });
      showToast('Profile saved');
    },
    [showToast]
  );

  const deleteChatThread = useCallback(
    (threadId: string) => {
      setState((prev) => {
        const remaining = prev.chatThreads.filter((t) => t.id !== threadId);
        if (remaining.length === 0) return prev;
        return {
          ...prev,
          chatThreads: remaining,
          activeThreadId: prev.activeThreadId === threadId ? remaining[0].id : prev.activeThreadId,
        };
      });
      showToast('Conversation deleted');
    },
    [showToast]
  );

  const saveManualSleep = useCallback(
    (entry: { durationHours: number; bedTime: string; wakeTime: string; note?: string }) => {
      setState((prev) => ({
        ...prev,
        manualSleepOverride: { ...entry, dateKey: '2026-12-19' },
      }));
      showToast(`Manual sleep logged (${entry.durationHours.toFixed(1)} h)`);
    },
    [showToast]
  );

  const submitPrakriti = useCallback(
    (answers: Record<string, string>, isRetake?: boolean) => {
      setState((prev) => {
        const result = computePrakritiResult(answers, isRetake ? prev.prakriti : undefined);
        return {
          ...prev,
          prakriti: result,
          prakritiHistory: [result, ...prev.prakritiHistory],
          scenario: result.conflictNote ? 'conflicting_retake' : prev.scenario,
        };
      });
      showToast('Prakriti assessment saved');
    },
    [showToast]
  );

  const submitWeeklyCheckIn = useCallback(
    (answers: Record<string, string>, notes?: string) => {
      setState((prev) => {
        const now = new Date();
        const displayDate = now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
        const checkIn: WeeklyCheckIn = {
          id: `ci-${Date.now()}`,
          weekStart: now.toISOString().slice(0, 10),
          completedAt: now.toISOString(),
          displayDate,
          windowDays: 7,
          answers,
          notes,
        };
        const updatedCheckIns = [checkIn, ...prev.checkIns];
        const nextVikriti = computeVikritiAssessment(
          checkIn,
          currentDay,
          bundle.baselineDays,
          updatedCheckIns.length
        );
        return {
          ...prev,
          scenario: prev.scenario === 'missed_checkin' ? 'normal_week' : prev.scenario,
          checkIns: updatedCheckIns,
          vikriti: nextVikriti,
          vikritiHistory: [nextVikriti, ...prev.vikritiHistory],
          weeklyPlan: prev.weeklyPlan.map((p) =>
            p.id === 'plan-4' ? { ...p, doneToday: true, daysDone: p.targetDays } : p
          ),
        };
      });
      showToast('Weekly check-in saved · Vikriti updated');
    },
    [bundle.baselineDays, currentDay, showToast]
  );

  const completeLesson = useCallback(
    (lessonId: string, quizIndex: number, isCorrect: boolean) => {
      setState((prev) => ({
        ...prev,
        lessonProgress: {
          ...prev.lessonProgress,
          [lessonId]: {
            completed: true,
            quizAnswered: quizIndex,
            quizCorrect: isCorrect,
            completedAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
          },
        },
      }));
      showToast(isCorrect ? 'Lesson complete · nice work' : 'Lesson complete · review explanation above');
    },
    [showToast]
  );

  const rateInsight = useCallback(
    (insightId: string, helpful: boolean) => {
      setState((prev) => ({
        ...prev,
        insightRatings: { ...prev.insightRatings, [insightId]: helpful },
      }));
      showToast(helpful ? 'Thanks — marked helpful' : 'Thanks — noted for improvement');
    },
    [showToast]
  );

  const updateTodayConfig = useCallback((patch: Partial<TodayConfig>) => {
    setState((prev) => ({
      ...prev,
      todayConfig: { ...prev.todayConfig, ...patch },
    }));
  }, []);

  const togglePlanItemToday = useCallback((planId: string) => {
    setState((prev) => ({
      ...prev,
      weeklyPlan: prev.weeklyPlan.map((item) => {
        if (item.id !== planId) return item;
        const nextDone = !item.doneToday;
        return {
          ...item,
          doneToday: nextDone,
          daysDone: Math.max(0, Math.min(item.targetDays, item.daysDone + (nextDone ? 1 : -1))),
        };
      }),
    }));
  }, []);

  const addPlanItem = useCallback(
    (title: string, cadence: string, description: string) => {
      setState((prev) => ({
        ...prev,
        weeklyPlan: [
          ...prev.weeklyPlan,
          { id: `plan-${Date.now()}`, title, cadence, daysDone: 0, targetDays: 7, doneToday: false, description },
        ],
      }));
      showToast('Added to Weekly Plan');
    },
    [showToast]
  );

  const toggleHaptic = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      haptics: prev.haptics.map((h) => (h.id === id ? { ...h, enabled: !h.enabled } : h)),
    }));
  }, []);

  const addHaptic = useCallback(
    (item: Omit<HapticReminder, 'id'>) => {
      setState((prev) => ({
        ...prev,
        haptics: [...prev.haptics, { ...item, id: `hap-${Date.now()}` }],
      }));
      showToast('Haptic reminder added');
    },
    [showToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    showToast('All notifications marked read');
  }, [showToast]);

  const openAsk = useCallback(
    (ctx?: Partial<AskContext>) => {
      const nextCtx: AskContext = {
        label: ctx?.label ?? `${route.name === 'dosha_detail' ? `${route.dosha.charAt(0).toUpperCase() + route.dosha.slice(1)} imbalance` : route.name === 'trends' ? 'Trend View' : route.name === 'device' ? 'Band & Signal' : 'Vata imbalance'}, ${currentDay.label}`,
        screenName: ctx?.screenName ?? route.name,
        dosha: ctx?.dosha ?? (route.name === 'dosha_detail' ? route.dosha : undefined),
        metric: ctx?.metric ?? (route.name === 'trends' ? route.metric : route.name === 'metric_detail' ? route.metric : undefined),
        insightId: ctx?.insightId,
        lessonId: ctx?.lessonId,
        prefillPrompt: ctx?.prefillPrompt,
      };
      setAskContext(nextCtx);

      // Build or switch to a contextual opening message when explicitly changing context
      if (ctx?.label || ctx?.metric || ctx?.dosha || ctx?.screenName) {
        const opening = buildContextualOpening(nextCtx, state, currentDay);
        const threadId = `thread-${Date.now()}`;
        setState((prev) => ({
          ...prev,
          activeThreadId: threadId,
          chatThreads: [
            {
              id: threadId,
              title: nextCtx.label,
              contextLabel: `Viewing: ${nextCtx.label}`,
              updatedAt: 'Just now',
              messages: [opening],
            },
            ...prev.chatThreads,
          ],
        }));
      }

      setAskOpen(true);

      if (ctx?.prefillPrompt) {
        const prefill = ctx.prefillPrompt;
        window.setTimeout(() => {
          setState((prev) => {
            const active = prev.chatThreads.find((t) => t.id === prev.activeThreadId) ?? prev.chatThreads[0];
            if (!active) return prev;
            const userMsg: ChatMessage = {
              id: `msg-${Date.now()}-u`,
              role: 'user',
              text: prefill,
              createdAt: 'Just now',
            };
            const assistantMsg = generateAskResponse(prefill, prev, currentDay);
            return {
              ...prev,
              chatThreads: prev.chatThreads.map((t) =>
                t.id === active.id
                  ? { ...t, updatedAt: 'Just now', messages: [...t.messages, userMsg, assistantMsg] }
                  : t
              ),
            };
          });
        }, 120);
      }
    },
    [currentDay, route, state]
  );

  const closeAsk = useCallback(() => setAskOpen(false), []);

  const sendAskMessage = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const nowStamp = Date.now();
      const targetMsgId = `msg-${nowStamp}-a`;
      let targetThreadId: string | null = null;
      setState((prev) => {
        const active = prev.chatThreads.find((t) => t.id === prev.activeThreadId) ?? prev.chatThreads[0];
        if (!active) return prev;
        targetThreadId = active.id;
        const userMsg: ChatMessage = {
          id: `msg-${nowStamp}-u`,
          role: 'user',
          text: clean,
          createdAt: 'Just now',
        };
        const aiMsg: ChatMessage = {
          ...generateAskResponse(clean, prev, currentDay, {
            locationLabel: seasonalNote.locationLabel,
            seasonName: seasonalNote.ritu.name,
            months: seasonalNote.ritu.months,
            dominantShift: seasonalNote.ritu.dominantShift,
            summary: seasonalNote.body,
            favorTastes: seasonalNote.favorTastes,
            tempC: seasonalNote.tempC,
            humidity: seasonalNote.humidity,
            conditionLabel: seasonalNote.conditionLabel,
            isLive: seasonalNote.isLive,
          }),
          id: targetMsgId,
        };
        return {
          ...prev,
          chatThreads: prev.chatThreads.map((t) =>
            t.id === active.id
              ? {
                  ...t,
                  title: t.messages.length <= 1 ? clean.slice(0, 36) : t.title,
                  updatedAt: 'Just now',
                  messages: [...t.messages, userMsg, aiMsg],
                }
              : t
          ),
        };
      });

      // Optionally enrich via backend server (Gemini LLM proxy or server-side safety escalation)
      if (backendHealth.online && targetThreadId) {
        const threadIdSnapshot = targetThreadId;
        const ctxPayload = {
          agniState: state.agniState ?? 'sama',
          season: seasonalNote.ritu.name,
          city: seasonalNote.locationLabel,
          outdoorTempC: seasonalNote.tempC,
          humidity: seasonalNote.humidity,
          prakriti: state.prakriti.typeLabel,
          vataPct: currentDay.vataPct,
          pittaPct: currentDay.pittaPct,
          kaphaPct: currentDay.kaphaPct,
          deltaT: currentDay.deltaT,
          restingHr: currentDay.restingHr,
        };
        askViaBackend(clean, ctxPayload)
          .then((reply) => {
            if (!reply || !reply.text) return;
            const r = reply as Partial<ChatMessage> & { source?: string };
            if (r.source === 'server-llm-gemini' || r.escalation) {
              setState((prev) => ({
                ...prev,
                chatThreads: prev.chatThreads.map((t) =>
                  t.id === threadIdSnapshot
                    ? {
                        ...t,
                        messages: t.messages.map((m) =>
                          m.id === targetMsgId
                            ? {
                                ...m,
                                text: r.text ?? m.text,
                                escalation: r.escalation ?? m.escalation,
                                evidence: r.evidence ?? m.evidence,
                                limits: r.limits ?? m.limits,
                              }
                            : m
                        ),
                      }
                    : t
                ),
              }));
            }
          })
          .catch(() => undefined);
      }
    },
    [backendHealth.online, currentDay, seasonalNote, state.agniState, state.prakriti.typeLabel]
  );

  const setChatFeedback = useCallback(
    (threadId: string, msgId: string, feedback: 'up' | 'down') => {
      setState((prev) => ({
        ...prev,
        chatThreads: prev.chatThreads.map((t) =>
          t.id === threadId
            ? {
                ...t,
                messages: t.messages.map((m) => (m.id === msgId ? { ...m, feedback } : m)),
              }
            : t
        ),
      }));
      showToast(feedback === 'up' ? 'Marked helpful' : 'Feedback saved');
    },
    [showToast]
  );

  const startNewThread = useCallback(
    (ctx?: AskContext) => {
      const nextCtx = ctx ?? askContext;
      const opening = buildContextualOpening(nextCtx, state, currentDay);
      const id = `thread-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        activeThreadId: id,
        chatThreads: [
          { id, title: 'New conversation', contextLabel: `Viewing: ${nextCtx.label}`, updatedAt: 'Just now', messages: [opening] },
          ...prev.chatThreads,
        ],
      }));
    },
    [askContext, currentDay, state]
  );

  const selectThread = useCallback((threadId: string) => {
    setState((prev) => ({ ...prev, activeThreadId: threadId }));
  }, []);

  const completeOnboarding = useCallback(
    (
      name?: string,
      city?: string,
      consentsPatch?: { data?: boolean; chat?: boolean; location?: boolean; notifications?: boolean }
    ) => {
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        user: {
          ...prev.user,
          name: name?.trim() || prev.user.name,
          initials: (name?.trim() || prev.user.name).charAt(0).toUpperCase(),
          city: city?.trim() || prev.user.city,
          onboardingCompleted: true,
        },
        device: {
          ...prev.device,
          locationLogsEnabled: consentsPatch?.location ?? prev.device.locationLogsEnabled,
        },
        consents: prev.consents.map((c) => {
          if (c.type === 'data_processing' && consentsPatch?.data !== undefined) {
            return { ...c, granted: consentsPatch.data, timestamp: nowIso };
          }
          if (c.type === 'chatbot_context' && consentsPatch?.chat !== undefined) {
            return { ...c, granted: consentsPatch.chat, timestamp: nowIso };
          }
          if (c.type === 'location_opt_in' && consentsPatch?.location !== undefined) {
            return { ...c, granted: consentsPatch.location, timestamp: nowIso };
          }
          if (c.type === 'notifications' && consentsPatch?.notifications !== undefined) {
            return { ...c, granted: consentsPatch.notifications, timestamp: nowIso };
          }
          return c;
        }),
      }));
      setHistory([{ name: 'today' }]);
      showToast('Welcome to Arovia');
    },
    [showToast]
  );

  const replayOnboarding = useCallback(() => {
    setHistory([{ name: 'onboarding', step: 0 }]);
  }, []);

  const toggleDevanagari = useCallback(() => {
    setState((prev) => ({ ...prev, hintDevanagari: !prev.hintDevanagari }));
  }, []);

  const logHydration = useCallback(
    (amountMl = 250) => {
      setState((prev) => {
        const nextTotal = Math.min(5000, prev.hydrationMl + amountMl);
        const hist = [...prev.hydrationHistory];
        hist[hist.length - 1] = nextTotal;
        return { ...prev, hydrationMl: nextTotal, hydrationHistory: hist };
      });
      showToast(`Hydration logged +${amountMl} ml`);
    },
    [showToast]
  );

  const setSleepTargetTime = useCallback(
    (time: string) => {
      setState((prev) => ({ ...prev, sleepTargetTime: time }));
      showToast(`Wind-down schedule updated: ${time}`);
    },
    [showToast]
  );

  const toggleUnitSystem = useCallback(() => {
    setState((prev) => {
      const next = prev.unitSystem === 'metric' ? 'imperial' : 'metric';
      showToast(`Units switched to ${next === 'metric' ? 'Metric (°C, km)' : 'Imperial (°F, mi)'}`);
      return { ...prev, unitSystem: next };
    });
  }, [showToast]);

  const addFoodLog = useCallback(
    (entry: Omit<FoodLogEntry, 'id' | 'dateKey'>) => {
      setState((prev) => ({
        ...prev,
        foodLogs: [
          { ...entry, id: `food-${Date.now()}`, dateKey: '2026-12-19' },
          ...prev.foodLogs,
        ],
      }));
      showToast(`Logged ${entry.mealType}`);
    },
    [showToast]
  );

  const removeFoodLog = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, foodLogs: prev.foodLogs.filter((f) => f.id !== id) }));
      showToast('Meal entry removed');
    },
    [showToast]
  );

  const saveMorningCheckIn = useCallback(
    (entry: Omit<MorningCheckIn, 'dateKey' | 'savedAt'>) => {
      const savedAt = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
      setState((prev) => ({
        ...prev,
        morningCheckIn: { ...entry, dateKey: '2026-12-19', savedAt },
      }));
      showToast('Morning check-in saved');
    },
    [showToast]
  );

  const saveEveningCheckIn = useCallback(
    (entry: Omit<EveningCheckIn, 'dateKey' | 'savedAt'>) => {
      const savedAt = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
      setState((prev) => ({
        ...prev,
        eveningCheckIn: { ...entry, dateKey: '2026-12-19', savedAt },
      }));
      showToast('Evening check-in saved');
    },
    [showToast]
  );

  const saveAgniState = useCallback(
    (agni: AgniStateKey) => {
      setState((prev) => ({ ...prev, agniState: agni }));
      showToast(`Agni updated: ${AGNI_PROFILES[agni].title.split(' (')[0]}`);
    },
    [showToast]
  );

  const saveTongueObservation = useCallback(
    (id: string, label: string) => {
      setState((prev) => ({
        ...prev,
        tongueObservation: {
          id,
          label,
          dateKey: '2026-12-19',
        },
      }));
      showToast(`Tongue observation saved`);
    },
    [showToast]
  );

  const refreshSeasonalWeather = useCallback(
    async (cityOverride?: string) => {
      const targetCity = (cityOverride ?? state.user.city).trim();
      if (!targetCity) {
        setWeatherError('Set a city name to fetch local weather');
        return;
      }
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const snap = await fetchWeatherForCity(targetCity);
        setLiveWeather(snap);
        if (cityOverride && cityOverride.trim() && cityOverride.trim() !== state.user.city) {
          setState((prev) => ({
            ...prev,
            user: { ...prev.user, city: snap.city },
          }));
        }
        showToast(`Weather updated for ${snap.city} (${Math.round(snap.tempC)}°C)`);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unable to refresh weather';
        setWeatherError(msg);
        showToast(msg);
      } finally {
        setWeatherLoading(false);
      }
    },
    [state.user.city, showToast]
  );

  const useGpsLocationForSeason = useCallback(async () => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const snap = await fetchWeatherForCurrentGps();
      setLiveWeather(snap);
      setState((prev) => ({
        ...prev,
        user: { ...prev.user, city: snap.city },
        device: { ...prev.device, locationLogsEnabled: true },
      }));
      showToast(`Live weather set to ${snap.city} (${Math.round(snap.tempC)}°C)`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Location unavailable';
      setWeatherError(msg);
      showToast(msg);
    } finally {
      setWeatherLoading(false);
    }
  }, [showToast]);

  const syncBackendNow = useCallback(async () => {
    const updatedAt = await pushStateToBackend(state);
    const h = await checkBackendHealth();
    setBackendHealth(h);
    if (updatedAt) {
      showToast('Synced state to backend (127.0.0.1:4174)');
    } else {
      showToast('Backend offline — data remains safely local');
    }
  }, [state, showToast]);

  const pullBackendState = useCallback(async () => {
    const pulled = await pullStateFromBackend();
    if (pulled?.state) {
      setState(pulled.state);
      showToast('Restored state from backend server');
    } else {
      showToast('No saved server state found');
    }
  }, [showToast]);

  const evaluateDoshaOnServer = useCallback(async () => {
    const routine = computeRoutineCompletion(state.rhythmLogs['2026-12-19']);
    const todayMeals = state.foodLogs.filter((f) => f.dateKey === '2026-12-19');
    const result = await evaluateDoshaViaBackend({
      skinTemp: currentDay.skinTemp,
      ambientTemp: currentDay.ambientTemp,
      humidity: currentDay.humidity,
      restingHr: currentDay.restingHr,
      hrvTrend: currentDay.hrvTrend,
      steps: currentDay.steps,
      activityPattern: currentDay.activityPattern,
      agniState: state.agniState ?? 'sama',
      season: seasonalNote.ritu.id,
      foodLogs: todayMeals,
      morningCheckIn: state.morningCheckIn,
      eveningCheckIn: state.eveningCheckIn,
      routinePct: routine.pct,
      usablePpgPct: currentDay.usablePpgPct,
    });
    if (result) {
      setLastServerEval(result);
      showToast(
        result.status === 'ok'
          ? `Server V/P/K: ${result.vata}% / ${result.pitta}% / ${result.kapha}%`
          : 'Server withheld score (low PPG quality)'
      );
    } else {
      showToast('Backend offline — using local estimates');
    }
    return result;
  }, [currentDay, seasonalNote.ritu.id, state, showToast]);

  const uploadSampleTelemetryToServer = useCallback(async () => {
    const nowSec = Math.floor(Date.now() / 1000);
    const samples = Array.from({ length: 6 }, (_, i) => ({
      t: nowSec - (5 - i) * 60,
      skinTempC: currentDay.skinTemp !== null ? Number((currentDay.skinTemp + (i - 2.5) * 0.05).toFixed(2)) : null,
      hr: currentDay.restingHr !== null ? Math.round(currentDay.restingHr + (i % 3) - 1) : null,
      fit: state.device.strapFit,
    }));
    const res = await uploadTelemetryBatch(samples);
    const h = await checkBackendHealth();
    setBackendHealth(h);
    if (res?.ok) {
      showToast(`Uploaded ${res.stored} samples → ${res.batchId}`);
    } else {
      showToast('Backend offline — batch not uploaded');
    }
  }, [currentDay, state.device.strapFit, showToast]);

  const toggleBlueprintItem = useCallback((itemId: string) => {
    setState((prev) => ({
      ...prev,
      blueprintChecked: {
        ...prev.blueprintChecked,
        [itemId]: !prev.blueprintChecked[itemId],
      },
    }));
  }, []);

  const resetBlueprintChecklist = useCallback(() => {
    setState((prev) => ({ ...prev, blueprintChecked: {} }));
    showToast('Checklist reset');
  }, [showToast]);

  const resetAllData = useCallback(() => {
    clearAroviaState();
    eraseBackendState().catch(() => undefined);
    setLastServerEval(null);
    const fresh = createInitialState();
    setState(fresh);
    setHistory([{ name: 'onboarding', step: 0 }]);
    setAskOpen(false);
    showToast('All local & server data cleared');
  }, [showToast]);

  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  return (
    <AroviaContext.Provider
      value={{
        state,
        bundle,
        currentDay,
        route,
        activeTab,
        navigate,
        goBack,
        switchTab,
        askOpen,
        askContext,
        openAsk,
        closeAsk,
        sendAskMessage,
        setChatFeedback,
        startNewThread,
        selectThread,
        setTheme,
        setScenario,
        setDateOffset,
        triggerSync,
        isSyncing,
        connectPhysicalBand,
        disconnectPhysicalBand,
        sendLiveHapticCmd,
        toggleDeviceFeature,
        setBandPowerMode,
        updateFitStatus,
        unpairAndResetBand,
        toggleConsent,
        toggleRhythmItem,
        saveRhythmNotes,
        addActivity,
        deleteActivity,
        updateUserProfile,
        deleteChatThread,
        saveManualSleep,
        submitPrakriti,
        submitWeeklyCheckIn,
        completeLesson,
        rateInsight,
        updateTodayConfig,
        togglePlanItemToday,
        addPlanItem,
        toggleHaptic,
        addHaptic,
        markNotificationRead,
        markAllNotificationsRead,
        completeOnboarding,
        replayOnboarding,
        toggleDevanagari,
        logHydration,
        setSleepTargetTime,
        toggleUnitSystem,
        addFoodLog,
        removeFoodLog,
        saveMorningCheckIn,
        saveEveningCheckIn,
        saveAgniState,
        saveTongueObservation,
        backendHealth,
        lastServerEval,
        seasonalNote,
        liveWeather,
        weatherLoading,
        weatherError,
        refreshSeasonalWeather,
        useGpsLocationForSeason,
        syncBackendNow,
        pullBackendState,
        evaluateDoshaOnServer,
        uploadSampleTelemetryToServer,
        toggleBlueprintItem,
        resetBlueprintChecklist,
        resetAllData,
        activeGlossaryTermId,
        openGlossaryTooltip: setActiveGlossaryTermId,
        closeGlossaryTooltip: () => setActiveGlossaryTermId(null),
        breathingOpen,
        openBreathing: () => setBreathingOpen(true),
        closeBreathing: () => setBreathingOpen(false),
        toast,
        showToast,
        scenarioDrawerOpen,
        setScenarioDrawerOpen,
        unreadCount,
      }}
    >
      {children}
    </AroviaContext.Provider>
  );
};

export function useArovia() {
  const ctx = useContext(AroviaContext);
  if (!ctx) throw new Error('useArovia must be used inside AroviaProvider');
  return ctx;
}
