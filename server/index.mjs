// AROVIA.AI Companion App — Zero-Dependency Local Backend API Server
// Run via: npm run server  (listens on http://127.0.0.1:4174)
// Supports:
//  - GET  /api/health
//  - GET  /api/state          PUT /api/state          DELETE /api/state
//  - POST /api/telemetry/batch
//  - GET  /api/telemetry/summary
//  - POST /api/dosha/evaluate (transparent Vata/Pitta/Kapha scoring engine)
//  - POST /api/ask            (server-enforced safety escalation + optional LLM proxy)
//  - GET  /api/export/dpdp

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'store.json');
const PORT = Number(process.env.PORT || 4174);
const HOST = process.env.HOST || '127.0.0.1';

fs.mkdirSync(DATA_DIR, { recursive: true });

function loadStore() {
  try {
    if (!fs.existsSync(STATE_FILE)) {
      return {
        version: '1.0.0',
        updatedAt: null,
        state: null,
        telemetryBatches: [],
        askAuditCount: 0,
      };
    }
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8'));
  } catch {
    return {
      version: '1.0.0',
      updatedAt: null,
      state: null,
      telemetryBatches: [],
      askAuditCount: 0,
    };
  }
}

function saveStore(store) {
  store.updatedAt = new Date().toISOString();
  const tmp = `${STATE_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmp, STATE_FILE);
}

let db = loadStore();

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,PUT,POST,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req, maxBytes = 2_000_000) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        req.destroy();
        reject(new Error('Payload too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf-8')));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

const ESCALATION_RX = [
  /chest pain/i, /chest pressure/i, /can'?t breathe/i, /shortness of breath/i,
  /trouble breathing/i, /faint(ed|ing)?/i, /passed out/i, /severe dizziness/i,
  /high fever/i, /10[2-9]\s*(f|°f)?/i, /39\.\d|4[0-2]\s*°?\s*c/i,
  /suicid/i, /self[- ]?harm/i, /heart attack/i, /stroke/i, /heavy bleeding/i, /severe pain/i,
];

function evaluateDoshaServer(payload) {
  const {
    skinTemp = 33.4,
    ambientTemp = 26.8,
    humidity = 58,
    restingHr = 58,
    hrvTrend = 64,
    steps = 6840,
    activityPattern = 'Uneven',
    agniState = 'sama',
    season = 'hemanta',
    foodLogs = [],
    eveningCheckIn = null,
    morningCheckIn = null,
    routinePct = 50,
    usablePpgPct = 94,
  } = payload;

  if (usablePpgPct < 45) {
    return {
      status: 'insufficient_signal',
      confidence: 'low',
      vata: null,
      pitta: null,
      kapha: null,
      factors: ['Strap fit or signal quality below 45% usable PPG — no imbalance score generated.'],
      engine: 'arovia-server-v1.0',
    };
  }

  const deltaT = skinTemp !== null && ambientTemp !== null ? Number((skinTemp - ambientTemp).toFixed(1)) : null;
  let vata = 22;
  let pitta = 10;
  let kapha = 18;
  const factors = [];

  if (activityPattern === 'Uneven') { vata += 12; factors.push('Uneven BMI270 activity rhythm → +Vata'); }
  if (humidity !== null && humidity < 48) { vata += 6; factors.push(`Dry ambient air (${humidity}% RH) → +Vata`); }
  if (humidity !== null && humidity >= 65) { kapha += 8; factors.push(`Humid air (${humidity}% RH) → +Kapha`); }
  if (deltaT !== null && deltaT >= 8.5) { pitta += 16; factors.push(`Elevated ΔT (+${deltaT}°C) in cool air → +Pitta`); }
  if (ambientTemp !== null && ambientTemp >= 30) { pitta += 8; factors.push(`Warm ambient exposure (${ambientTemp}°C) → +Pitta`); }
  if (restingHr !== null && restingHr >= 62) { pitta += 7; factors.push(`Resting pulse ${restingHr} bpm above usual → +Pitta`); }
  if (hrvTrend !== null && hrvTrend < 56) { vata += 7; factors.push(`Lower HRV trend (${hrvTrend} ms) → +Vata`); }
  if (steps !== null && steps < 4500) { kapha += 10; factors.push(`Lower movement (${steps} steps) → +Kapha`); }

  if (agniState === 'vishama') { vata += 8; factors.push('Self-reported Vishama Agni → +Vata'); }
  if (agniState === 'tikshna') { pitta += 8; factors.push('Self-reported Tikshna Agni → +Pitta'); }
  if (agniState === 'manda') { kapha += 8; factors.push('Self-reported Manda Agni → +Kapha'); }

  if (season === 'hemanta' || season === 'shishira') { vata += 4; factors.push(`Seasonal context (${season}) → mild Vata warmth need`); }
  if (season === 'grishma' || season === 'sharad') { pitta += 5; factors.push(`Seasonal context (${season}) → mild Pitta cooling need`); }
  if (season === 'vasanta') { kapha += 5; factors.push(`Seasonal context (${season}) → mild Kapha lightening need`); }

  if (Array.isArray(foodLogs)) {
    if (foodLogs.some((m) => m.spicy >= 4)) { pitta += 5; factors.push('Spicy meal logged → +Pitta'); }
    if (foodLogs.some((m) => m.caffeine)) { vata += 2; pitta += 2; factors.push('Caffeine logged → +Vata/+Pitta'); }
    if (foodLogs.some((m) => m.alcohol)) { pitta += 4; factors.push('Alcohol logged → +Pitta'); }
    if (foodLogs.some((m) => m.heaviness === 'heavy')) { kapha += 4; factors.push('Heavy meal logged → +Kapha'); }
    if (foodLogs.some((m) => m.highSugar)) { kapha += 3; factors.push('High-sugar item logged → +Kapha'); }
  }

  if (morningCheckIn && (morningCheckIn.wokeAtNight || morningCheckIn.sleepFeel <= 2)) {
    vata += 4;
    factors.push('Interrupted sleep reported → +Vata');
  }
  if (eveningCheckIn) {
    if (eveningCheckIn.acidity || eveningCheckIn.digestion === 'Sharp / Acidic') { pitta += 5; factors.push('Acidity/sharp digestion → +Pitta'); }
    if (eveningCheckIn.bloating || eveningCheckIn.digestion === 'Irregular') { vata += 4; factors.push('Bloating/irregular digestion → +Vata'); }
    if (eveningCheckIn.digestion === 'Heavy / Slow') { kapha += 4; factors.push('Heavy/slow digestion → +Kapha'); }
    if (eveningCheckIn.followedRoutine) { vata -= 2; }
  }

  if (routinePct >= 80) {
    vata -= 4;
    kapha -= 2;
    factors.push('Steady Dinacharya completion → grounding');
  }

  const clamp = (n) => Math.max(6, Math.min(88, Math.round(n)));
  return {
    status: 'ok',
    confidence: usablePpgPct >= 85 ? 'medium' : 'low',
    deltaT,
    vata: clamp(vata),
    pitta: clamp(pitta),
    kapha: clamp(kapha),
    factors,
    engine: 'arovia-server-v1.0',
    evaluatedAt: new Date().toISOString(),
    disclaimer: 'Interpretive Ayurvedic wellness estimates combining sensor trends and self-reports — not a medical diagnosis.',
  };
}

async function generateServerAsk(query, context = {}) {
  const q = String(query || '').trim();
  const isRedFlag = ESCALATION_RX.some((rx) => rx.test(q));
  if (isRedFlag) {
    return {
      role: 'assistant',
      escalation: true,
      source: 'server-safety-gate',
      text: 'Those symptoms deserve prompt attention from a qualified doctor or emergency service—please do not rely on a wellness band or assistant to evaluate them. In India, call 112 / 108 for urgent care.',
      evidence: {
        label: 'Server safety boundary',
        detail: 'Clinical red-flag guardrails run server-side before any wellness reasoning or LLM call.',
        freshness: 'Live',
        confidence: 'high',
      },
      limits: 'Wellness guidance only — never emergency or diagnostic care.',
    };
  }

  // Optional LLM proxy when user supplies GEMINI_API_KEY or OPENAI_API_KEY in environment
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey && q.length > 0) {
    try {
      const sysPrompt = `You are AROVIA.AI, a calm Ayurvedic wellness companion. Never diagnose, never claim fever/core-temp detection, never claim AD5940/EDA stress sensing is active. Frame Vata/Pitta/Kapha as interpretive wellness estimates. Keep replies under 90 words. Context: ${JSON.stringify(context).slice(0, 900)}`;
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: `${sysPrompt}\n\nUser: ${q}` }] }],
        }),
      });
      if (r.ok) {
        const data = await r.json();
        const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (txt) {
          return {
            role: 'assistant',
            source: 'server-llm-gemini',
            text: txt.trim(),
            evidence: {
              label: 'Server LLM + safety gate',
              detail: 'Processed summaries only (no raw PPG waveform sent).',
              freshness: 'Live',
              confidence: 'medium',
            },
            limits: 'General wellness guidance, not medical advice.',
          };
        }
      }
    } catch {
      // Fall through cleanly to deterministic rule engine
    }
  }

  // Deterministic Ayurvedic + Engineering server knowledge fallback
  const lower = q.toLowerCase();
  if (/agni|digest|appetite|bloating|acidity|tongue|jihva/i.test(lower)) {
    const agni = context.agniState || 'not logged yet';
    return {
      role: 'assistant',
      source: 'server-rules-v1',
      text: `Your latest self-reported Agni state is ${agni}. In Ayurveda, steady hunger and light energy after meals suggest Sama Agni, variable appetite/bloating links with Vishama (Vata), sharp hunger/acidity with Tikshna (Pitta), and slow heaviness with Manda (Kapha). Try warm ginger-cumin sipping before meals as a gentle culinary habit—never a medical treatment.`,
      evidence: { label: 'Server Agni Engine', detail: `Agni self-report: ${agni}`, freshness: 'Live', confidence: 'medium' },
      limits: 'Self-observation lens (Pending practitioner review) — see a doctor for persistent GI symptoms.',
      lessonId: 'E13',
      lessonTitle: 'The 4 States of Agni',
    };
  }
  if (/ritucharya|season|hemanta|winter|summer|monsoon|grishma|varsha|sharad|vasanta|weather/i.test(lower)) {
    const seasonLabel = context.season || 'current season';
    const placePart = context.city ? ` in ${context.city}` : '';
    const tempPart = typeof context.outdoorTempC === 'number' ? ` (${context.outdoorTempC.toFixed(1)}°C${typeof context.humidity === 'number' ? `, ${context.humidity}% RH` : ''})` : '';
    return {
      role: 'assistant',
      source: 'server-rules-v1',
      text: `Ritucharya adapts diet and rhythm to the 6 Indian seasons and your live weather. Right now${placePart}${tempPart}, your active lens is ${seasonLabel}. Pair outdoor shifts with your band’s vented SHT45 reading and open the Seasons tab in the Ayurveda Hub to compare all 6 seasons.`,
      evidence: { label: 'Server Ritucharya Guide', detail: `Active: ${seasonLabel}${placePart}${tempPart}`, freshness: 'Live', confidence: 'high' },
      lessonId: 'E15',
      lessonTitle: 'Living by the 6 Seasons',
    };
  }
  if (/clock|dinacharya|time of day|schedule|morning|afternoon|night|brahma/i.test(lower)) {
    return {
      role: 'assistant',
      source: 'server-rules-v1',
      text: `The 24-hour Dosha Clock rotates every 4 hours: Kapha (6–10 AM/PM) favors steadiness & calm, Pitta (10–2 PM/AM) supports peak Agni digestion and overnight repair, and Vata (2–6 PM/AM) favors creativity and light pre-dawn waking. Open the Ayurveda Hub → Clock tab to see the live window right now.`,
      evidence: { label: 'Server Dosha Clock', detail: `Local hour context synced`, freshness: 'Live', confidence: 'high' },
      lessonId: 'E14',
      lessonTitle: 'Living by the Dosha Clock',
    };
  }
  if (/ojas|prana|pranayama|bhramari|sheetali|bhastrika|abhyanga|guna/i.test(lower)) {
    return {
      role: 'assistant',
      source: 'server-rules-v1',
      text: `Classical Ayurveda builds Ojas (resilience and steady vitality) through restful sleep, warm nourishing food, steady daily rhythm, and gentle pranayama: Nadi Shodhana calms Vata, Sheetali cools Pitta, and Bhramari grounds evening restlessness. You can run guided timers for all 4 inside Ayurveda Hub → Breath.`,
      evidence: { label: 'Server Ayurveda Engine', detail: 'Draft · Pending practitioner review', freshness: 'Live', confidence: 'high' },
      lessonId: 'E16',
      lessonTitle: 'Building Ojas & Calm Recovery',
    };
  }

  return null; // Signals client to use its rich local contextual fallback
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,PUT,POST,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  const p = url.pathname;

  try {
    if (req.method === 'GET' && p === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        service: 'arovia-backend',
        version: db.version,
        hasPersistedState: Boolean(db.state),
        updatedAt: db.updatedAt,
        telemetryBatches: db.telemetryBatches.length,
        llmProxyEnabled: Boolean(process.env.GEMINI_API_KEY),
      });
    }

    if (req.method === 'GET' && p === '/api/state') {
      return sendJson(res, 200, { ok: true, updatedAt: db.updatedAt, state: db.state });
    }

    if (req.method === 'PUT' && p === '/api/state') {
      const body = await readBody(req);
      if (!body || typeof body !== 'object' || !body.state) {
        return sendJson(res, 400, { ok: false, error: 'Missing state object' });
      }
      db.state = body.state;
      saveStore(db);
      return sendJson(res, 200, { ok: true, updatedAt: db.updatedAt });
    }

    if (req.method === 'DELETE' && p === '/api/state') {
      db = {
        version: '1.0.0',
        updatedAt: new Date().toISOString(),
        state: null,
        telemetryBatches: [],
        askAuditCount: 0,
      };
      saveStore(db);
      return sendJson(res, 200, { ok: true, erased: true });
    }

    if (req.method === 'POST' && p === '/api/telemetry/batch') {
      const body = await readBody(req);
      const samples = Array.isArray(body.samples) ? body.samples : [];
      const record = {
        id: `batch-${Date.now()}`,
        receivedAt: new Date().toISOString(),
        source: body.source || 'ble-client',
        seqStart: body.seqStart ?? 0,
        count: samples.length,
        samples: samples.slice(0, 500),
      };
      db.telemetryBatches = [record, ...db.telemetryBatches].slice(0, 50);
      saveStore(db);
      return sendJson(res, 201, { ok: true, batchId: record.id, stored: record.count });
    }

    if (req.method === 'GET' && p === '/api/telemetry/summary') {
      const allSamples = db.telemetryBatches.flatMap((b) => b.samples || []);
      const validTemps = allSamples.map((s) => s.skinTempC).filter((v) => typeof v === 'number');
      const avgSkin = validTemps.length ? Number((validTemps.reduce((a, b) => a + b, 0) / validTemps.length).toFixed(2)) : null;
      return sendJson(res, 200, {
        ok: true,
        batches: db.telemetryBatches.length,
        totalSamples: allSamples.length,
        avgSkinTempC: avgSkin,
        latestBatchAt: db.telemetryBatches[0]?.receivedAt || null,
      });
    }

    if (req.method === 'POST' && p === '/api/dosha/evaluate') {
      const body = await readBody(req);
      return sendJson(res, 200, evaluateDoshaServer(body));
    }

    if (req.method === 'POST' && p === '/api/ask') {
      const body = await readBody(req);
      db.askAuditCount = (db.askAuditCount || 0) + 1;
      const reply = await generateServerAsk(body.query, body.context);
      return sendJson(res, 200, { ok: true, reply, llmEnabled: Boolean(process.env.GEMINI_API_KEY) });
    }

    if (req.method === 'POST' && p === '/api/study/flashcards') {
      const body = await readBody(req);
      const topic = String(body.topic || 'Ayurveda & smart band basics').trim().slice(0, 120);
      const geminiKey = process.env.GEMINI_API_KEY;
      if (geminiKey) {
        try {
          const prompt = `Create 8 concise educational flashcards about "${topic}" in the context of AROVIA.AI (an Ayurvedic wellness band measuring wrist skin temp TMP119, ambient air SHT45, PPG HR/HRV, BMI270 motion — never diagnosing disease or fever). Return ONLY valid JSON array of objects: [{"front":"...","back":"..."}].`;
          const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          });
          if (r.ok) {
            const data = await r.json();
            const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
            const parsed = raw ? JSON.parse(raw) : null;
            if (Array.isArray(parsed) && parsed.length > 0) {
              const cards = parsed
                .filter((c) => c && typeof c.front === 'string' && typeof c.back === 'string')
                .slice(0, 12)
                .map((c) => ({ front: c.front.trim(), back: c.back.trim() }));
              if (cards.length > 0) {
                return sendJson(res, 200, { ok: true, source: 'gemini', cards });
              }
            }
          }
        } catch {
          // Fall through cleanly to local starter cards
        }
      }
      return sendJson(res, 200, {
        ok: true,
        source: 'local-starter',
        cards: [
          { front: `Why does ${topic} compare wrist & room air?`, back: 'Separating skin temperature (TMP119) from vented ambient air (SHT45) prevents mistaking room warmth for skin change.' },
          { front: 'Prakriti vs Vikriti?', back: 'Prakriti is your baseline constitution from birth; Vikriti reflects your current short-term shift.' },
          { front: 'Which taste pacifies Pitta?', back: 'Sweet, bitter, and astringent tastes traditionally help cool and calm Pitta.' },
          { front: 'What is Agni?', back: 'Traditional Ayurvedic concept for digestive capacity and metabolic steadiness.' },
        ],
      });
    }

    if (req.method === 'GET' && p === '/api/export/dpdp') {
      return sendJson(res, 200, {
        schema: 'arovia-dpdp-server-export-v1',
        exportedAt: new Date().toISOString(),
        state: db.state,
        telemetrySummary: {
          batches: db.telemetryBatches.length,
          latestBatchAt: db.telemetryBatches[0]?.receivedAt || null,
        },
        askRequestsCount: db.askAuditCount || 0,
      });
    }

    return sendJson(res, 404, { ok: false, error: `Unknown route: ${req.method} ${p}` });
  } catch (err) {
    return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Request failed' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[arovia-backend] listening on http://${HOST}:${PORT} (LLM proxy: ${process.env.GEMINI_API_KEY ? 'GEMINI enabled' : 'deterministic fallback'})`);
});
