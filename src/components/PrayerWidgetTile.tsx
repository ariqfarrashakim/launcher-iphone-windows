import React from 'react';
import {Compass, RefreshCw, MapPin} from 'lucide-react';
import {NextPrayerInfo, PrayerScheduleData} from '../types';
import {PRAYER_LIST_META} from '../lib/prayerApi';

interface PrayerWidgetTileProps {
  schedule: PrayerScheduleData | null;
  nextPrayer: NextPrayerInfo | null;
  isRefreshing: boolean;
  onRefresh: () => void;
  onOpenDetail: () => void;
}

export const PrayerWidgetTile: React.FC<PrayerWidgetTileProps> = ({
  schedule,
  nextPrayer,
  isRefreshing,
  onRefresh,
  onOpenDetail,
}) => {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpenDetail}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenDetail();
        }
      }}
      className="tile-accent-surface tile-press relative col-span-2 overflow-hidden rounded-2xl border border-emerald-400/25 bg-gradient-to-br from-[#0b2e2f] via-[#0c2231] to-[#0d1829] p-4 text-left shadow-lg shadow-emerald-950/30 cursor-pointer"
    >
      {/* Top row: city + refresh */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-200/90">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
            <span className="truncate">Adzan {schedule?.city || 'Jakarta'}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate text-slate-300">
              {schedule?.source === 'api' ? 'Kemenag RI' : 'Cache offline'}
            </span>
          </div>

          {nextPrayer ? (
            <div className="mt-1.5 flex items-baseline gap-2.5">
              <span className="text-2xl font-bold tracking-tight text-white">
                {nextPrayer.label}
              </span>
              <span className="font-clock text-3xl font-semibold leading-none text-emerald-300 tabular-nums">
                {nextPrayer.time}
              </span>
            </div>
          ) : (
            <p className="mt-1.5 text-lg font-semibold text-white">Memuat jadwal...</p>
          )}
        </div>

        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRefresh();
            }}
            aria-label="Segarkan jadwal adzan"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-emerald-200 hover:bg-white/10 active:scale-95 transition"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
          {nextPrayer && (
            <span className="font-mono text-xs font-medium text-sky-200 tabular-nums">
              -{nextPrayer.countdownText}
            </span>
          )}
        </div>
      </div>

      {/* 5 daily prayers strip */}
      <div className="mt-3.5 grid grid-cols-5 gap-1.5">
        {PRAYER_LIST_META.map((item) => {
          const isNext = nextPrayer?.key === item.key;
          const timeVal = schedule?.timings[item.key] || '--:--';
          return (
            <div
              key={item.key}
              className={`rounded-xl px-1.5 py-2 text-center transition ${
                isNext
                  ? 'bg-emerald-400/20 text-white ring-1 ring-emerald-300/45'
                  : 'bg-white/[0.04] text-slate-300'
              }`}
            >
              <p className="truncate text-[10px] font-medium opacity-85">{item.label}</p>
              <p className="mt-0.5 font-mono text-[12px] font-semibold tabular-nums text-white">
                {timeVal}
              </p>
            </div>
          );
        })}
      </div>

      {/* Subtle footer line */}
      <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-300/80">
        <span className="truncate">{schedule?.hijriDate || 'Jadwal sholat harian'}</span>
        <span className="flex items-center gap-1 whitespace-nowrap shrink-0 text-emerald-200">
          <Compass className="h-3 w-3" />
          Detail
        </span>
      </div>
    </div>
  );
};
