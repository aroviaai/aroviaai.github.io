import React, { useState } from 'react';
import {
  Droplets,
  LocateFixed,
  MapPin,
  RefreshCw,
  Thermometer,
  Wind,
} from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { formatTemp } from '../lib/domain';
import { ScreenHeader, TooltipTerm } from '../components/ui/Primitives';
import { WeatherIcon } from '../components/ui/WeatherIcon';

export const SeasonalNoteScreen: React.FC = () => {
  const {
    state,
    seasonalNote: s,
    weatherLoading,
    weatherError,
    refreshSeasonalWeather,
    useGpsLocationForSeason,
    updateUserProfile,
    goBack,
    navigate,
  } = useArovia();
  const [editingCity, setEditingCity] = useState(false);
  const [draftCity, setDraftCity] = useState(state.user.city);

  const handleSaveCity = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftCity.trim();
    if (!trimmed) return;
    updateUserProfile({ city: trimmed });
    setEditingCity(false);
    refreshSeasonalWeather(trimmed);
  };

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-3 pb-24 animate-fade-in">
      <ScreenHeader
        title="Seasonal note"
        onBack={goBack}
        rightAction={
          <button
            type="button"
            onClick={() => refreshSeasonalWeather()}
            disabled={weatherLoading}
            aria-label="Refresh local weather"
            className="w-9 h-9 rounded-full flex items-center justify-center border cursor-pointer disabled:opacity-50"
            style={{ background: 'var(--surface-solid)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          >
            <RefreshCw size={15} className={weatherLoading ? 'animate-spin' : ''} />
          </button>
        }
      />

      {/* Location & GPS Controls */}
      <div className="card-surface p-3.5 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin size={15} style={{ color: 'var(--brand-sage)' }} className="shrink-0" />
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                {s.locationLabel}
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {s.sourceLabel} · {weatherLoading ? 'Updating…' : s.updatedLabel}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setDraftCity(state.user.city);
                setEditingCity((v) => !v);
              }}
              className="btn-outline-sage min-h-[32px] px-2.5 py-1 text-[11.5px]"
            >
              City
            </button>
            <button
              type="button"
              onClick={() => useGpsLocationForSeason()}
              disabled={weatherLoading}
              className="btn-outline-sage min-h-[32px] px-2.5 py-1 text-[11.5px]"
            >
              <LocateFixed size={12} />
              GPS
            </button>
          </div>
        </div>

        {editingCity && (
          <form onSubmit={handleSaveCity} className="flex items-center gap-2">
            <input
              value={draftCity}
              onChange={(e) => setDraftCity(e.target.value)}
              placeholder="Enter city (e.g. Mumbai, Delhi, London)"
              className="card-inset flex-1 px-3 py-2 text-[13px] border outline-none"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
            <button type="submit" className="btn-primary-sage min-h-[36px] px-3.5 py-1.5 text-[12px]">
              Save
            </button>
          </form>
        )}

        {weatherError && (
          <div className="text-[11.5px] px-2.5 py-1.5 rounded-lg" style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}>
            {weatherError}
          </div>
        )}
      </div>

      {/* Main Dynamic Ritucharya Card */}
      <div className="card-accent p-5 flex flex-col gap-2.5">
        <div className="flex items-start justify-between gap-3">
          <span
            className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
            style={{ background: 'var(--brand-amber-bg)', color: 'var(--brand-sand)' }}
          >
            <WeatherIcon kind={s.conditionIcon} size={22} />
          </span>
          <div className="text-right">
            <div className="text-[28px] font-bold leading-none tabular-nums" style={{ color: 'var(--text-primary)' }}>
              {s.tempC !== null ? formatTemp(s.tempC, state.unitSystem, 1) : '—'}
            </div>
            <div className="text-[11.5px] mt-1" style={{ color: 'var(--text-muted)' }}>
              {s.conditionLabel}
            </div>
          </div>
        </div>

        <span className="label-caps" style={{ color: 'var(--brand-sand)' }}>
          {s.season}
        </span>
        <h2 className="font-editorial text-[24px] font-normal leading-tight m-0" style={{ color: 'var(--text-primary)' }}>
          {s.title}
        </h2>
        <p className="text-[13.5px] leading-relaxed m-0" style={{ color: 'var(--text-secondary)' }}>
          {s.body}
        </p>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span
            className="text-[11px] font-semibold px-2 py-0.5 rounded-full uppercase"
            style={{ background: 'var(--brand-green-bg)', color: 'var(--brand-sage)' }}
          >
            Focus: {s.doshaFocus}
          </span>
          <span
            className="text-[11px] font-medium px-2 py-0.5 rounded-full"
            style={{ background: 'var(--surface-inset)', color: 'var(--text-secondary)' }}
          >
            Tastes: {s.favorTastes}
          </span>
        </div>

        <div className="text-muted-arovia pt-1">
          <TooltipTerm termId="ritucharya">Ritucharya</TooltipTerm> · {s.hemisphereLabel} · Draft pending practitioner review
        </div>
      </div>

      {/* Live Weather Readout Strip */}
      {s.isLive && (
        <div className="grid grid-cols-3 gap-2">
          <div className="card-surface p-3 flex flex-col gap-1">
            <div className="flex items-center gap-1 text-[10.5px] uppercase font-semibold tracking-wider" style={{ color: 'var(--text-muted)' }}>
              <Thermometer size={12} /> Feels / Range
            </div>
            <div className="text-[15px] font-bold tabular-nums">{formatTemp(s.feelsLikeC, state.unitSystem, 0)}</div>
            <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {s.lowC !== null && s.highC !== null
                ? `${formatTemp(s.lowC, state.unitSystem, 0)} – ${formatTemp(s.highC, state.unitSystem, 0)}`
                : 'Daily range —'}
            </div>
          </div>

          <div className="card-surface p-3 flex flex-col gap-1">
            <div className="flex items-center gap-1 text-[10.5px] uppercase font-semibold tracking-wider" style={{ color: 'var(--text-muted)' }}>
              <Droplets size={12} /> Humidity
            </div>
            <div className="text-[15px] font-bold tabular-nums">{s.humidity !== null ? `${s.humidity}%` : '—'}</div>
            <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {s.precipChancePct !== null ? `${s.precipChancePct}% rain` : 'RH outdoor'}
            </div>
          </div>

          <div className="card-surface p-3 flex flex-col gap-1">
            <div className="flex items-center gap-1 text-[10.5px] uppercase font-semibold tracking-wider" style={{ color: 'var(--text-muted)' }}>
              <Wind size={12} /> Wind
            </div>
            <div className="text-[15px] font-bold tabular-nums">{s.windKmh !== null ? `${s.windKmh} km/h` : '—'}</div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {s.windKmh !== null && s.windKmh >= 20 ? 'Breezy (Vata)' : 'Calm air'}
            </div>
          </div>
        </div>
      )}

      {/* Outdoor vs Band Ambient Comparison */}
      {s.bandComparison && (
        <div className="card-surface px-4 py-3 text-[12.5px] flex items-start gap-2.5" style={{ color: 'var(--text-secondary)' }}>
          <Thermometer size={15} className="shrink-0 mt-0.5" style={{ color: 'var(--brand-sage)' }} />
          <span>{s.bandComparison}</span>
        </div>
      )}

      {/* Dynamic Reflections */}
      <div className="card-surface p-4 flex flex-col gap-2">
        <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
          Reflections for today’s weather
        </span>
        <ul className="m-0 pl-4 flex flex-col gap-2 text-[13.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {s.suggestions.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          className="btn-outline-sage text-[11.5px] px-2"
          onClick={() => navigate({ name: 'trends', metric: 'ambient_temp' })}
        >
          Air trend
        </button>
        <button
          type="button"
          className="btn-outline-sage text-[11.5px] px-2"
          onClick={() => navigate({ name: 'ayurveda_hub', tab: 'seasons' })}
        >
          6 Seasons
        </button>
        <button
          type="button"
          className="btn-outline-sage text-[11.5px] px-2"
          onClick={() => navigate({ name: 'lesson', lessonId: 'E15' })}
        >
          Lesson E15
        </button>
      </div>
    </div>
  );
};
