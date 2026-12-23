import { detectCurrentRitu, type RituSeason } from '../data/ayurveda';
import { formatTemp } from './domain';
import type { DoshaKey } from '../types/arovia';

export type WeatherIconKind =
  | 'sun'
  | 'moon'
  | 'cloud-sun'
  | 'cloud'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm';

export interface LiveWeatherSnapshot {
  city: string;
  region?: string;
  country?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  windKmh: number;
  highC: number | null;
  lowC: number | null;
  precipChancePct: number | null;
  weatherCode: number;
  conditionLabel: string;
  conditionIcon: WeatherIconKind;
  isDay: boolean;
  fetchedAt: string; // ISO string
  source: 'open-meteo-city' | 'open-meteo-gps';
}

export interface DynamicSeasonalNote {
  title: string;
  season: string;
  ritu: RituSeason;
  body: string;
  ambientSummary: string;
  suggestions: string[];
  weatherBadge: string;
  doshaFocus: DoshaKey;
  favorTastes: string;
  bandComparison: string | null;
  isLive: boolean;
  sourceLabel: string;
  locationLabel: string;
  hemisphereLabel: 'Northern Hemisphere' | 'Southern Hemisphere' | 'Hemisphere unknown';
  updatedLabel: string;
  tempC: number | null;
  feelsLikeC: number | null;
  humidity: number | null;
  highC: number | null;
  lowC: number | null;
  windKmh: number | null;
  precipChancePct: number | null;
  conditionIcon: WeatherIconKind;
  conditionLabel: string;
}

const WEATHER_CACHE_KEY = 'arovia_seasonal_weather_v1';
export const WEATHER_CACHE_TTL_MS = 30 * 60 * 1000;

export function describeWmoCode(
  code: number,
  isDay = true
): { label: string; icon: WeatherIconKind; isWet: boolean } {
  if (code === 0) return { label: isDay ? 'Clear sky' : 'Clear night', icon: isDay ? 'sun' : 'moon', isWet: false };
  if (code === 1) return { label: isDay ? 'Mostly clear' : 'Mostly clear', icon: isDay ? 'cloud-sun' : 'moon', isWet: false };
  if (code === 2) return { label: 'Partly cloudy', icon: isDay ? 'cloud-sun' : 'cloud', isWet: false };
  if (code === 3) return { label: 'Overcast', icon: 'cloud', isWet: false };
  if (code === 45 || code === 48) return { label: 'Misty / Foggy', icon: 'fog', isWet: false };
  if (code >= 51 && code <= 57) return { label: 'Light drizzle', icon: 'drizzle', isWet: true };
  if (code >= 61 && code <= 65) return { label: code === 65 ? 'Heavy rain' : 'Rain', icon: 'rain', isWet: true };
  if (code === 66 || code === 67) return { label: 'Freezing rain', icon: 'rain', isWet: true };
  if (code >= 71 && code <= 77) return { label: 'Snow', icon: 'snow', isWet: true };
  if (code >= 80 && code <= 82) return { label: 'Rain showers', icon: 'rain', isWet: true };
  if (code === 85 || code === 86) return { label: 'Snow showers', icon: 'snow', isWet: true };
  if (code >= 95 && code <= 99) return { label: 'Thunderstorm', icon: 'storm', isWet: true };
  return { label: 'Variable sky', icon: isDay ? 'cloud-sun' : 'cloud', isWet: false };
}

