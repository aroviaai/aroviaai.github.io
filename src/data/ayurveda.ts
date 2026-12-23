// Rich Classical Ayurvedic Reference Data (Draft · Pending practitioner review)
// Kept strictly as interpretive wellness guidance — never diagnostic or medical treatment claims.

import type { DoshaKey } from '../types/arovia';

export interface DoshaClockWindow {
  id: string;
  startHour: number;
  endHour: number;
  label: string;
  dosha: DoshaKey;
  phase: 'morning' | 'midday' | 'afternoon' | 'evening' | 'night' | 'predawn';
  headline: string;
  description: string;
  bestFor: string[];
  avoid: string[];
  colorVar: string;
}

export const DOSHA_CLOCK_WINDOWS: DoshaClockWindow[] = [
  {
    id: 'kapha-am',
    startHour: 6,
    endHour: 10,
    label: '6–10 AM',
    dosha: 'kapha',
    phase: 'morning',
    headline: 'Morning Kapha · Grounding & Strength',
    description: 'Earth and water qualities settle softly. Brisk movement and a light warm breakfast counteract lingering heaviness.',
    bestFor: ['Wake near sunrise', 'Brisk walk or yoga flow', 'Light warm breakfast', 'Tongue scraping & warm water'],
    avoid: ['Sleeping past 7–8 AM', 'Heavy cold/sweet breakfasts'],
    colorVar: 'var(--dosha-kapha)',
  },
  {
    id: 'pitta-am',
    startHour: 10,
    endHour: 14,
    label: '10 AM–2 PM',
    dosha: 'pitta',
    phase: 'midday',
    headline: 'Midday Pitta · Peak Agni & Focus',
    description: 'Digestive fire (Agni) is traditionally considered strongest near solar noon—ideal for your main nourishing meal and sharp work.',
    bestFor: ['Main balanced meal of the day', 'Deep analytical work', 'Brief 10-min post-lunch stroll'],
    avoid: ['Skipping lunch', 'Over-scheduling in intense heat'],
    colorVar: 'var(--dosha-pitta)',
  },
  {
    id: 'vata-pm',
    startHour: 14,
    endHour: 18,
    label: '2–6 PM',
    dosha: 'vata',
    phase: 'afternoon',
    headline: 'Afternoon Vata · Creativity & Rhythm',
    description: 'Air and ether foster ideation and movement, yet can tilt toward scattered energy or afternoon fatigue if ungrounded.',
    bestFor: ['Creative brainstorming', 'Hydration + warm herbal tea', '3-min Nadi Shodhana exhale reset'],
    avoid: ['Late heavy caffeine', 'Back-to-back rushed multitasking'],
    colorVar: 'var(--dosha-vata)',
  },
  {
    id: 'kapha-pm',
    startHour: 18,
    endHour: 22,
    label: '6–10 PM',
    dosha: 'kapha',
    phase: 'evening',
    headline: 'Evening Kapha · Wind-Down & Calm',
    description: 'Natural heaviness returns to prepare the nervous system for rest. Light early dinner and dimmer lights support easier sleep onset.',
    bestFor: ['Light warm dinner before 8 PM', 'Gentle stretching or Bhramari', 'Screens dim 30 min pre-bed'],
    avoid: ['Heavy late dinners', 'High-intensity late workouts'],
    colorVar: 'var(--dosha-kapha)',
  },
  {
    id: 'pitta-pm',
    startHour: 22,
    endHour: 2,
    label: '10 PM–2 AM',
    dosha: 'pitta',
    phase: 'night',
    headline: 'Night Pitta · Internal Restoration',
    description: 'Traditionally linked with overnight tissue maintenance and mental processing. Sleeping before 10:30 PM prevents a restless "second wind."',
    bestFor: ['Asleep by 10–10:30 PM', 'Cool, quiet, dark room'],
    avoid: ['Midnight snacking', 'Bright screens & heated debates'],
    colorVar: 'var(--dosha-pitta)',
  },
  {
    id: 'vata-am',
    startHour: 2,
    endHour: 6,
    label: '2–6 AM',
    dosha: 'vata',
    phase: 'predawn',
    headline: 'Pre-Dawn Vata · Brahma Muhurta',
    description: 'Subtle, light, and clear window before sunrise—ideal for gentle awakening, quiet reflection, and natural morning regularity.',
    bestFor: ['Calm awakening before sunrise', 'Quiet breathwork or stillness', 'Glass of warm water'],
    avoid: ['Scrolling phone immediately on waking'],
    colorVar: 'var(--dosha-vata)',
  },
];

