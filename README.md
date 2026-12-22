# AROVIA.AI Companion App

Complete, production-grade companion app for the **AROVIA.AI Smart Band** (built from the Pre-UI Product & Design Specification v0.1, Detailed UI & Product Design Plan v1.0, Smart Band Sensor Specification, and `AROVIA.AI App UI v1`).

## Quick Start

```bash
cd arovia-app
npm install
npm run dev      # Local preview at http://localhost:5173
npm test         # Run Vitest unit tests (13/13)
npm run typecheck
npm run build    # Production build in dist/
```

## What Is Included (Screens S01–S32)

- **Onboarding (S01–S09)**: Welcome, Primer cards (`E01`, `E02`, `E04`), DPDP Act versioned consent, Prakriti entry, simulated nRF52840 BLE pairing, Fit calibration, optional permissions, and 10-day baseline intro.
- **Today (S10)**: Faithful to `AROVIA.AI App UI v1` (`VATA 38%`, `PITTA 12%`, `KAPHA 22%` interpretive imbalance estimates with explicit disclaimer), date switcher, `Signal & Fit` + separate `Prakriti` card, `Coach Note`, `My Day` quick-add menu, `Daily Outlook`, `Today's activities`, `Core Signals` strip, `Seasonal note`, and dynamic banners for edge states. Supports switching hero rings between **Dosha Estimates (UI v1)** and **Core Signals (`Readiness / Movement / Routine`)** in **Customize Today (S30)**.
- **Ring / Dosha Detail (S11)**: Large 200px gauge, 3-dash contributor list drilling into trends, legend (`Balanced / Mild / Elevated`), plain-language summary with confidence, and weekly trend chart.
- **Trend View (S12) & Metric Detail (S13)**: Reusable chart template for 12 metrics, `W / M / 6M` range switching, shaded personal `Typical range` band, **zero-interpolation broken lines with hatched gaps and `"No data"` / `"Fit gap"` pills**, sensor source tags (`TMP119 − SHT45`, `MAX86141 + SFH7072`, `BMI270`, `FSR402`).
- **Insight Evidence Sheet (S14)**: Complete Pre-UI spec §4.6 anatomy with ratings, limits, and when-to-seek-care guidance.
- **Weekly Check-in (S15) & Vikriti Result (S16)**: 6-question weekly recall (no mid-way scoring, skippable) driving separate `Steady / Rising / Easing` Vikriti assessments and `Still learning` early states.
- **Contextual Arovia Ask (S18–S19)**: Persistent floating button and half-height overlay sheet keeping active metrics dimmed above, `BASED ON` evidence cards, quick replies, feedback (copy, thumbs up/down), voice input (Web Speech API fallback), thread history/search, and **clinical safety escalation** for red-flag symptoms.
- **Learn Hub (S20–S22)**: Complete `E01–E12` lessons with interactive 1-question micro-checks, tap-to-learn inline glossary popovers, and searchable A–Z Glossary with Sanskrit/Devanagari preview toggle.
- **Daily Rhythm & Activities (S23)**: Daytime/nighttime/status checklist, 7-day ticks, live activity timer (PPG pauses when strap is loose), and manual activity logger.
- **You & Settings (S24–S31)**: `Prakriti & Vikriti History`, `Band & Signal` (`S26` with live sync, 5 sensor statuses, working toggles, and `"EDA and stress sensing are not part of V1"` note), `Fit Calibration`, `BLE & Hardware Contract v0.1`, `Haptics & Reminders` (with `navigator.vibrate` preview), `Notifications`, `Privacy & Data` (DPDP Act consents, JSON export download, 2-step deletion), `Dark Graphite / Warm Ivory Light` theme toggle, and all **9 Spec §17.4 mock scenarios**.

## Architecture

- `src/types/arovia.ts` — Domain schema mirroring Spec §17.1–17.3
- `src/data/education.ts` — Authored `E01–E12`, A–Z Glossary, 12-question Prakriti quiz, 6-question Vikriti check-in
- `src/data/scenarios.ts` — Deterministic generator for all 9 Spec §17.4 test scenarios and `W / M / 6M` series
- `src/data/bleContract.ts` — Hardware blocks & proposed BLE GATT contract v0.1
- `src/lib/domain.ts` — Pure calculations (`ΔT`, Prakriti weighting/conflict detection, Vikriti synthesis, safety escalation, Ask engine)
- `src/context/AroviaContext.tsx` — Persisted client state (`localStorage`) + actions
- `public/manifest.webmanifest` + `public/sw.js` — Offline-capable mobile PWA shell
- `public/assets/` — Extracted official `arovia.ai` mark & wordmark

## Next Integration Points (Production)

1. Swap simulated sync/pairing in `AroviaContext.tsx` and `OnboardingScreen.tsx` with the nRF52840 BLE GATT client once firmware finalises §17.3.
2. Replace `generateAskResponse()` in `src/lib/domain.ts` with a backend LLM proxy that passes **processed summaries + quality flags + safety guardrails** (keeping escalation rules server-side and client-side).
3. Have your Ayurvedic practitioner advisor review all content tagged `Draft · Pending practitioner review`, confirm the 60% Prakriti threshold, and refine referral triggers.
