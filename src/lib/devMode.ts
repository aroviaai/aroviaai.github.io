/**
 * Developer & QA Testing Mode gate.
 *
 * Disabled by default so the app presents a clean consumer experience
 * (no Simulator Mode, Demo Lab, Scenarios, 3D CAD Twin, Engineering Sim Lab,
 * BLE Contract, Blueprint 57 checklist, or local backend debug panel).
 *
 * Enable when building/testing via either:
 *   - Environment variable: `VITE_ENABLE_DEV_MODE=true`
 *   - Browser URL param: `?dev=1` (persisted in sessionStorage; `?dev=0` disables)
 */
const STORAGE_KEY = 'arovia_dev_mode';

export function isDevModeEnabled(): boolean {
  try {
    if (import.meta.env.VITE_ENABLE_DEV_MODE === 'true') return true;
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    const flag = params.get('dev') ?? params.get('testing');
    if (flag === '1' || flag === 'true') {
      window.sessionStorage.setItem(STORAGE_KEY, '1');
      return true;
    }
    if (flag === '0' || flag === 'false') {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return false;
    }
    return window.sessionStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export const DEV_MODE = isDevModeEnabled();