export function getActiveClockWindow(hour: number): DoshaClockWindow {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 6 && h < 10) return DOSHA_CLOCK_WINDOWS[0];
  if (h >= 10 && h < 14) return DOSHA_CLOCK_WINDOWS[1];
  if (h >= 14 && h < 18) return DOSHA_CLOCK_WINDOWS[2];
  if (h >= 18 && h < 22) return DOSHA_CLOCK_WINDOWS[3];
  if (h >= 22 || h < 2) return DOSHA_CLOCK_WINDOWS[4];
  return DOSHA_CLOCK_WINDOWS[5];
}

export function formatClockTime12h(minuteOfDay: number): string {
  const clamped = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  const h24 = Math.floor(clamped / 60);
  const m = clamped % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatRemainingDuration(mins: number): string {
  const m = Math.max(0, Math.round(mins));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h === 0) return `${r}m`;
  if (r === 0) return `${h}h`;
  return `${h}h ${r}m`;
}

export function getClockWindowProgress(minuteOfDay: number): {
  window: DoshaClockWindow;
  nextWindow: DoshaClockWindow;
  elapsedMin: number;
  remainingMin: number;
  progressPct: number;
  nextStartLabel: string;
} {
  const clamped = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  const hour = Math.floor(clamped / 60);
  const win = getActiveClockWindow(hour);
  const idx = DOSHA_CLOCK_WINDOWS.findIndex((w) => w.id === win.id);
  const nextWindow = DOSHA_CLOCK_WINDOWS[(idx + 1) % DOSHA_CLOCK_WINDOWS.length];
  const startMin = win.startHour * 60;
  const elapsedMin = (clamped - startMin + 1440) % 1440;
  const remainingMin = Math.max(0, 240 - elapsedMin);
  const progressPct = Math.min(100, Math.max(0, Math.round((elapsedMin / 240) * 100)));
  const nextStartLabel = formatClockTime12h(nextWindow.startHour * 60).replace(':00 ', ' ');
  return { window: win, nextWindow, elapsedMin, remainingMin, progressPct, nextStartLabel };
}

export type AgniStateKey = 'sama' | 'vishama' | 'tikshna' | 'manda';

export interface AgniProfile {
  key: AgniStateKey;
  title: string;
  sanskrit: string;
  doshaLink: DoshaKey | 'balanced';
  summary: string;
  signs: string[];
  culinaryTips: string[];
  colorVar: string;
}

export const AGNI_PROFILES: Record<AgniStateKey, AgniProfile> = {
  sama: {
    key: 'sama',
    title: 'Sama Agni (Balanced)',
    sanskrit: 'सम अग्नि',
    doshaLink: 'balanced',
    summary: 'Steady appetite, comfortable digestion, and clear light energy after meals.',
    signs: ['Hungry around regular mealtimes', 'No bloating, burning, or sluggishness', 'Consistent morning regularity'],
    culinaryTips: ['Keep steady meal timing', 'Favor seasonal whole foods', 'Sip warm water with meals'],
    colorVar: 'var(--brand-sage)',
  },
  vishama: {
    key: 'vishama',
    title: 'Vishama Agni (Irregular)',
    sanskrit: 'विषम अग्नि',
    doshaLink: 'vata',
    summary: 'Variable digestive fire linked with Vata—hunger fluctuates and gas or bloating may appear.',
    signs: ['Sometimes ravenous, sometimes no appetite', 'Dryness, bloating, or irregular bowels', 'Energy spikes then drops'],
    culinaryTips: ['Warm, cooked soups & khichdi', 'Pinch of cumin, ginger & hing', 'Avoid iced drinks & rushed meals'],
    colorVar: 'var(--dosha-vata)',
  },
  tikshna: {
    key: 'tikshna',
    title: 'Tikshna Agni (Sharp)',
    sanskrit: 'तीक्ष्ण अग्नि',
    doshaLink: 'pitta',
    summary: 'Intense, fast digestive fire linked with Pitta—sharp hunger, irritability when delayed, or acidity.',
    signs: ['Cranky if meals are late', 'Warmth, acidity, or loose stools', 'Strong thirst'],
    culinaryTips: ['Cooling foods: cucumber, fennel, coriander', 'Moderate fiery chili & fried foods', 'Eat calmly on time near midday'],
    colorVar: 'var(--dosha-pitta)',
  },
  manda: {
    key: 'manda',
    title: 'Manda Agni (Sluggish)',
    sanskrit: 'मन्द अग्नि',
    doshaLink: 'kapha',
    summary: 'Slow, heavy digestive fire linked with Kapha—feeling full for hours or drowsy after eating.',
    signs: ['Low appetite even at lunch', 'Heaviness or sleepiness post-meal', 'Thick tongue coating in morning'],
    culinaryTips: ['Lighter, warm spiced meals', 'Fresh ginger, black pepper & cinnamon', 'Short 15-min walk after lunch'],
    colorVar: 'var(--dosha-kapha)',
  },
};

