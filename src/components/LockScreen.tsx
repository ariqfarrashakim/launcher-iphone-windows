import React, {useRef, useState} from 'react';
import {
  Camera,
  ChevronUp,
  Flashlight,
  Calendar,
  Compass,
  Wifi,
  WifiOff,
  BatteryCharging,
} from 'lucide-react';
import {ActiveApp, AgendaItem, ClockAccent, NextPrayerInfo} from '../types';

interface LockScreenProps {
  now: Date;
  wallpaperSrc: string;
  isCutout: boolean;
  depthEffect: boolean;
  liteMode: boolean;
  clockAccent: ClockAccent;
  nextPrayer: NextPrayerInfo | null;
  city: string;
  todayAgenda: AgendaItem | null;
  isOnline: boolean;
  onUnlock: (openApp?: ActiveApp) => void;
}

const ACCENT_GRADIENTS: Record<ClockAccent, string> = {
  sky: 'from-white via-sky-100 to-sky-400',
  emerald: 'from-white via-emerald-100 to-emerald-400',
  amber: 'from-white via-amber-100 to-amber-400',
  rose: 'from-white via-rose-100 to-rose-400',
  white: 'from-white via-slate-100 to-slate-300',
};

export const LockScreen: React.FC<LockScreenProps> = ({
  now,
  wallpaperSrc,
  isCutout,
  depthEffect,
  liteMode,
  clockAccent,
  nextPrayer,
  city,
  todayAgenda,
  isOnline,
  onUnlock,
}) => {
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startYRef = useRef<number | null>(null);

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');

  const dateText = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    startYRef.current = e.clientY;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (startYRef.current === null) return;
    const delta = e.clientY - startYRef.current;
    if (delta < 0) {
      setDragY(Math.max(delta, -280));
    } else {
      setDragY(Math.min(delta * 0.2, 24));
    }
  };

  const handlePointerUp = () => {
    if (startYRef.current === null) return;
    if (dragY < -85) {
      onUnlock();
    }
    setDragY(0);
    setIsDragging(false);
    startYRef.current = null;
  };

  const progress = Math.min(1, Math.max(0, -dragY / 220));
  const showTrueDepth = isCutout && depthEffect;

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden select-none touch-none"
      style={{
        transform: `translateY(${dragY}px)`,
        opacity: 1 - progress * 0.28,
        transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms ease',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Futuristic dark backdrop */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 22% 18%, rgba(56, 189, 248, 0.28) 0%, transparent 45%), radial-gradient(circle at 82% 38%, rgba(16, 185, 129, 0.2) 0%, transparent 42%), radial-gradient(circle at 50% 85%, rgba(245, 158, 11, 0.16) 0%, transparent 48%), linear-gradient(175deg, #060b16 0%, #0b162d 48%, #070d1c 100%)',
        }}
      />

      {/* Non-cutout full-bleed wallpaper fallback (e.g. uploaded photo) */}
      {!isCutout && (
        <>
          <img
            src={wallpaperSrc}
            alt="Wallpaper Lock Screen"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060b16]/80 via-[#060b16]/35 to-[#060b16]/90" />
        </>
      )}

      {/* Subtle architectural geometric rings for depth on cutout mode */}
      {isCutout && !liteMode && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-[340px] w-[340px] rounded-full border border-sky-300/10" />
          <div className="absolute h-[460px] w-[460px] rounded-full border border-emerald-300/5" />
        </div>
      )}

      {/* Subtle top status row */}
      <div className="relative z-30 flex items-center justify-between px-5 pt-safe pb-2 text-xs font-medium text-slate-200/90">
        <span className="truncate tracking-wide">{city}</span>
        <div className="flex items-center gap-2.5 text-slate-200">
          {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5 text-amber-300" />}
          <BatteryCharging className="h-4 w-4 text-emerald-300" />
        </div>
      </div>

      {/* Center clock + family depth layer */}
      <div className="relative flex flex-1 flex-col items-center justify-start px-4 pt-3">
        {/* Date & next prayer quiet inline metadata */}
        <div className="relative z-30 text-center">
          <p className="text-sm font-semibold tracking-wide text-sky-100/95 drop-shadow">
            {dateText}
          </p>
          {nextPrayer && (
            <div className="mt-1 flex items-center justify-center gap-2 text-xs text-slate-200/85">
              <span>{nextPrayer.label}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-sky-200">{nextPrayer.time}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-emerald-300">
                -{nextPrayer.shortCountdown}
              </span>
            </div>
          )}
        </div>

        {/* Elongated iPhone-style depth clock */}
        <div
          className={`relative mt-1 flex w-full items-start justify-center ${
            showTrueDepth ? 'z-10' : 'z-30'
          }`}
        >
          <div
            className={`font-clock bg-gradient-to-b ${ACCENT_GRADIENTS[clockAccent]} bg-clip-text text-[142px] leading-[0.82] font-semibold tracking-[-0.03em] text-transparent sm:text-[152px]`}
            style={{
              textShadow: liteMode ? 'none' : '0 10px 32px rgba(14, 165, 233, 0.2)',
            }}
            aria-label={`Pukul ${hh}:${mm}`}
          >
            {hh}:{mm}
          </div>
        </div>

        {/* Cutout family illustration overlapping clock bottom for genuine depth effect */}
        {isCutout && (
          <div
            className={`pointer-events-none absolute inset-x-0 flex justify-center ${
              showTrueDepth ? 'top-[96px] z-20' : 'top-[158px] z-20'
            }`}
          >
            <img
              src={wallpaperSrc}
              alt="Ilustrasi keluarga"
              referrerPolicy="no-referrer"
              className="h-[330px] w-auto max-w-[94%] object-contain object-top"
              style={{
                filter: liteMode
                  ? 'none'
                  : 'drop-shadow(0 20px 36px rgba(2, 6, 23, 0.72)) drop-shadow(0 0 28px rgba(56, 189, 248, 0.16))',
              }}
            />
          </div>
        )}
      </div>

      {/* Bottom lock screen notifications + quick actions + swipe hint */}
      <div className="relative z-30 flex flex-col gap-3 px-4 pb-safe">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#050914] via-[#050914]/75 to-transparent -z-10" />

        {/* Compact interactive notifications */}
        <div className="flex flex-col gap-2">
          {nextPrayer && (
            <button
              type="button"
              onClick={() => onUnlock('prayer')}
              className="tile-glass tile-press flex min-h-[52px] w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                <Compass className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">
                  Adzan {nextPrayer.label} pukul {nextPrayer.time}
                </p>
                <p className="truncate text-[11px] text-slate-300">
                  {city} · Hitung mundur{' '}
                  <span className="font-mono tabular-nums text-emerald-300">
                    {nextPrayer.countdownText}
                  </span>
                </p>
              </div>
            </button>
          )}

          {todayAgenda && (
            <button
              type="button"
              onClick={() => onUnlock('calendar')}
              className="tile-glass tile-press flex min-h-[50px] w-full items-center gap-3 rounded-2xl px-3.5 py-2 text-left"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300">
                <Calendar className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">
                  {todayAgenda.title}
                </p>
                <p className="truncate text-[11px] text-slate-300">
                  Agenda hari ini · {todayAgenda.time}
                </p>
              </div>
            </button>
          )}
        </div>

        {/* Bottom quick corners + swipe up control */}
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => onUnlock('flashlight')}
            aria-label="Buka senter layar"
            className="tile-glass tile-press flex h-12 w-12 items-center justify-center rounded-full text-amber-200 hover:bg-slate-800/80"
          >
            <Flashlight className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => onUnlock()}
            className="group flex min-h-[48px] flex-col items-center justify-center px-5 py-1 text-slate-100"
          >
            <ChevronUp className="h-4 w-4 text-sky-300 transition-transform group-hover:-translate-y-0.5" />
            <span className="text-[11px] font-medium tracking-wide text-slate-200/90">
              Geser ke atas untuk membuka
            </span>
            <span className="mt-1.5 h-1 w-24 rounded-full bg-white/55" />
          </button>

          <button
            type="button"
            onClick={() => onUnlock('camera')}
            aria-label="Buka kamera"
            className="tile-glass tile-press flex h-12 w-12 items-center justify-center rounded-full text-sky-200 hover:bg-slate-800/80"
          >
            <Camera className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
