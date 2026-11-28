import React, { useState } from 'react';
import type { HourlyAirPoint } from '../types';

interface HourlySmogChartProps {
  hourly: HourlyAirPoint[];
  peakWindow: string;
  safeWindow: string;
}

function getBarColor(pm25: number): string {
  if (pm25 <= 15) return 'bg-emerald-500';
  if (pm25 <= 35) return 'bg-amber-400';
  if (pm25 <= 75) return 'bg-orange-500';
  if (pm25 <= 150) return 'bg-rose-500';
  return 'bg-purple-700';
}

export const HourlySmogChart: React.FC<HourlySmogChartProps> = ({
  hourly,
  peakWindow,
  safeWindow,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!hourly.length) return null;

  const maxPm25 = Math.max(...hourly.map((h) => h.pm25), 40);
  const activePoint = hoveredIdx !== null ? hourly[hoveredIdx] : null;

  return (
    <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-700">
          24-Hour PM2.5 Curve (µg/m³)
        </span>
        <div className="flex flex-wrap items-center gap-3 text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            Peak Smog: <strong className="text-slate-800">{peakWindow}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Safe Window: <strong className="text-slate-800">{safeWindow}</strong>
          </span>
        </div>
      </div>

      <div className="relative flex h-28 items-end gap-1 pt-4">
        {hourly.map((point, idx) => {
          const heightPct = Math.max(10, Math.round((point.pm25 / maxPm25) * 100));
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={point.time}
              className="group relative flex h-full flex-1 cursor-pointer flex-col items-center justify-end"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <div
                style={{ height: `${heightPct}%` }}
                className={`w-full rounded-t-sm transition-all ${getBarColor(point.pm25)} ${
                  isHovered ? 'opacity-100 ring-2 ring-slate-800/40' : 'opacity-85 hover:opacity-100'
                }`}
              />
            </div>
          );
        })}
      </div>

      <div className="mt-1.5 flex justify-between text-[10px] font-medium text-slate-400">
        <span>{hourly[0]?.hourLabel}</span>
        <span>{hourly[Math.floor(hourly.length * 0.25)]?.hourLabel}</span>
        <span>{hourly[Math.floor(hourly.length * 0.5)]?.hourLabel}</span>
        <span>{hourly[Math.floor(hourly.length * 0.75)]?.hourLabel}</span>
        <span>{hourly[hourly.length - 1]?.hourLabel}</span>
      </div>

      <div className="mt-2 min-h-[20px] text-xs text-slate-600">
        {activePoint ? (
          <span>
            <strong className="text-slate-900">{activePoint.hourLabel}:</strong> PM2.5{' '}
            <strong>{activePoint.pm25} µg/m³</strong> · PM10{' '}
            <strong>{activePoint.pm10} µg/m³</strong> · US AQI{' '}
            <strong>{activePoint.usAqi}</strong>
          </span>
        ) : (
          <span className="text-slate-400">Hover over any hour bar to inspect PM2.5 &amp; US AQI</span>
        )}
      </div>
    </div>
  );
};