export interface RituSeason {
  id: 'shishira' | 'vasanta' | 'grishma' | 'varsha' | 'sharad' | 'hemanta';
  name: string;
  sanskrit: string;
  months: string;
  dominantShift: string;
  focusDosha: DoshaKey;
  summary: string;
  favorTastes: string;
  ahara: string[];
  vihara: string[];
  ambientHint: string;
}

export const RITU_SEASONS: RituSeason[] = [
  {
    id: 'hemanta',
    name: 'Hemanta (Early Winter)',
    sanskrit: 'हेमन्त ऋतु',
    months: 'Mid Nov – Mid Jan',
    dominantShift: 'Cool & dry · Strong Agni · Vata needs warmth',
    focusDosha: 'vata',
    summary: 'Cooler air traditionally turns warmth inward so digestion strengthens. Favor warm nourishing meals, sesame oil self-massage (Abhyanga), and steady sleep.',
    favorTastes: 'Sweet · Sour · Salty',
    ahara: ['Warm moong dal & ghee', 'Ginger, cinnamon, black pepper', 'Soaked almonds, dates, warm soups'],
    vihara: ['Morning warm sesame Abhyanga', 'Steady sunlight exposure', 'Protect ears & neck from cold wind'],
    ambientHint: 'Ideal when SHT45 ambient drops below ~25°C',
  },
  {
    id: 'shishira',
    name: 'Shishira (Late Winter)',
    sanskrit: 'शिशिर ऋतु',
    months: 'Mid Jan – Mid Mar',
    dominantShift: 'Cold & crisp · Kapha begins accumulating',
    focusDosha: 'vata',
    summary: 'Peak cold dryness gives way toward spring accumulation. Stay warm, keep moving daily, and ease off very heavy sweets near late February.',
    favorTastes: 'Sweet · Sour · Salty (lightening late)',
    ahara: ['Cooked millet & warm stews', 'Turmeric & ginger herbal teas', 'Avoid icy cold beverages'],
    vihara: ['Vigorous morning warm-up', 'Consistent bedtime', 'Warm shower after exercise'],
    ambientHint: 'Watch for dry low-RH indoor heating',
  },
  {
    id: 'vasanta',
    name: 'Vasanta (Spring)',
    sanskrit: 'वसन्त ऋतु',
    months: 'Mid Mar – Mid May',
    dominantShift: 'Warming · Kapha liquefaction / aggravation',
    focusDosha: 'kapha',
    summary: 'Stored winter heaviness tends to thaw in spring. Lighter meals, brisk morning exercise, and warming aromatic spices keep clarity high.',
    favorTastes: 'Pungent · Bitter · Astringent',
    ahara: ['Light khichdi, leafy greens, barley', 'Raw honey in warm (never boiling) water', 'Limit heavy dairy & daytime naps'],
    vihara: ['Energizing morning walk / Surya Namaskar', 'Dry brushing (Garshana)', 'Skip afternoon naps'],
    ambientHint: 'Rising SHT45 warmth & mild humidity',
  },
  {
    id: 'grishma',
    name: 'Grishma (Summer)',
    sanskrit: 'ग्रीष्म ऋतु',
    months: 'Mid May – Mid Jul',
    dominantShift: 'Hot & dry · Peak heat · Pitta builds',
    focusDosha: 'pitta',
    summary: 'High heat calls for hydration, cooling botanicals, lighter afternoon pacing, and avoiding excess spicy or sour foods.',
    favorTastes: 'Sweet · Light · Hydrating',
    ahara: ['Cucumber, coconut water, sweet melons', 'Mint, fennel & coriander infusions', 'Smaller easy-to-digest dinners'],
    vihara: ['Exercise early morning before 8 AM', 'Shade during midday sun', 'Sheetali cooling breath'],
    ambientHint: 'Expect SHT45 > 32°C & low ΔT outdoors',
  },
  {
    id: 'varsha',
    name: 'Varsha (Monsoon)',
    sanskrit: 'वर्षा ऋतु',
    months: 'Mid Jul – Mid Sep',
    dominantShift: 'Damp & humid · Vata aggravation · Softer Agni',
    focusDosha: 'vata',
    summary: 'Cloudy humidity traditionally softens Agni and unsettles Vata. Favor freshly cooked, lightly spiced warm food and boiled/filtered water.',
    favorTastes: 'Sour · Salty · Lightly Sweet',
    ahara: ['Freshly cooked warm soups & rice', 'Ajwain, cumin & ginger', 'Avoid raw cold salads late at night'],
    vihara: ['Keep feet dry & warm', 'Indoor yoga & Bhramari', 'Consistent sleep rhythm'],
    ambientHint: 'High SHT45 RH (>70% humidity)',
  },
  {
    id: 'sharad',
    name: 'Sharad (Autumn)',
    sanskrit: 'शरद ऋतु',
    months: 'Mid Sep – Mid Nov',
    dominantShift: 'Clear post-rain sun · Pitta peak',
    focusDosha: 'pitta',
    summary: 'Bright post-monsoon warmth can bring residual heat to the surface. Favor calming bitter/sweet foods, unhurried pace, and cool evening air.',
    favorTastes: 'Sweet · Bitter · Astringent',
    ahara: ['Bottle gourd (lauki), leafy greens, rice', 'Amla, soaked raisins, fennel tea', 'Minimize deep-fried & fiery chilies'],
    vihara: ['Evening moonlight strolls', 'Calm pace around deadlines', 'Sheetali or Nadi Shodhana'],
    ambientHint: 'Sharp swings between midday sun & cool nights',
  },
];

