import type { AroviaState, ChatThread, DaySummarySnapshot } from '../types/arovia';

export function buildReportsCsv(state: AroviaState, days: DaySummarySnapshot[]): string {
  const header = [
    'date',
    'label',
    'has_data',
    'vata_pct_est',
    'pitta_pct_est',
    'kapha_pct_est',
    'resting_hr_bpm',
    'hrv_trend_ms',
    'skin_temp_c',
    'ambient_temp_c',
    'humidity_pct',
    'delta_t_c',
    'steps',
    'usable_ppg_pct',
    'activity_pattern',
  ].join(',');

  const rows = days.map((d) =>
    [
      d.dateShort,
      `"${d.label}"`,
      d.hasData,
      d.vataPct ?? '',
      d.pittaPct ?? '',
      d.kaphaPct ?? '',
      d.restingHr ?? '',
      d.hrvTrend ?? '',
      d.skinTemp ?? '',
      d.ambientTemp ?? '',
      d.humidity ?? '',
      d.deltaT ?? '',
      d.steps ?? '',
      d.usablePpgPct,
      `"${d.activityPattern}"`,
    ].join(',')
  );

  const meta = [
    `# AROVIA.AI Wellness Export (${new Date().toISOString()})`,
    `# Prakriti: ${state.prakriti.typeLabel} (V:${state.prakriti.vata}% P:${state.prakriti.pitta}% K:${state.prakriti.kapha}%)`,
    `# Hydration today: ${state.hydrationMl} ml | Meals logged: ${state.foodLogs.length}`,
    '# Notice: Vata/Pitta/Kapha values are interpretive wellness estimates, not medical diagnoses.',
  ];

  return [...meta, header, ...rows].join('\n');
}

export function buildChatMarkdown(thread: ChatThread): string {
  const lines = [
    `# ${thread.title}`,
    `Context: ${thread.contextLabel}`,
    `Updated: ${thread.updatedAt}`,
    '',
    '---',
    '',
  ];
  for (const m of thread.messages) {
    lines.push(`**${m.role === 'user' ? 'You' : 'Arovia Ask'}** (${m.createdAt}):`);
    lines.push(m.text);
    if (m.evidence) {
      lines.push(`> _${m.evidence.label}: ${m.evidence.detail} (${m.evidence.freshness})_`);
    }
    lines.push('');
  }
  lines.push('_Wellness guidance only — not medical advice._');
  return lines.join('\n');
}

export function triggerFileDownload(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
