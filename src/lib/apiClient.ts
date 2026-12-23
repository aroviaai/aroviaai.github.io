// Client adapter for the AROVIA.AI local Node backend (/api/*).
// Degrades cleanly to local-only mode whenever the server isn't running (static preview / offline PWA).

import type { AroviaState, ChatMessage } from '../types/arovia';

export interface BackendHealth {
  online: boolean;
  version?: string;
  hasPersistedState?: boolean;
  updatedAt?: string | null;
  telemetryBatches?: number;
  llmProxyEnabled?: boolean;
}

export interface ServerDoshaEvaluation {
  status: 'ok' | 'insufficient_signal';
  confidence: 'low' | 'medium' | 'high';
  vata: number | null;
  pitta: number | null;
  kapha: number | null;
  deltaT?: number | null;
  factors: string[];
  engine: string;
  evaluatedAt?: string;
  disclaimer?: string;
}

async function fetchJsonWithTimeout<T>(url: string, init?: RequestInit, timeoutMs = 1800): Promise<T | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { cache: 'no-store', ...init, signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function checkBackendHealth(): Promise<BackendHealth> {
  const data = await fetchJsonWithTimeout<Omit<BackendHealth, 'online'> & { ok: boolean }>('/api/health');
  if (!data?.ok) return { online: false };
  return {
    online: true,
    version: data.version,
    hasPersistedState: data.hasPersistedState,
    updatedAt: data.updatedAt,
    telemetryBatches: data.telemetryBatches,
    llmProxyEnabled: data.llmProxyEnabled,
  };
}

export async function pushStateToBackend(state: AroviaState): Promise<string | null> {
  const data = await fetchJsonWithTimeout<{ ok: boolean; updatedAt: string }>('/api/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ state }),
  });
  return data?.ok ? data.updatedAt : null;
}

export async function pullStateFromBackend(): Promise<{ state: AroviaState | null; updatedAt: string | null } | null> {
  const data = await fetchJsonWithTimeout<{ ok: boolean; state: AroviaState | null; updatedAt: string | null }>('/api/state');
  if (!data?.ok) return null;
  return { state: data.state, updatedAt: data.updatedAt };
}

export async function eraseBackendState(): Promise<boolean> {
  const data = await fetchJsonWithTimeout<{ ok: boolean }>('/api/state', { method: 'DELETE' });
  return Boolean(data?.ok);
}

export async function evaluateDoshaViaBackend(payload: Record<string, unknown>): Promise<ServerDoshaEvaluation | null> {
  return fetchJsonWithTimeout<ServerDoshaEvaluation>('/api/dosha/evaluate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function askViaBackend(
  query: string,
  context: Record<string, unknown>
): Promise<Partial<ChatMessage> | null> {
  const data = await fetchJsonWithTimeout<{ ok: boolean; reply: Partial<ChatMessage> | null }>(
    '/api/ask',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, context }),
    },
    6000
  );
  return data?.ok && data.reply ? data.reply : null;
}

export async function uploadTelemetryBatch(samples: Array<{ t: number; skinTempC?: number | null; hr?: number | null; fit?: string }>) {
  return fetchJsonWithTimeout<{ ok: boolean; batchId: string; stored: number }>('/api/telemetry/batch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ source: 'companion-app', samples }),
  });
}

export async function generateFlashcardsViaBackend(topic: string): Promise<{
  ok: boolean;
  source: string;
  cards: Array<{ front: string; back: string }>;
} | null> {
  return fetchJsonWithTimeout<{ ok: boolean; source: string; cards: Array<{ front: string; back: string }> }>(
    '/api/study/flashcards',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic }),
    },
    10_000
  );
}