export function detectCurrentRitu(monthZeroIndexed = new Date().getMonth(), latitude?: number | null): RituSeason {
  // Flip by 6 months for Southern Hemisphere locations so Ritucharya aligns with local climate
  const m =
    typeof latitude === 'number' && Number.isFinite(latitude) && latitude < 0
      ? (monthZeroIndexed + 6) % 12
      : ((monthZeroIndexed % 12) + 12) % 12;
  if (m === 11 || m === 0) return RITU_SEASONS[0]; // Hemanta
  if (m === 1 || m === 2) return RITU_SEASONS[1]; // Shishira
  if (m === 3 || m === 4) return RITU_SEASONS[2]; // Vasanta
  if (m === 5 || m === 6) return RITU_SEASONS[3]; // Grishma
  if (m === 7 || m === 8) return RITU_SEASONS[4]; // Varsha
  return RITU_SEASONS[5]; // Sharad
}

export interface TasteDoshaRow {
  taste: string;
  sanskrit: string;
  elements: string;
  vata: '↓' | '↑' | '=';
  pitta: '↓' | '↑' | '=';
  kapha: '↓' | '↑' | '=';
  examples: string;
}

export const SHAD_RASA_MATRIX: TasteDoshaRow[] = [
  { taste: 'Sweet', sanskrit: 'Madhura', elements: 'Earth + Water', vata: '↓', pitta: '↓', kapha: '↑', examples: 'Rice, wheat, ghee, milk, dates' },
  { taste: 'Sour', sanskrit: 'Amla', elements: 'Earth + Fire', vata: '↓', pitta: '↑', kapha: '↑', examples: 'Lemon, curd, tamarind, amla' },
  { taste: 'Salty', sanskrit: 'Lavana', elements: 'Water + Fire', vata: '↓', pitta: '↑', kapha: '↑', examples: 'Rock salt (sendha), sea salt' },
  { taste: 'Pungent', sanskrit: 'Katu', elements: 'Fire + Air', vata: '↑', pitta: '↑', kapha: '↓', examples: 'Ginger, black pepper, chili, garlic' },
  { taste: 'Bitter', sanskrit: 'Tikta', elements: 'Air + Ether', vata: '↑', pitta: '↓', kapha: '↓', examples: 'Methi, karela, turmeric, neem' },
  { taste: 'Astringent', sanskrit: 'Kashaya', elements: 'Air + Earth', vata: '↑', pitta: '↓', kapha: '↓', examples: 'Moong dal, pomegranate, green tea' },
];