export function loadCachedWeather(expectedCity?: string): LiveWeatherSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LiveWeatherSnapshot;
    if (
      !parsed ||
      typeof parsed.tempC !== 'number' ||
      typeof parsed.latitude !== 'number' ||
      typeof parsed.fetchedAt !== 'string'
    ) {
      return null;
    }
    if (expectedCity && expectedCity.trim()) {
      const a = parsed.city.trim().toLowerCase();
      const b = expectedCity.trim().toLowerCase();
      if (a !== b && !a.includes(b) && !b.includes(a)) return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveCachedWeather(snapshot: LiveWeatherSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function isWeatherCacheFresh(snapshot: LiveWeatherSnapshot | null, nowMs = Date.now()): boolean {
  if (!snapshot) return false;
  const fetchedMs = Date.parse(snapshot.fetchedAt);
  if (!Number.isFinite(fetchedMs)) return false;
  return nowMs - fetchedMs < WEATHER_CACHE_TTL_MS;
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 6500): Promise<T> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

interface OpenMeteoForecastResponse {
  latitude: number;
  longitude: number;
  timezone?: string;
  current?: {
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    weather_code: number;
    wind_speed_10m: number;
    is_day: number;
  };
  daily?: {
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: (number | null)[];
  };
}

interface OpenMeteoGeocodeResponse {
  results?: Array<{
    name: string;
    admin1?: string;
    country?: string;
    latitude: number;
    longitude: number;
    timezone?: string;
  }>;
}

interface ReverseGeocodeResponse {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
}

async function fetchForecastAtCoords(params: {
  latitude: number;
  longitude: number;
  city: string;
  region?: string;
  country?: string;
  source: 'open-meteo-city' | 'open-meteo-gps';
}): Promise<LiveWeatherSnapshot> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(params.latitude.toFixed(4))}` +
    `&longitude=${encodeURIComponent(params.longitude.toFixed(4))}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=1&timezone=auto`;

  const data = await fetchJsonWithTimeout<OpenMeteoForecastResponse>(url);
  if (!data.current || typeof data.current.temperature_2m !== 'number') {
    throw new Error('Weather feed unavailable');
  }
  const isDay = data.current.is_day !== 0;
  const wmo = describeWmoCode(data.current.weather_code, isDay);

  const snapshot: LiveWeatherSnapshot = {
    city: params.city,
    region: params.region,
    country: params.country,
    latitude: data.latitude ?? params.latitude,
    longitude: data.longitude ?? params.longitude,
    timezone: data.timezone,
    tempC: Number(data.current.temperature_2m.toFixed(1)),
    feelsLikeC: Number((data.current.apparent_temperature ?? data.current.temperature_2m).toFixed(1)),
    humidity: Math.round(data.current.relative_humidity_2m ?? 0),
    windKmh: Math.round(data.current.wind_speed_10m ?? 0),
    highC: typeof data.daily?.temperature_2m_max?.[0] === 'number' ? Number(data.daily.temperature_2m_max[0].toFixed(1)) : null,
    lowC: typeof data.daily?.temperature_2m_min?.[0] === 'number' ? Number(data.daily.temperature_2m_min[0].toFixed(1)) : null,
    precipChancePct:
      typeof data.daily?.precipitation_probability_max?.[0] === 'number'
        ? Math.round(data.daily.precipitation_probability_max[0])
        : null,
    weatherCode: data.current.weather_code,
    conditionLabel: wmo.label,
    conditionIcon: wmo.icon,
    isDay,
    fetchedAt: new Date().toISOString(),
    source: params.source,
  };
  saveCachedWeather(snapshot);
  return snapshot;
}

export async function fetchWeatherForCity(cityInput: string): Promise<LiveWeatherSnapshot> {
  const clean = cityInput.trim();
  if (!clean) throw new Error('Enter a city name first');

  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(clean)}&count=1&language=en&format=json`;
  const geo = await fetchJsonWithTimeout<OpenMeteoGeocodeResponse>(geoUrl);
  const first = geo.results?.[0];
  if (!first) {
    throw new Error(`Could not locate "${clean}"`);
  }

  return fetchForecastAtCoords({
    latitude: first.latitude,
    longitude: first.longitude,
    city: first.name,
    region: first.admin1,
    country: first.country,
    source: 'open-meteo-city',
  });
}

