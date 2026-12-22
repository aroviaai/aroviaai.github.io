import React, { useState } from 'react';
import { Bluetooth, Check, ChevronRight, ShieldCheck } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { AroviaMark, AroviaWordmark, PrakritiBar, ToggleSwitch } from '../components/ui/Primitives';
import { DEV_MODE } from '../lib/devMode';

const PRIMERS = [
  {
    code: 'E01',
    title: 'What is a dosha?',
    body: 'Vata, Pitta, and Kapha describe everyday patterns of movement, heat, and steadiness. Everyone carries all three—no wrist sensor directly measures them.',
  },
  {
    code: 'E02',
    title: 'Prakriti vs Vikriti',
    body: 'Prakriti is your baseline constitution from a questionnaire. Vikriti is how your recent week shifts. Arovia always keeps them separate.',
  },
  {
    code: 'E04',
    title: 'Honest V1 boundaries',
    body: 'Your band tracks pulse (quality-gated), motion, strap contact, skin temperature, and vented air. No core temp, no fever claim, and no stress/EDA sensor in V1.',
  },
];

export const OnboardingScreen: React.FC<{ initialStep?: number }> = ({ initialStep = 0 }) => {
  const { state, completeOnboarding, navigate } = useArovia();
  const [step, setStep] = useState(initialStep);
  const [primerIdx, setPrimerIdx] = useState(0);
  const [name, setName] = useState(state.user.name);
  const [city, setCity] = useState(state.user.city);
  const [consentData, setConsentData] = useState(true);
  const [consentChat, setConsentChat] = useState(true);
  const [locOptIn, setLocOptIn] = useState(false);
  const [notifOptIn, setNotifOptIn] = useState(true);
  const [pairingState, setPairingState] = useState<'idle' | 'scanning' | 'paired'>('idle');

  const finishOnboarding = () =>
    completeOnboarding(name, city, {
      data: consentData,
      chat: consentChat,
      location: locOptIn,
      notifications: notifOptIn,
    });

  const startBleScan = () => {
    setPairingState('scanning');
    window.setTimeout(() => setPairingState('paired'), 1200);
  };

  return (
    <div className="flex flex-col h-full px-5 pt-6 pb-8 justify-between animate-fade-in overflow-y-auto scroll-clean">
      {/* Progress dots */}
      <div className="flex items-center justify-between shrink-0 mb-4">
        <div className="flex items-center gap-1.5">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <span
              key={i}
              className="h-1.5 rounded-full transition-all"
              style={{
                width: i === step ? 22 : 6,
                background: i <= step ? 'var(--brand-sage)' : 'var(--dash-off)',
              }}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={finishOnboarding}
          className="text-[12px] font-semibold bg-transparent border-0 cursor-pointer"
          style={{ color: 'var(--text-muted)' }}
        >
          Skip to app
        </button>
      </div>

      {/* Step 0: S01 Welcome */}
      {step === 0 && (
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-6">
          <div
            className="w-24 h-24 rounded-[28px] flex items-center justify-center"
            style={{ background: 'var(--surface)', border: '1px solid var(--border-accent)', boxShadow: 'var(--ask-glow)' }}
          >
            <AroviaMark size={52} />
          </div>
          <AroviaWordmark height={32} />
          <p className="text-[16px] leading-relaxed max-w-[290px] m-0" style={{ color: 'var(--text-secondary)' }}>
            Measurable signals, personal context, and responsible Ayurvedic wellness insights.
          </p>
          <div className="card-surface p-3.5 text-muted-arovia max-w-[300px]">
            Wellness guidance only — never medical diagnosis, fever detection, or direct dosha measurement.
          </div>
        </div>
      )}

      {/* Step 1: S02 Primer cards */}
      {step === 1 && (
        <div className="flex-1 flex flex-col justify-center gap-4">
          <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
            Primer · {PRIMERS[primerIdx].code} ({primerIdx + 1}/3)
          </span>
          <div className="card-accent p-6 flex flex-col gap-3 min-h-[220px] justify-center">
            <h2 className="text-[24px] font-bold m-0">{PRIMERS[primerIdx].title}</h2>
            <p className="text-[15px] leading-relaxed m-0" style={{ color: 'var(--text-secondary)' }}>
              {PRIMERS[primerIdx].body}
            </p>
          </div>
          <div className="flex gap-2 justify-center">
            {PRIMERS.map((p, i) => (
              <button
                key={p.code}
                type="button"
                onClick={() => setPrimerIdx(i)}
                className="px-3 py-1.5 rounded-full text-[12px] font-semibold border-0 cursor-pointer"
                style={{
                  background: primerIdx === i ? 'var(--brand-deep)' : 'var(--surface-inset)',
                  color: primerIdx === i ? '#F3EDE3' : 'var(--text-muted)',
                }}
              >
                {p.code}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 2: S03 Account & consent */}
      {step === 2 && (
        <div className="flex-1 flex flex-col gap-3.5 justify-center">
          <div className="flex items-center gap-2">
            <ShieldCheck size={20} style={{ color: 'var(--brand-sage)' }} />
            <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
              Account &amp; Consent (DPDP Act)
            </span>
          </div>
          <h2 className="text-[22px] font-bold m-0">Your data stays under your control.</h2>
          <div className="card-surface p-4 flex flex-col gap-2.5">
            <label className="label-caps" htmlFor="ob-name">First name</label>
            <input
              id="ob-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="card-inset p-3 text-[14px] border outline-none"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
            <label className="label-caps" htmlFor="ob-city">City (for seasonal context)</label>
            <input
              id="ob-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="card-inset p-3 text-[14px] border outline-none"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
          </div>
          <div className="card-surface px-4 py-1">
            <div className="py-3 flex items-center justify-between gap-3">
              <div>
                <div className="text-[13.5px] font-semibold">Wellness data processing (v1.0)</div>
                <div className="text-muted-arovia">Required for summaries &amp; trends</div>
              </div>
              <ToggleSwitch checked={consentData} onChange={() => setConsentData((v) => !v)} ariaLabel="Wellness data processing" />
            </div>
            <div className="py-3 flex items-center justify-between gap-3" style={{ borderTop: '1px solid var(--border)' }}>
              <div>
                <div className="text-[13.5px] font-semibold">Arovia Ask context (v1.0)</div>
                <div className="text-muted-arovia">Share processed summaries with Ask</div>
              </div>
              <ToggleSwitch checked={consentChat} onChange={() => setConsentChat((v) => !v)} ariaLabel="Ask context" />
            </div>
          </div>
        </div>
      )}

      {/* Step 3: S04/S05 Prakriti preview */}
      {step === 3 && (
        <div className="flex-1 flex flex-col gap-4 justify-center">
          <span className="label-caps" style={{ color: 'var(--brand-sand)' }}>
            S04 / S05 · Constitution
          </span>
          <h2 className="text-[22px] font-bold m-0">Start with your baseline Prakriti.</h2>
          <div className="card-surface p-4 flex flex-col gap-3">
            <div className="text-[18px] font-bold">{state.prakriti.typeLabel}</div>
            <PrakritiBar vata={state.prakriti.vata} pitta={state.prakriti.pitta} kapha={state.prakriti.kapha} />
            <div className="text-muted-arovia">
              Keep this existing result from {state.prakriti.takenLabel}, or launch the 12-question Prakriti assessment.
            </div>
          </div>
          <button
            type="button"
            className="btn-outline-sage w-full"
            onClick={() => {
              finishOnboarding();
              navigate({ name: 'prakriti_quiz' });
            }}
          >
            Take Prakriti questionnaire now
          </button>
        </div>
      )}

      {/* Step 4: S06 Band Pairing */}
      {step === 4 && (
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-4">
          <div
            className="w-24 h-24 rounded-full flex items-center justify-center border-2"
            style={{
              borderColor: pairingState === 'paired' ? 'var(--brand-sage)' : 'var(--border)',
              background: pairingState === 'paired' ? 'var(--brand-green-bg)' : 'var(--surface)',
              color: pairingState === 'paired' ? 'var(--brand-sage)' : 'var(--text-primary)',
            }}
          >
            {pairingState === 'paired' ? <Check size={38} /> : <Bluetooth size={34} className={pairingState === 'scanning' ? 'animate-pulse' : ''} />}
          </div>
          <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>S06 · Band pairing (BLE)</span>
          <h2 className="text-[22px] font-bold m-0">
            {pairingState === 'paired'
              ? 'Arovia Band connected'
              : pairingState === 'scanning'
              ? 'Scanning for nRF52840…'
              : 'Pair your screenless band'}
          </h2>
          <p className="text-muted-arovia max-w-[280px] m-0">
            Keep the band close to your phone. Sync uses UTC time alignment and sequence-numbered flash packets.
          </p>
          {pairingState !== 'paired' && (
            <button type="button" onClick={startBleScan} className="btn-outline-sage">
              {pairingState === 'scanning' ? 'Discovering…' : 'Scan & Pair Arovia Band'}
            </button>
          )}
        </div>
      )}

      {/* Step 5: S07/S08 Fit + Permissions */}
      {step === 5 && (
        <div className="flex-1 flex flex-col gap-3.5 justify-center">
          <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>S07 / S08 · Fit &amp; Permissions</span>
          <h2 className="text-[22px] font-bold m-0">Snug fit &amp; optional permissions.</h2>
          <div className="card-surface p-4 text-muted-arovia">
            Wear one finger-width above your wrist bone so optical pulse (PPG) and TMP119 skin temperature read cleanly.
          </div>
          <div className="card-surface px-4 py-1">
            <div className="py-3 flex items-center justify-between gap-3">
              <div>
                <div className="text-[14px] font-semibold">Notifications</div>
                <div className="text-muted-arovia">Weekly check-in &amp; sync nudges</div>
              </div>
              <ToggleSwitch checked={notifOptIn} onChange={() => setNotifOptIn((v) => !v)} ariaLabel="Notifications" />
            </div>
            <div className="py-3 flex items-center justify-between gap-3" style={{ borderTop: '1px solid var(--border)' }}>
              <div>
                <div className="text-[14px] font-semibold">Location tagging (optional)</div>
                <div className="text-muted-arovia">Off by default; never used in ΔT</div>
              </div>
              <ToggleSwitch checked={locOptIn} onChange={() => setLocOptIn((v) => !v)} ariaLabel="Optional location" />
            </div>
          </div>
        </div>
      )}

      {/* Step 6: S09 Baseline intro */}
      {step === 6 && (
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-4">
          <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>S09 · Baseline intro</span>
          <h2 className="text-[26px] font-bold m-0 leading-tight">First 10 days: learning your normal.</h2>
          <p className="text-[15px] leading-relaxed max-w-[290px] m-0" style={{ color: 'var(--text-secondary)' }}>
            Arovia builds a personal shaded range for your resting pulse, HRV trend, movement, and skin-vs-air ΔT before turning on comparisons.
          </p>
          <div className="card-accent p-4 text-muted-arovia max-w-[300px]">
            {DEV_MODE
              ? 'You can switch between Normal Week, Day 4/10 Baseline Building, Loose Strap, and 6 more scenarios inside Privacy & Data or the Demo Drawer.'
              : 'Wear your band consistently for the first 10 days to build calm, personal baselines tailored to your routine.'}
          </div>
        </div>
      )}

      {/* Bottom CTA */}
      <div className="flex gap-2 pt-4 shrink-0">
        {step > 0 && (
          <button
            type="button"
            className="btn-outline-sage px-5"
            style={{ borderColor: 'var(--border)' }}
            onClick={() => setStep((s) => s - 1)}
          >
            Back
          </button>
        )}
        <button
          type="button"
          disabled={step === 2 && !consentData}
          onClick={() => {
            if (step === 1 && primerIdx < PRIMERS.length - 1) {
              setPrimerIdx((i) => i + 1);
            } else if (step < 6) {
              setStep((s) => s + 1);
            } else {
              finishOnboarding();
            }
          }}
          className="btn-primary-sage flex-1"
        >
          {step === 6 ? 'Enter Today' : step === 1 && primerIdx < 2 ? 'Next card' : 'Continue'}
          <ChevronRight size={17} />
        </button>
      </div>
    </div>
  );
};