export interface AyurvedicKitchenItem {
  id: string;
  name: string;
  category: 'Spice' | 'Grain & Dal' | 'Produce' | 'Drink & Fat';
  vata: '↓' | '↑' | '=';
  pitta: '↓' | '↑' | '=';
  kapha: '↓' | '↑' | '=';
  note: string;
}

export const AYURVEDIC_KITCHEN_GUIDE: AyurvedicKitchenItem[] = [
  { id: 'k-ghee', name: 'Cow Ghee', category: 'Drink & Fat', vata: '↓', pitta: '↓', kapha: '=', note: 'Nourishing, supports Agni in small amounts (1–2 tsp).' },
  { id: 'k-moong', name: 'Split Moong Dal', category: 'Grain & Dal', vata: '=', pitta: '↓', kapha: '↓', note: 'Lightest, tridoshic-friendly dal for warm khichdi.' },
  { id: 'k-ginger', name: 'Fresh Ginger (Adrak)', category: 'Spice', vata: '↓', pitta: '=', kapha: '↓', note: 'Kindles sluggish Agni before meals with pinch of salt.' },
  { id: 'k-fennel', name: 'Fennel Seeds (Saunf)', category: 'Spice', vata: '↓', pitta: '↓', kapha: '↓', note: 'Gently cooling, calms bloating after dinner.' },
  { id: 'k-cumin', name: 'Cumin (Jeera)', category: 'Spice', vata: '↓', pitta: '=', kapha: '↓', note: 'Warm aromatic digestive aid in jeera water or tadka.' },
  { id: 'k-turmeric', name: 'Turmeric (Haldi)', category: 'Spice', vata: '=', pitta: '↓', kapha: '↓', note: 'Bitter-warming staple; pairs well with black pepper.' },
  { id: 'k-coriander', name: 'Coriander (Dhania)', category: 'Spice', vata: '↓', pitta: '↓', kapha: '↓', note: 'Soothing tridoshic seed infusion for warm days.' },
  { id: 'k-chaas', name: 'Spiced Buttermilk (Chaas)', category: 'Drink & Fat', vata: '↓', pitta: '=', kapha: '↓', note: 'Midday roasted-cumin buttermilk lighter than thick curd.' },
  { id: 'k-amla', name: 'Amla (Indian Gooseberry)', category: 'Produce', vata: '↓', pitta: '↓', kapha: '↓', note: 'Classic rasayana fruit carrying 5 of 6 tastes.' },
  { id: 'k-pom', name: 'Pomegranate', category: 'Produce', vata: '=', pitta: '↓', kapha: '↓', note: 'Sweet-astringent fruit cooling in warm seasons.' },
  { id: 'k-tulsi', name: 'Tulsi (Holy Basil)', category: 'Spice', vata: '↓', pitta: '=', kapha: '↓', note: 'Aromatic warm infusion for cool damp mornings.' },
  { id: 'k-millet', name: 'Warm Oats / Rice', category: 'Grain & Dal', vata: '↓', pitta: '↓', kapha: '=', note: 'Easy grounding base; add spices for Kapha balance.' },
  { id: 'k-chili', name: 'Hot Red Chili', category: 'Spice', vata: '=', pitta: '↑', kapha: '↓', note: 'Fiery heat—use sparingly if ΔT or acidity runs high.' },
  { id: 'k-cuc', name: 'Cucumber (Kheera)', category: 'Produce', vata: '↑', pitta: '↓', kapha: '=', note: 'Cooling hydration in Grishma/Sharad midday.' },
  { id: 'k-alm', name: 'Soaked Peeled Almonds', category: 'Produce', vata: '↓', pitta: '↓', kapha: '=', note: 'Grounding morning snack; soaking softens dryness.' },
  { id: 'k-lauki', name: 'Bottle Gourd (Lauki)', category: 'Produce', vata: '↓', pitta: '↓', kapha: '↓', note: 'Light, hydrating, calming evening vegetable.' },
];