export async function fetchWeatherForCurrentGps(): Promise<LiveWeatherSnapshot> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('Location access is not available in this browser');
  }

  const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 8000,
      maximumAge: 10 * 60 * 1000,
    });
  }).catch((err: GeolocationPositionError) => {
    if (err?.code === 1) throw new Error('Location permission denied — set your city instead');
    throw new Error('Unable to read GPS location right now');
  });

  const lat = pos.coords.latitude;
  const lon = pos.coords.longitude;

  let city = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`;
  let region: string | undefined;
  let country: string | undefined;

  try {
    const rev = await fetchJsonWithTimeout<ReverseGeocodeResponse>(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&localityLanguage=en`,
      4500
    );
    const resolvedCity = (rev.city || rev.locality || '').trim();
    if (resolvedCity) city = resolvedCity;
    if (rev.principalSubdivision) region = rev.principalSubdivision;
    if (rev.countryName) country = rev.countryName;
  } catch {
    // Keep coordinate fallback cleanly
  }

  return fetchForecastAtCoords({
    latitude: lat,
    longitude: lon,
    city,
    region,
    country,
    source: 'open-meteo-gps',
  });
}

export function formatUpdatedRelative(iso: string | null, nowMs = Date.now()): string {
  if (!iso) return 'Not synced';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'Updated recently';
  const mins = Math.max(0, Math.round((nowMs - ts) / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function buildDynamicSeasonalNote(input: {
  city: string;
  weather: LiveWeatherSnapshot | null;
  bandAmbientC: number | null;
  bandHumidity: number | null;
  unitSystem?: 'metric' | 'imperial';
  now?: Date;
}): DynamicSeasonalNote {
  const now = input.now ?? new Date();
  const unitSystem = input.unitSystem ?? 'metric';
  const monthName = now.toLocaleString('en-US', { month: 'long' });
  const w = input.weather;
  const ritu = detectCurrentRitu(now.getMonth(), w?.latitude ?? null);
  const shortRitu = ritu.name.split(' ')[0];
  const locationLabel = w?.city || input.city.trim() || 'Your area';
  const hemisphereLabel = w
    ? w.latitude < 0
      ? 'Southern Hemisphere'
      : 'Northern Hemisphere'
    : 'Hemisphere unknown';

  if (!w) {
    const bandTempText = formatTemp(input.bandAmbientC, unitSystem);
    const bandRhText = input.bandHumidity !== null ? `${input.bandHumidity}% RH` : '— RH';
    const bandOnlySuggestions = [
      input.bandAmbientC !== null && input.bandAmbientC < 22
        ? 'Cool room air noted on your band — warm cooked meals and light layers can feel grounding.'
        : input.bandAmbientC !== null && input.bandAmbientC >= 30
        ? 'Warm ambient air noted on your band — favor lighter hydrating foods and cooler afternoon pacing.'
        : 'Steady room air noted — notice whether outdoor swings feel drier or more humid today.',
      `Classical ${shortRitu} focus: favor ${ritu.favorTastes.toLowerCase()} tastes and consistent meal times.`,
      'Refresh or tap Use GPS to pull live local temperature and humidity.',
      'Seasonal adjustment weights remain Draft · Pending practitioner review.',
    ];
    return {
      title: `${ritu.name.split(' (')[0]} · ${locationLabel}`,
      season: `${monthName} · ${shortRitu} · City estimate (offline)`,
      ritu,
      body: `${ritu.summary} Live weather for ${locationLabel} is unavailable right now, so this note combines the ${monthName} calendar with your band’s vented ambient reading (${bandTempText} · ${bandRhText}).`,
      ambientSummary: `${locationLabel} · Band ${bandTempText} · ${bandRhText}`,
      suggestions: bandOnlySuggestions,
      weatherBadge: input.bandAmbientC !== null ? `Band ${formatTemp(input.bandAmbientC, unitSystem, 0)}` : shortRitu,
      doshaFocus: ritu.focusDosha,
      favorTastes: ritu.favorTastes,
      bandComparison: input.bandAmbientC !== null ? `Band SHT45: ${bandTempText} · ${bandRhText} (no live outdoor data)` : null,
      isLive: false,
      sourceLabel: `Offline fallback · ${locationLabel}`,
      locationLabel,
      hemisphereLabel,
      updatedLabel: 'Offline',
      tempC: null,
      feelsLikeC: null,
      humidity: null,
      highC: null,
      lowC: null,
      windKmh: null,
      precipChancePct: null,
      conditionIcon: 'cloud-sun',
      conditionLabel: 'Offline estimate',
    };
  }

  const wmoInfo = describeWmoCode(w.weatherCode, w.isDay);
  const outdoorTempStr = formatTemp(w.tempC, unitSystem);
  const feelsStr = formatTemp(w.feelsLikeC, unitSystem);
  const swingC = w.highC !== null && w.lowC !== null ? Number((w.highC - w.lowC).toFixed(1)) : null;

  // Dynamic weather-driven dosha focus & guidance overrides
  let doshaFocus: DoshaKey = ritu.focusDosha;
  let favorTastes = ritu.favorTastes;
  let weatherAdjective = 'Mild';
  const suggestions: string[] = [];

  if (w.tempC < 14) {
    weatherAdjective = 'Cold';
    doshaFocus = 'vata';
    favorTastes = 'Sweet · Sour · Salty (warming)';
    suggestions.push(`Chilly ${outdoorTempStr} outside in ${locationLabel} — warm soups, ginger/pepper, and neck/ear protection help settle Vata.`);
  } else if (w.tempC < 21) {
    weatherAdjective = 'Cool';
    doshaFocus = 'vata';
    suggestions.push(`Cool ${outdoorTempStr} air (feels ${feelsStr}) — steady warm cooked meals and warm water support comfortable Agni.`);
  } else if (w.tempC >= 34) {
    weatherAdjective = 'Hot';
    doshaFocus = 'pitta';
    favorTastes = 'Sweet · Bitter · Hydrating';
    suggestions.push(`High heat (${outdoorTempStr}, feels ${feelsStr}) — schedule workouts early morning, hydrate steadily, and ease off fiery spices.`);
  } else if (w.tempC >= 29) {
    weatherAdjective = 'Warm';
    doshaFocus = 'pitta';
    favorTastes = 'Sweet · Bitter · Astringent';
    suggestions.push(`Warm ${outdoorTempStr} in ${locationLabel} — fennel, coriander, or cucumber infusions help stay cool in midday hours.`);
  } else {
    weatherAdjective = 'Mild';
    suggestions.push(`Comfortable ${outdoorTempStr} air in ${locationLabel} — lean into ${shortRitu} staples (${ritu.ahara[0].toLowerCase()}) and steady movement.`);
  }

  if (w.humidity < 40) {
    suggestions.push(`Low humidity (${w.humidity}% RH) can dry skin and unsettle Vata — sip warm fluids regularly and consider light sesame or coconut oiling.`);
  } else if (wmoInfo.isWet || (w.precipChancePct !== null && w.precipChancePct >= 60) || w.humidity >= 75) {
    if (w.tempC >= 24) doshaFocus = 'kapha';
    suggestions.push(`Damp air (${w.humidity}% RH${w.precipChancePct !== null && w.precipChancePct >= 50 ? `, ${w.precipChancePct}% rain chance` : ''}) traditionally softens Agni — favor freshly cooked, lightly spiced warm meals over cold raw food.`);
  }

  if (swingC !== null && swingC >= 11) {
    const lowStr = formatTemp(w.lowC, unitSystem, 0);
    const highStr = formatTemp(w.highC, unitSystem, 0);
    suggestions.push(`Wide temperature swing today (${lowStr}–${highStr}) — layer lightly in the evening like a mini Ritu Sandhi transition.`);
  }

  if (w.windKmh >= 22) {
    suggestions.push(`Breezy winds (${w.windKmh} km/h) tend to amplify Vata dryness — protect ears and wind down steadily before bed.`);
  }

  if (suggestions.length < 3) {
    suggestions.push(`${ritu.vihara[0]} pairs naturally with today’s ${shortRitu} rhythm.`);
  }
  suggestions.push('Seasonal adjustment weights remain Draft · Pending practitioner review.');

  // Outdoor vs band ambient delta
  let bandComparison: string | null = null;
  if (input.bandAmbientC !== null) {
    const diffC = Number((input.bandAmbientC - w.tempC).toFixed(1));
    const absDiff = Math.abs(diffC);
    const diffFmt = unitSystem === 'imperial' ? `${((absDiff * 9) / 5).toFixed(1)}°F` : `${absDiff.toFixed(1)}°C`;
    if (absDiff < 1.0) {
      bandComparison = `Band air (${formatTemp(input.bandAmbientC, unitSystem)}) closely matches outdoor air (${outdoorTempStr})`;
    } else if (diffC > 0) {
      bandComparison = `Band air (${formatTemp(input.bandAmbientC, unitSystem)}) is ${diffFmt} warmer than outdoor ${locationLabel} (${outdoorTempStr})`;
    } else {
      bandComparison = `Band air (${formatTemp(input.bandAmbientC, unitSystem)}) is ${diffFmt} cooler than outdoor ${locationLabel} (${outdoorTempStr})`;
    }
  }

  const placeFull = [w.city, w.region && w.region !== w.city ? w.region : null].filter(Boolean).join(', ');
  const body =
    `It is currently ${outdoorTempStr} (${w.conditionLabel.toLowerCase()}, feels ${feelsStr}, ${w.humidity}% RH) in ${placeFull}. ` +
    `${ritu.name} (${monthName}${hemisphereLabel === 'Southern Hemisphere' ? ', Southern Hemisphere' : ''}) highlights ${doshaFocus.toUpperCase()} balance. ` +
    (w.tempC >= 32
      ? 'Heat today pushes stronger than the average seasonal baseline — keeping midday light and hydrating early supports calmer energy.'
      : w.tempC < 15
      ? 'Crisp cold air reinforces Vata dryness — extra warmth in food, clothing, and evening routines is supportive today.'
      : wmoInfo.isWet
      ? 'Damp conditions often soften digestion — simple, warm, freshly spiced plates usually feel best.'
      : ritu.summary);

  return {
    title: `${shortRitu} · ${weatherAdjective} ${formatTemp(w.tempC, unitSystem, 0)} in ${w.city}`,
    season: `${monthName} · ${ritu.name} · ${w.city}`,
    ritu,
    body,
    ambientSummary: `${w.city} ${formatTemp(w.tempC, unitSystem)} · ${w.humidity}% RH · ${w.conditionLabel}${input.bandAmbientC !== null ? ` · Band ${formatTemp(input.bandAmbientC, unitSystem)}` : ''}`,
    suggestions: suggestions.slice(0, 4),
    weatherBadge: `${formatTemp(w.tempC, unitSystem, 0)} · ${w.humidity}%`,
    doshaFocus,
    favorTastes,
    bandComparison,
    isLive: true,
    sourceLabel: `${w.source === 'open-meteo-gps' ? 'Live GPS' : 'Live city'} · Open-Meteo`,
    locationLabel: placeFull,
    hemisphereLabel,
    updatedLabel: formatUpdatedRelative(w.fetchedAt, now.getTime()),
    tempC: w.tempC,
    feelsLikeC: w.feelsLikeC,
    humidity: w.humidity,
    highC: w.highC,
    lowC: w.lowC,
    windKmh: w.windKmh,
    precipChancePct: w.precipChancePct,
    conditionIcon: w.conditionIcon,
    conditionLabel: w.conditionLabel,
  };
}
