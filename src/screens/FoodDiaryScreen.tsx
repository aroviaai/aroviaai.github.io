import React, { useRef, useState } from 'react';
import { Camera, Droplets, Plus, Trash2 } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { ScreenHeader, ToggleSwitch } from '../components/ui/Primitives';
import type { FoodLogEntry, TasteTag } from '../types/arovia';

const MEAL_PRESETS: Array<Omit<FoodLogEntry, 'id' | 'dateKey' | 'time'>> = [
  { mealType: 'dinner', description: 'Warm moong khichdi with ghee & jeera', heaviness: 'light', tastes: ['sweet', 'astringent'], spicy: 1, oily: 2, dairy: true, caffeine: false, highSugar: false, alcohol: false },
  { mealType: 'breakfast', description: 'Poha with peanuts, lemon & ginger tea', heaviness: 'balanced', tastes: ['sour', 'salty', 'pungent'], spicy: 2, oily: 2, dairy: false, caffeine: true, highSugar: false, alcohol: false },
  { mealType: 'lunch', description: 'Curd rice with pomegranate & curry leaves', heaviness: 'balanced', tastes: ['sweet', 'sour', 'astringent'], spicy: 1, oily: 1, dairy: true, caffeine: false, highSugar: false, alcohol: false },
  { mealType: 'snack', description: 'Spiced buttermilk (chaas) & soaked almonds', heaviness: 'light', tastes: ['sour', 'salty', 'sweet'], spicy: 1, oily: 1, dairy: true, caffeine: false, highSugar: false, alcohol: false },
];

const TASTES: { id: TasteTag; label: string; note: string }[] = [
  { id: 'sweet', label: 'Sweet', note: 'Madhura' },
  { id: 'sour', label: 'Sour', note: 'Amla' },
  { id: 'salty', label: 'Salty', note: 'Lavana' },
  { id: 'pungent', label: 'Pungent', note: 'Katu' },
  { id: 'bitter', label: 'Bitter', note: 'Tikta' },
  { id: 'astringent', label: 'Astringent', note: 'Kashaya' },
];