export interface PranayamaTechnique {
  id: 'nadi_shodhana' | 'sheetali' | 'bhramari' | 'bhastrika';
  name: string;
  sanskrit: string;
  bestFor: string;
  doshaTarget: DoshaKey;
  inhaleSec: number;
  holdSec: number;
  exhaleSec: number;
  caution?: string;
  instruction: string;
}

export const PRANAYAMA_TECHNIQUES: PranayamaTechnique[] = [
  {
    id: 'nadi_shodhana',
    name: 'Nadi Shodhana',
    sanskrit: 'नाडी शोधन',
    bestFor: 'Steady mind & Vata calm',
    doshaTarget: 'vata',
    inhaleSec: 4,
    holdSec: 4,
    exhaleSec: 4,
    instruction: 'Close right nostril, inhale softly left; close left, exhale softly right. Alternate calmly.',
  },
  {
    id: 'sheetali',
    name: 'Sheetali Breath',
    sanskrit: 'शीतली प्राणायाम',
    bestFor: 'Cooling Pitta & warmth',
    doshaTarget: 'pitta',
    inhaleSec: 4,
    holdSec: 2,
    exhaleSec: 6,
    instruction: 'Inhale gently over curled tongue (or lightly parted teeth), hold briefly, exhale slowly through nose.',
  },
  {
    id: 'bhramari',
    name: 'Bhramari (Humming)',
    sanskrit: 'भ्रामरी प्राणायाम',
    bestFor: 'Evening unwind & restlessness',
    doshaTarget: 'vata',
    inhaleSec: 4,
    holdSec: 0,
    exhaleSec: 6,
    instruction: 'Inhale through nose, exhale with a soft gentle hum to lengthen exhale and settle before sleep.',
  },
  {
    id: 'bhastrika',
    name: 'Gentle Morning Flow',
    sanskrit: 'मृदु भस्त्रिका',
    bestFor: 'Awakening Kapha sluggishness',
    doshaTarget: 'kapha',
    inhaleSec: 2,
    holdSec: 0,
    exhaleSec: 2,
    caution: 'Keep gentle & skip if dizzy, pregnant, or managing uncontrolled blood pressure.',
    instruction: 'Rhythmic brisk belly inhales and exhales through nose in seated upright posture; stop immediately if lightheaded.',
  },
];

export const GUNA_PAIRS = [
  { id: 'g-dry', left: 'Dry (Ruksha)', right: 'Oily (Snigdha)', doshaHighLeft: 'Vata ↑', doshaHighRight: 'Kapha ↑', tipLeft: 'Add warm ghee, soups & Abhyanga.', tipRight: 'Favor lighter roasted spices & movement.' },
  { id: 'g-cold', left: 'Cold (Shita)', right: 'Hot (Ushna)', doshaHighLeft: 'Vata/Kapha ↑', doshaHighRight: 'Pitta ↑', tipLeft: 'Sip ginger tea, layer warmly, eat cooked meals.', tipRight: 'Use fennel, coriander, shade & Sheetali breath.' },
  { id: 'g-light', left: 'Light (Laghu)', right: 'Heavy (Guru)', doshaHighLeft: 'Vata ↑', doshaHighRight: 'Kapha ↑', tipLeft: 'Anchor with regular meals & warm grains.', tipRight: 'Enjoy crisp greens, warm spices & brisk walks.' },
  { id: 'g-mob', left: 'Mobile (Chala)', right: 'Static (Sthira)', doshaHighLeft: 'Vata ↑', doshaHighRight: 'Kapha ↑', tipLeft: 'Pause for 3-min breathing & fixed meal hours.', tipRight: 'Switch up route, music & dynamic yoga.' },
];

export const TONGUE_CHECK_OPTIONS = [
  { id: 'clear_pink', label: 'Clear, soft pink, moist', hint: 'Classic sign of balanced Agni', tone: 'sage' as const },
  { id: 'dry_cracked', label: 'Dry, pale, or fine lines', hint: 'Often linked with Vata dryness / low hydration', tone: 'sand' as const },
  { id: 'yellow_red', label: 'Reddish edges or yellowish tint', hint: 'Often linked with Pitta heat / spicy meals', tone: 'terracotta' as const },
  { id: 'thick_white', label: 'Thick white coating', hint: 'Traditionally noted with Kapha / sluggish Agni', tone: 'sand' as const },
];
