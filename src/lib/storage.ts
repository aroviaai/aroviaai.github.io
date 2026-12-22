import { createInitialState } from '../data/scenarios';
import type { AroviaState } from '../types/arovia';

const STORAGE_KEY = 'arovia_app_state_v2';

export function loadAroviaState(): AroviaState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AroviaState>;
    const fallback = createInitialState();
    return {
      ...fallback,
      ...parsed,
      user: { ...fallback.user, ...(parsed.user ?? {}) },
      device: { ...fallback.device, ...(parsed.device ?? {}) },
      todayConfig: { ...fallback.todayConfig, ...(parsed.todayConfig ?? {}) },
      prakriti: { ...fallback.prakriti, ...(parsed.prakriti ?? {}) },
      vikriti: { ...fallback.vikriti, ...(parsed.vikriti ?? {}) },
    };
  } catch {
    return createInitialState();
  }
}

export function saveAroviaState(state: AroviaState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearAroviaState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function downloadStateJson(state: AroviaState): void {
  const exportPayload = {
    exportedAt: new Date().toISOString(),
    schemaVersion: 'arovia-dpdp-export-v1',
    user: state.user,
    consents: state.consents,
    device: {
      name: state.device.name,
      firmwareVersion: state.device.firmwareVersion,
      hardwareRevision: state.device.hardwareRevision,
      pairedAt: state.device.pairedAt,
      batteryLevel: state.device.batteryLevel,
    },
    prakritiHistory: state.prakritiHistory,
    checkIns: state.checkIns,
    vikritiHistory: state.vikritiHistory,
    rhythmLogs: state.rhythmLogs,
    activities: state.activities,
    weeklyPlan: state.weeklyPlan,
    haptics: state.haptics,
    lessonProgress: state.lessonProgress,
    chatThreads: state.chatThreads,
  };
  const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `arovia-data-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