export const FoodDiaryScreen: React.FC = () => {
  const { state, addFoodLog, removeFoodLog, logHydration, goBack, showToast } = useArovia();
  const [composerOpen, setComposerOpen] = useState(false);

  const [mealType, setMealType] = useState<FoodLogEntry['mealType']>('dinner');
  const [time, setTime] = useState('19:30');
  const [description, setDescription] = useState('');
  const [heaviness, setHeaviness] = useState<FoodLogEntry['heaviness']>('light');
  const [tastes, setTastes] = useState<TasteTag[]>(['sweet', 'astringent']);
  const [spicy, setSpicy] = useState(2);
  const [oily, setOily] = useState(2);
  const [dairy, setDairy] = useState(false);
  const [caffeine, setCaffeine] = useState(false);
  const [highSugar, setHighSugar] = useState(false);
  const [alcohol, setAlcohol] = useState(false);
  const [photoAttached, setPhotoAttached] = useState(false);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const todayMeals = state.foodLogs.filter((f) => f.dateKey === '2026-12-19');
  const tasteCounts = TASTES.map((t) => ({
    ...t,
    count: todayMeals.filter((m) => m.tastes.includes(t.id)).length,
  })).filter((t) => t.count > 0);

  const toggleTaste = (id: TasteTag) => {
    setTastes((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;
    addFoodLog({
      mealType,
      time,
      description: description.trim(),
      hasPhotoPreview: photoAttached,
      heaviness,
      tastes,
      spicy,
      oily,
      dairy,
      caffeine,
      highSugar,
      alcohol,
    });
    setDescription('');
    setPhotoAttached(false);
    setPhotoDataUrl(null);
    setComposerOpen(false);
  };

  const handlePhotoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
        setPhotoAttached(true);
        if (!description) setDescription(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
        showToast('Meal photo attached locally (AI recognition V1.5)');
      }
    };
    reader.readAsDataURL(file);
  };

  const hydrationPct = Math.min(100, Math.round((state.hydrationMl / 2500) * 100));

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader
        title="Food & Nutrition"
        onBack={goBack}
        rightAction={
          <button
            type="button"
            aria-label="Log meal"
            onClick={() => setComposerOpen((v) => !v)}
            className="w-10 h-10 rounded-full flex items-center justify-center border-0 cursor-pointer"
            style={{ background: 'var(--brand-deep)', color: '#F3EDE3' }}
          >
            <Plus size={19} />
          </button>
        }
      />

      {/* Hydration Bar */}
      <div className="card-surface p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
            >
              <Droplets size={18} />
            </span>
            <div>
              <div className="text-[14px] font-bold tabular-nums">
                {(state.hydrationMl / 1000).toFixed(2)} L <span className="font-normal text-muted-arovia">/ 2.5 L anchor</span>
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Manual log · ordinary water is never a dosha trigger</div>
            </div>
          </div>
          <button type="button" onClick={() => logHydration(250)} className="btn-outline-sage px-3 py-1.5 min-h-[34px] shrink-0">
            +250 ml
          </button>
        </div>
        <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--track)' }}>
          <div className="h-full rounded-full transition-all duration-300" style={{ width: `${hydrationPct}%`, background: 'var(--brand-sage-soft)' }} />
        </div>
      </div>

      {/* Ayurvedic 6-Taste Summary */}
      <div className="card-accent p-4 flex flex-col gap-2">
        <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
          Six-taste (Shad Rasa) summary
        </span>
        <div className="flex flex-wrap gap-1.5">
          {tasteCounts.length > 0 ? (
            tasteCounts.map((t) => (
              <span
                key={t.id}
                className="px-2.5 py-1 rounded-full text-[12px] font-semibold"
                style={{ background: 'var(--surface-solid)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
              >
                {t.label} ×{t.count}
              </span>
            ))
          ) : (
            <span className="text-muted-arovia">Log a meal to see tastes represented today.</span>
          )}
        </div>
        <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          Qualitative Ayurvedic lens — not calories or medical diet prescription.
        </div>
      </div>

      {/* Quick-add Indian Meal Presets */}
      <div className="flex flex-col gap-1.5">
        <span className="label-caps px-1" style={{ color: 'var(--text-muted)' }}>Quick-add presets</span>
        <div className="flex gap-1.5 overflow-x-auto scroll-clean pb-0.5">
          {MEAL_PRESETS.map((preset) => (
            <button
              key={preset.description}
              type="button"
              onClick={() =>
                addFoodLog({
                  ...preset,
                  time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }),
                })
              }
              className="card-surface px-3 py-2 rounded-full text-[11.5px] font-semibold whitespace-nowrap border cursor-pointer shrink-0"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            >
              + {preset.description.split(' with ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Add Meal Form */}
      {composerOpen && (
        <form onSubmit={handleSave} className="card-surface p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>Log Meal</span>
            <input ref={fileRef} type="file" accept="image/*" onChange={handlePhotoPick} className="hidden" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="btn-outline-sage px-3 py-1 min-h-[32px] text-[11.5px]"
            >
              <Camera size={13} />
              {photoAttached ? 'Change photo' : 'Add photo'}
            </button>
          </div>
          {photoDataUrl && (
            <img src={photoDataUrl} alt="Meal preview" className="w-full h-[120px] object-cover rounded-xl" />
          )}

          <div className="grid grid-cols-4 gap-1.5">
            {(['breakfast', 'lunch', 'dinner', 'snack'] as FoodLogEntry['mealType'][]).map((mt) => (
              <button
                key={mt}
                type="button"
                onClick={() => setMealType(mt)}
                className="py-1.5 rounded-lg text-[11.5px] font-semibold capitalize border cursor-pointer"
                style={{
                  background: mealType === mt ? 'var(--brand-deep)' : 'var(--surface-inset)',
                  borderColor: 'transparent',
                  color: mealType === mt ? '#F3EDE3' : 'var(--text-primary)',
                }}
              >
                {mt}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What did you eat?"
              className="card-inset px-3 h-11 flex-1 text-[13.5px] border outline-none"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="card-inset px-2 h-11 text-[12.5px] border outline-none tabular-nums"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold">Meal feel</span>
            <div className="grid grid-cols-3 gap-2">
              {(['light', 'balanced', 'heavy'] as FoodLogEntry['heaviness'][]).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHeaviness(h)}
                  className="py-1.5 rounded-lg text-[12px] font-semibold capitalize border cursor-pointer"
                  style={{
                    background: heaviness === h ? 'var(--brand-amber-bg)' : 'var(--surface-inset)',
                    borderColor: heaviness === h ? 'var(--brand-sand)' : 'transparent',
                    color: 'var(--text-primary)',
                  }}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold">Tastes present</span>
            <div className="flex flex-wrap gap-1.5">
              {TASTES.map((t) => {
                const active = tastes.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleTaste(t.id)}
                    className="px-2.5 py-1 rounded-full text-[11.5px] font-semibold border cursor-pointer"
                    style={{
                      background: active ? 'var(--brand-green-bg)' : 'var(--surface-inset)',
                      borderColor: active ? 'var(--brand-sage-soft)' : 'transparent',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-[12px]">
            <label className="flex flex-col gap-1 font-semibold">
              Spicy: {spicy}/5
              <input type="range" min={1} max={5} value={spicy} onChange={(e) => setSpicy(Number(e.target.value))} className="accent-[#6FA287]" />
            </label>
            <label className="flex flex-col gap-1 font-semibold">
              Oily: {oily}/5
              <input type="range" min={1} max={5} value={oily} onChange={(e) => setOily(Number(e.target.value))} className="accent-[#6FA287]" />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 pt-1 text-[12.5px]">
            <div className="flex items-center justify-between">
              <span>Dairy</span>
              <ToggleSwitch checked={dairy} onChange={() => setDairy((v) => !v)} ariaLabel="Dairy" />
            </div>
            <div className="flex items-center justify-between">
              <span>Caffeine</span>
              <ToggleSwitch checked={caffeine} onChange={() => setCaffeine((v) => !v)} ariaLabel="Caffeine" />
            </div>
            <div className="flex items-center justify-between">
              <span>High sugar</span>
              <ToggleSwitch checked={highSugar} onChange={() => setHighSugar((v) => !v)} ariaLabel="High sugar" />
            </div>
            <div className="flex items-center justify-between">
              <span>Alcohol</span>
              <ToggleSwitch checked={alcohol} onChange={() => setAlcohol((v) => !v)} ariaLabel="Alcohol" />
            </div>
          </div>

          <button type="submit" className="btn-primary-sage w-full">
            Save meal entry
          </button>
        </form>
      )}

      {/* Logged Meals List */}
      <div className="label-caps px-1">Today’s food diary ({todayMeals.length})</div>
      <div className="flex flex-col gap-2.5">
        {todayMeals.map((m) => (
          <div key={m.id} className="card-surface p-4 flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="label-caps" style={{ color: 'var(--brand-sage)' }}>
                  {m.mealType} · {m.time}
                </div>
                <div className="text-[14.5px] font-semibold mt-0.5">{m.description}</div>
              </div>
              <button
                type="button"
                aria-label="Delete meal"
                onClick={() => removeFoodLog(m.id)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-transparent border-0 cursor-pointer shrink-0"
                style={{ color: 'var(--text-muted)' }}
              >
                <Trash2 size={15} />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <span className="px-2 py-0.5 rounded-full capitalize" style={{ background: 'var(--surface-inset)' }}>
                {m.heaviness}
              </span>
              <span className="px-2 py-0.5 rounded-full" style={{ background: 'var(--surface-inset)' }}>
                Spicy {m.spicy}/5
              </span>
              {m.dairy && <span className="px-2 py-0.5 rounded-full" style={{ background: 'var(--brand-amber-bg)' }}>Dairy</span>}
              {m.caffeine && <span className="px-2 py-0.5 rounded-full" style={{ background: 'var(--brand-amber-bg)' }}>Caffeine</span>}
              {m.highSugar && <span className="px-2 py-0.5 rounded-full" style={{ background: 'var(--brand-pitta-bg)' }}>High sugar</span>}
              {m.alcohol && <span className="px-2 py-0.5 rounded-full" style={{ background: 'var(--brand-pitta-bg)' }}>Alcohol</span>}
              {m.hasPhotoPreview && <span className="px-2 py-0.5 rounded-full" style={{ background: 'var(--brand-green-bg)' }}>Photo draft</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
