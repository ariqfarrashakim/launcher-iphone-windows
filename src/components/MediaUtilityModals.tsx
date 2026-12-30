import React, {useEffect, useRef, useState} from 'react';
import {
  Camera,
  RefreshCw,
  Upload,
  Image as ImageIcon,
  Trash2,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  Plus,
  CheckCircle2,
  Circle,
  Flashlight,
  Download,
  Smartphone,
  ShieldCheck,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Music,
} from 'lucide-react';
import {
  AgendaItem,
  AudioTrack,
  ClockAccent,
  GalleryPhoto,
  LauncherSettings,
} from '../types';
import {ModalShell} from './CommModals';
import {compressImageFile, StoredAudioRecord} from '../lib/storage';
import {INDONESIAN_CITIES, PRAYER_METHODS, getTodayKey} from '../lib/prayerApi';
import {ambientEngine} from '../lib/audioSynth';

/* ==================== CAMERA MODAL ==================== */
export const CameraModal: React.FC<{
  onCapturePhoto: (dataUrl: string) => Promise<void>;
  onClose: () => void;
}> = ({onCapturePhoto, onClose}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [captured, setCaptured] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    let cancelled = false;
    async function start() {
      stopStream();
      setErrorMsg(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setErrorMsg('Browser belum mendukung akses kamera langsung. Gunakan tombol pilih foto.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {facingMode, width: {ideal: 1280}, height: {ideal: 720}},
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        setErrorMsg('Izin kamera belum diberikan atau tidak tersedia di perangkat ini.');
      }
    }
    start();
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [facingMode]);

  const handleCapture = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    const maxW = 1080;
    const scale = video.videoWidth > maxW ? maxW / video.videoWidth : 1;
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    setCaptured(dataUrl);
    await onCapturePhoto(dataUrl);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleFallbackFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageFile(file, 1080, 0.78);
    setCaptured(dataUrl);
    await onCapturePhoto(dataUrl);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <ModalShell title="Kamera" subtitle="Hasil jepretan tersimpan otomatis ke Galeri" accent="text-violet-300" onClose={onClose}>
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
        {captured ? (
          <img src={captured} alt="Hasil foto" className="h-full w-full object-cover" />
        ) : errorMsg ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <Camera className="h-10 w-10 text-violet-300/80" />
            <p className="text-xs leading-relaxed text-slate-300">{errorMsg}</p>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex min-h-[44px] items-center gap-2 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white hover:bg-violet-500"
            >
              <Upload className="h-4 w-4" />
              Ambil / Pilih dari Perangkat
            </button>
          </div>
        ) : (
          <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
        )}

        {savedNotice && (
          <div className="absolute top-3 inset-x-3 rounded-xl bg-emerald-600/90 px-3 py-2 text-center text-xs font-semibold text-white">
            Foto tersimpan ke Galeri lokal
          </div>
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFallbackFile}
        className="hidden"
      />

      <div className="mt-4 flex items-center justify-around">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          aria-label="Pilih foto"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
        >
          <Upload className="h-5 w-5" />
        </button>

        {captured ? (
          <button
            type="button"
            onClick={() => setCaptured(null)}
            className="h-12 rounded-2xl bg-violet-600 px-6 text-sm font-semibold text-white hover:bg-violet-500"
          >
            Foto Lagi
          </button>
        ) : (
          <button
            type="button"
            onClick={handleCapture}
            disabled={Boolean(errorMsg)}
            aria-label="Ambil foto"
            className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white/80 bg-white/20 text-white active:scale-95 disabled:opacity-40"
          >
            <span className="h-11 w-11 rounded-full bg-white" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
          aria-label="Ganti kamera"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
        >
          <RefreshCw className="h-5 w-5" />
        </button>
      </div>
    </ModalShell>
  );
};

/* ==================== GALLERY MODAL ==================== */
export const GalleryModal: React.FC<{
  photos: GalleryPhoto[];
  onUploadPhoto: (dataUrl: string, title: string) => Promise<void>;
  onDeletePhoto: (id: string) => Promise<void>;
  onSetWallpaper: (dataUrl: string) => Promise<void>;
  onClose: () => void;
}> = ({photos, onUploadPhoto, onDeletePhoto, onSetWallpaper, onClose}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [selected, setSelected] = useState<GalleryPhoto | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 1080, 0.78);
      await onUploadPhoto(dataUrl, file.name.replace(/\.[^.]+$/, '') || 'Foto Lokal');
      setNotice('Foto ditambahkan & dikompresi ringan.');
      window.setTimeout(() => setNotice(null), 2200);
    } catch {
      setNotice('Gagal memuat foto.');
    }
    e.target.value = '';
  };

  return (
    <ModalShell title="Galeri & Foto" subtitle={`${photos.length} foto lokal`} accent="text-indigo-300" onClose={onClose}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex min-h-[42px] items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Tambah Foto Lokal
        </button>
        {notice && <span className="truncate text-[11px] text-emerald-300">{notice}</span>}
      </div>

      <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />

      {selected ? (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
            <img
              src={selected.dataUrl}
              alt={selected.title}
              className="max-h-[420px] w-full object-contain"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{selected.title}</p>
              <p className="text-xs text-slate-400">
                {selected.source === 'default' ? 'Ilustrasi bawaan' : selected.source === 'camera' ? 'Dari Kamera' : 'Unggahan lokal'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="min-h-[40px] rounded-xl border border-slate-700 px-3 text-xs text-slate-200 hover:bg-slate-800"
            >
              Kembali
            </button>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={async () => {
                await onSetWallpaper(selected.dataUrl);
                setNotice('Wallpaper Lock Screen diperbarui!');
                window.setTimeout(() => setNotice(null), 2000);
              }}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-sky-600 text-xs font-semibold text-white hover:bg-sky-500"
            >
              <ImageIcon className="h-4 w-4" />
              Jadikan Wallpaper
            </button>
            {selected.source !== 'default' && (
              <button
                type="button"
                onClick={async () => {
                  await onDeletePhoto(selected.id);
                  setSelected(null);
                }}
                aria-label="Hapus foto"
                className="flex h-11 w-12 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {photos.map((photo) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setSelected(photo)}
              className="tile-press group relative aspect-square overflow-hidden rounded-2xl border border-slate-800 bg-slate-900"
            >
              <img
                src={photo.dataUrl}
                alt={photo.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </ModalShell>
  );
};

/* ==================== MUSIC MODAL ==================== */
export const MusicModal: React.FC<{
  tracks: AudioTrack[];
  localAudioMap: Record<string, StoredAudioRecord>;
  currentTrackId: string;
  isPlaying: boolean;
  volume: number;
  onSelectTrack: (trackId: string) => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onChangeVolume: (v: number) => void;
  onAddAudioFile: (file: File) => Promise<void>;
  onClose: () => void;
}> = ({
  tracks,
  currentTrackId,
  isPlaying,
  volume,
  onSelectTrack,
  onTogglePlay,
  onNext,
  onPrev,
  onChangeVolume,
  onAddAudioFile,
  onClose,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const current = tracks.find((t) => t.id === currentTrackId) || tracks[0];

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await onAddAudioFile(file);
    e.target.value = '';
  };

  return (
    <ModalShell title="Musik & Audio" subtitle="Putar file lokal atau audio fokus bawaan" accent="text-amber-300" onClose={onClose}>
      <div className="rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-500/15 via-slate-900 to-slate-950 p-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-500/25 text-amber-200">
            <Music className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-white">{current?.title || 'Tidak ada lagu'}</p>
            <p className="truncate text-xs text-slate-300">
              {current?.artist} · {current?.type === 'synth' ? 'Audio Fokus Offline' : 'File Lokal'}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Sebelumnya"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <SkipBack className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Jeda' : 'Putar'}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-500 text-slate-950 hover:bg-amber-400"
          >
            {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 translate-x-0.5" />}
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Berikutnya"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <SkipForward className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2.5">
          <Volume2 className="h-4 w-4 shrink-0 text-slate-300" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
            aria-label="Volume"
            className="h-1.5 flex-1 accent-amber-400"
          />
          <span className="w-8 text-right font-mono text-[11px] text-slate-300 tabular-nums">
            {Math.round(volume * 100)}%
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <h3 className="text-xs font-semibold text-slate-300">Daftar Putar ({tracks.length})</h3>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex min-h-[36px] items-center gap-1.5 rounded-xl bg-amber-500/20 px-3 text-xs font-semibold text-amber-200 hover:bg-amber-500/30"
        >
          <Upload className="h-3.5 w-3.5" />
          Tambah MP3/Audio
        </button>
        <input ref={fileRef} type="file" accept="audio/*" onChange={handleUpload} className="hidden" />
      </div>

      <div className="mt-2 space-y-1.5">
        {tracks.map((track) => {
          const active = track.id === currentTrackId;
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => onSelectTrack(track.id)}
              className={`flex min-h-[52px] w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition ${
                active
                  ? 'border-amber-400/40 bg-amber-500/15 text-white'
                  : 'border-slate-800 bg-slate-900/50 text-slate-200 hover:bg-slate-800/70'
              }`}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{track.title}</p>
                <p className="truncate text-[11px] text-slate-400">{track.artist}</p>
              </div>
              <span className="ml-2 text-xs text-amber-300">
                {active && isPlaying ? 'Diputar' : track.type === 'local' ? 'Lokal' : 'Fokus'}
              </span>
            </button>
          );
        })}
      </div>
    </ModalShell>
  );
};

/* ==================== CALENDAR / AGENDA MODAL ==================== */
export const CalendarModal: React.FC<{
  items: AgendaItem[];
  onAdd: (item: Omit<AgendaItem, 'id' | 'done'>) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}> = ({items, onAdd, onToggle, onDelete, onClose}) => {
  const [selectedDate, setSelectedDate] = useState(getTodayKey());
  const [viewMonth, setViewMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('09:00');
  const [category, setCategory] = useState<AgendaItem['category']>('keluarga');

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = new Intl.DateTimeFormat('id-ID', {month: 'long', year: 'numeric'}).format(viewMonth);

  const dayItems = items
    .filter((i) => i.date === selectedDate)
    .sort((a, b) => a.time.localeCompare(b.time));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd({date: selectedDate, time: time || '09:00', title: title.trim(), category});
    setTitle('');
  };

  return (
    <ModalShell title="Kalender & Agenda" subtitle={monthLabel} accent="text-sky-300" onClose={onClose}>
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setViewMonth(new Date(year, month - 1, 1))}
          aria-label="Bulan sebelumnya"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-slate-200 hover:bg-slate-800"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-sm font-semibold text-white">{monthLabel}</span>
        <button
          type="button"
          onClick={() => setViewMonth(new Date(year, month + 1, 1))}
          aria-label="Bulan berikutnya"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-slate-200 hover:bg-slate-800"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-400">
        {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d) => (
          <div key={d} className="py-1">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({length: firstDay}).map((_, idx) => (
          <div key={`empty-${idx}`} />
        ))}
        {Array.from({length: daysInMonth}).map((_, idx) => {
          const day = idx + 1;
          const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const isSelected = dateKey === selectedDate;
          const hasEvent = items.some((i) => i.date === dateKey);
          const isToday = dateKey === getTodayKey();
          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => setSelectedDate(dateKey)}
              className={`relative flex h-10 flex-col items-center justify-center rounded-xl font-mono text-xs tabular-nums transition ${
                isSelected
                  ? 'bg-sky-600 font-bold text-white'
                  : isToday
                    ? 'border border-sky-400/50 text-sky-200'
                    : 'text-slate-200 hover:bg-slate-800'
              }`}
            >
              {day}
              {hasEvent && (
                <span className={`mt-0.5 h-1 w-3 rounded-full ${isSelected ? 'bg-white' : 'bg-emerald-400'}`} />
              )}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-3">
        <p className="text-xs font-medium text-slate-300">Tambah agenda · {selectedDate}</p>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Judul agenda (mis. Antar anak sekolah)"
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-500"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-sky-500"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as AgendaItem['category'])}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-sky-500"
          >
            <option value="keluarga">Keluarga</option>
            <option value="ibadah">Ibadah</option>
            <option value="kerja">Kerja</option>
            <option value="pribadi">Pribadi</option>
          </select>
        </div>
        <button
          type="submit"
          className="h-10 w-full rounded-xl bg-sky-600 text-xs font-semibold text-white hover:bg-sky-500"
        >
          Simpan Agenda
        </button>
      </form>

      <div className="mt-3 space-y-1.5">
        {dayItems.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-400">Belum ada agenda pada tanggal ini.</p>
        ) : (
          dayItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/50 px-3 py-2.5"
            >
              <button
                type="button"
                onClick={() => onToggle(item.id)}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
              >
                {item.done ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                ) : (
                  <Circle className="h-5 w-5 shrink-0 text-slate-500" />
                )}
                <div className="min-w-0">
                  <p className={`truncate text-sm font-medium ${item.done ? 'text-slate-500 line-through' : 'text-white'}`}>
                    {item.title}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {item.time} · {item.category}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                aria-label="Hapus agenda"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </ModalShell>
  );
};

/* ==================== CALCULATOR MODAL ==================== */
export const CalculatorModal: React.FC<{onClose: () => void}> = ({onClose}) => {
  const [expr, setExpr] = useState('0');
  const [prev, setPrev] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [fresh, setFresh] = useState(true);

  const pressNum = (n: string) => {
    if (fresh) {
      setExpr(n === '.' ? '0.' : n);
      setFresh(false);
    } else if (n === '.' && expr.includes('.')) {
      return;
    } else {
      setExpr(expr === '0' && n !== '.' ? n : expr + n);
    }
  };

  const compute = (a: number, b: number, operator: string) => {
    if (operator === '+') return a + b;
    if (operator === '-') return a - b;
    if (operator === '×') return a * b;
    if (operator === '÷') return b === 0 ? 0 : a / b;
    return b;
  };

  const pressOp = (nextOp: string) => {
    const val = parseFloat(expr) || 0;
    if (prev !== null && op && !fresh) {
      const res = compute(prev, val, op);
      setExpr(String(Number(res.toFixed(8))));
      setPrev(res);
    } else {
      setPrev(val);
    }
    setOp(nextOp);
    setFresh(true);
  };

  const pressEquals = () => {
    if (prev === null || !op) return;
    const val = parseFloat(expr) || 0;
    const res = compute(prev, val, op);
    setExpr(String(Number(res.toFixed(8))));
    setPrev(null);
    setOp(null);
    setFresh(true);
  };

  const buttons = [
    ['C', '±', '%', '÷'],
    ['7', '8', '9', '×'],
    ['4', '5', '6', '-'],
    ['1', '2', '3', '+'],
    ['0', '.', '='],
  ];

  return (
    <ModalShell title="Kalkulator" accent="text-amber-300" onClose={onClose}>
      <div className="mb-3 rounded-2xl border border-slate-800 bg-slate-950 px-4 py-5 text-right">
        <p className="min-h-[18px] font-mono text-xs text-slate-400 tabular-nums">
          {prev !== null && op ? `${prev} ${op}` : ''}
        </p>
        <p className="mt-1 truncate font-clock text-5xl font-semibold text-white tabular-nums">
          {expr}
        </p>
      </div>
      <div className="space-y-2">
        {buttons.map((row, rIdx) => (
          <div key={rIdx} className="grid grid-cols-4 gap-2">
            {row.map((btn) => {
              const isZero = btn === '0';
              const isOp = ['÷', '×', '-', '+', '='].includes(btn);
              const isTop = ['C', '±', '%'].includes(btn);
              return (
                <button
                  key={btn}
                  type="button"
                  onClick={() => {
                    if (btn === 'C') {
                      setExpr('0');
                      setPrev(null);
                      setOp(null);
                      setFresh(true);
                    } else if (btn === '±') {
                      setExpr(String(-(parseFloat(expr) || 0)));
                    } else if (btn === '%') {
                      setExpr(String((parseFloat(expr) || 0) / 100));
                    } else if (btn === '=') {
                      pressEquals();
                    } else if (isOp) {
                      pressOp(btn);
                    } else {
                      pressNum(btn);
                    }
                  }}
                  className={`tile-press h-14 rounded-2xl font-mono text-lg font-semibold ${
                    isZero ? 'col-span-2' : ''
                  } ${
                    isOp
                      ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                      : isTop
                        ? 'bg-slate-700 text-white hover:bg-slate-600'
                        : 'bg-slate-800/80 text-white hover:bg-slate-700'
                  }`}
                >
                  {btn}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </ModalShell>
  );
};

/* ==================== TIMER & STOPWATCH MODAL ==================== */
export const TimerModal: React.FC<{onClose: () => void}> = ({onClose}) => {
  const [mode, setMode] = useState<'timer' | 'stopwatch'>('timer');
  const [timerSec, setTimerSec] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSec((s) => {
        if (s <= 1) {
          setTimerRunning(false);
          ambientEngine.playChime();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (!swRunning) return;
    const start = Date.now() - swMs;
    const id = window.setInterval(() => setSwMs(Date.now() - start), 50);
    return () => window.clearInterval(id);
  }, [swRunning]);

  const fmtTimer = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const fmtSw = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    const cs = Math.floor((ms % 1000) / 10);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  };

  return (
    <ModalShell title="Timer & Stopwatch" accent="text-sky-300" onClose={onClose}>
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-900 p-1">
        <button
          type="button"
          onClick={() => setMode('timer')}
          className={`min-h-[38px] rounded-lg text-xs font-semibold ${
            mode === 'timer' ? 'bg-sky-600 text-white' : 'text-slate-400'
          }`}
        >
          Timer
        </button>
        <button
          type="button"
          onClick={() => setMode('stopwatch')}
          className={`min-h-[38px] rounded-lg text-xs font-semibold ${
            mode === 'stopwatch' ? 'bg-sky-600 text-white' : 'text-slate-400'
          }`}
        >
          Stopwatch
        </button>
      </div>

      {mode === 'timer' ? (
        <div className="text-center">
          <p className="font-clock text-7xl font-semibold text-white tabular-nums">
            {fmtTimer(timerSec)}
          </p>
          <div className="mt-4 flex justify-center gap-2">
            {[60, 180, 300, 600].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSec(val);
                }}
                className="min-h-[38px] rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                {val / 60}m
              </button>
            ))}
          </div>
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSec(300);
              }}
              className="h-12 flex-1 rounded-2xl border border-slate-700 bg-slate-900 text-sm font-semibold text-slate-200"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="h-12 flex-1 rounded-2xl bg-sky-600 text-sm font-semibold text-white hover:bg-sky-500"
            >
              {timerRunning ? 'Jeda' : 'Mulai'}
            </button>
          </div>
        </div>
      ) : (
        <div className="text-center">
          <p className="font-clock text-6xl font-semibold text-white tabular-nums">
            {fmtSw(swMs)}
          </p>
          <div className="mt-6 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setSwRunning(false);
                setSwMs(0);
              }}
              className="h-12 flex-1 rounded-2xl border border-slate-700 bg-slate-900 text-sm font-semibold text-slate-200"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setSwRunning((r) => !r)}
              className="h-12 flex-1 rounded-2xl bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-500"
            >
              {swRunning ? 'Berhenti' : 'Mulai'}
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
};

/* ==================== FLASHLIGHT MODAL ==================== */
export const FlashlightModal: React.FC<{onClose: () => void}> = ({onClose}) => {
  const [tone, setTone] = useState<'white' | 'warm'>('white');
  const [torchOn, setTorchOn] = useState(false);
  const trackRef = useRef<MediaStreamTrack | null>(null);

  useEffect(() => {
    return () => {
      if (trackRef.current) {
        trackRef.current.stop();
        trackRef.current = null;
      }
    };
  }, []);

  const toggleHardwareTorch = async () => {
    try {
      if (torchOn && trackRef.current) {
        await (trackRef.current as MediaStreamTrack & {applyConstraints: (c: unknown) => Promise<void>}).applyConstraints({
          advanced: [{torch: false}],
        });
        trackRef.current.stop();
        trackRef.current = null;
        setTorchOn(false);
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment'}});
      const track = stream.getVideoTracks()[0];
      trackRef.current = track;
      await (track as MediaStreamTrack & {applyConstraints: (c: unknown) => Promise<void>}).applyConstraints({
        advanced: [{torch: true}],
      });
      setTorchOn(true);
    } catch {
      setTorchOn(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between p-6 pt-safe pb-safe ${
        tone === 'white' ? 'bg-white text-slate-900' : 'bg-amber-100 text-amber-950'
      }`}
    >
      <div className="flex items-center gap-2 text-xs font-semibold">
        <Flashlight className="h-4 w-4" />
        Layar Senter Aktif
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTone('white')}
            className={`min-h-[44px] rounded-xl px-4 text-xs font-semibold ${
              tone === 'white' ? 'bg-slate-900 text-white' : 'bg-black/10'
            }`}
          >
            Putih Terang
          </button>
          <button
            type="button"
            onClick={() => setTone('warm')}
            className={`min-h-[44px] rounded-xl px-4 text-xs font-semibold ${
              tone === 'warm' ? 'bg-amber-900 text-white' : 'bg-black/10'
            }`}
          >
            Hangat
          </button>
        </div>
        <button
          type="button"
          onClick={toggleHardwareTorch}
          className="min-h-[44px] rounded-xl bg-black/10 px-4 text-xs font-semibold hover:bg-black/20"
        >
          {torchOn ? 'Matikan Lampu Flash Belakang' : 'Coba Lampu Flash Belakang'}
        </button>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="h-12 w-full max-w-xs rounded-2xl bg-slate-900 text-sm font-semibold text-white"
      >
        Matikan & Kembali
      </button>
    </div>
  );
};

/* ==================== SETTINGS MODAL ==================== */
export const SettingsModal: React.FC<{
  settings: LauncherSettings;
  onUpdate: (patch: Partial<LauncherSettings>) => void;
  onUploadWallpaper: (file: File) => Promise<void>;
  onResetWallpaper: () => Promise<void>;
  onOpenApkGuide: () => void;
  canInstallPWA: boolean;
  isPWAInstalled: boolean;
  onInstallPWA: () => void;
  onClose: () => void;
}> = ({
  settings,
  onUpdate,
  onUploadWallpaper,
  onResetWallpaper,
  onOpenApkGuide,
  canInstallPWA,
  isPWAInstalled,
  onInstallPWA,
  onClose,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const accents: Array<{id: ClockAccent; label: string; swatch: string}> = [
    {id: 'sky', label: 'Biru', swatch: 'bg-sky-400'},
    {id: 'emerald', label: 'Hijau', swatch: 'bg-emerald-400'},
    {id: 'amber', label: 'Emas', swatch: 'bg-amber-400'},
    {id: 'rose', label: 'Koral', swatch: 'bg-rose-400'},
    {id: 'white', label: 'Putih', swatch: 'bg-slate-200'},
  ];

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await onUploadWallpaper(file);
    setNotice('Wallpaper dikompresi & disimpan.');
    window.setTimeout(() => setNotice(null), 2200);
    e.target.value = '';
  };

  return (
    <ModalShell title="Pengaturan" subtitle="Optimasi performa, wallpaper & adzan" accent="text-sky-300" onClose={onClose}>
      <div className="space-y-4">
        {/* Performance */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5">
          <h3 className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            Performa (itel City 100 · RAM 4 GB)
          </h3>
          <div className="mt-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-white">Mode Ringan (Lite Mode)</p>
              <p className="text-[11px] text-slate-400">
                Matikan efek blur & bayangan berat agar makin mulus dan hemat baterai.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.liteMode}
              onClick={() => onUpdate({liteMode: !settings.liteMode})}
              className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                settings.liteMode ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white transition-transform ${
                  settings.liteMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Lock screen & wallpaper */}
        <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5">
          <h3 className="text-xs font-semibold text-sky-300">Wallpaper & Jam Lock Screen</h3>
          <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-sky-600 text-xs font-semibold text-white hover:bg-sky-500"
            >
              <Upload className="h-4 w-4" />
              Ganti Wallpaper
            </button>
            <button
              type="button"
              onClick={async () => {
                await onResetWallpaper();
                setNotice('Kembali ke ilustrasi keluarga bawaan.');
                window.setTimeout(() => setNotice(null), 2000);
              }}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-700 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Bawaan
            </button>
          </div>
          {notice && <p className="text-[11px] text-emerald-300">{notice}</p>}

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-slate-200">Efek kedalaman jam (Depth Layer)</span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.depthEffect}
              onClick={() => onUpdate({depthEffect: !settings.depthEffect})}
              className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                settings.depthEffect ? 'bg-sky-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                  settings.depthEffect ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-200">Hapus latar stiker otomatis</span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.autoCutout}
              onClick={() => onUpdate({autoCutout: !settings.autoCutout})}
              className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                settings.autoCutout ? 'bg-sky-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                  settings.autoCutout ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div>
            <p className="mb-2 text-xs text-slate-300">Warna aksen jam Lock Screen</p>
            <div className="flex items-center gap-2">
              {accents.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => onUpdate({clockAccent: a.id})}
                  className={`flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border text-[11px] font-medium ${
                    settings.clockAccent === a.id
                      ? 'border-white bg-white/10 text-white'
                      : 'border-slate-700 text-slate-300'
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${a.swatch}`} />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Adzan city & method */}
        <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5">
          <h3 className="text-xs font-semibold text-emerald-300">Jadwal Adzan</h3>
          <div>
            <label className="text-[11px] text-slate-400">Kota</label>
            <select
              value={settings.city}
              onChange={(e) => onUpdate({city: e.target.value})}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            >
              {INDONESIAN_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] text-slate-400">Metode perhitungan</label>
            <select
              value={settings.prayerMethod}
              onChange={(e) => onUpdate({prayerMethod: Number(e.target.value)})}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            >
              {PRAYER_METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Install & GitHub APK */}
        <section className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5">
          <h3 className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <Smartphone className="h-4 w-4" />
            Pasang di HP & Build APK
          </h3>
          {canInstallPWA && !isPWAInstalled && (
            <button
              type="button"
              onClick={onInstallPWA}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <Download className="h-4 w-4" />
              Pasang sebagai Aplikasi (PWA)
            </button>
          )}
          <button
            type="button"
            onClick={onOpenApkGuide}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 text-xs font-semibold text-amber-100 hover:bg-amber-500/25"
          >
            Panduan Build APK via GitHub Actions
          </button>
        </section>
      </div>
    </ModalShell>
  );
};

/* ==================== GITHUB APK GUIDE MODAL ==================== */
export const ApkGuideModal: React.FC<{onClose: () => void}> = ({onClose}) => (
  <ModalShell title="Build APK via GitHub" subtitle="Siap diproses otomatis dengan Capacitor" accent="text-amber-300" onClose={onClose}>
    <div className="space-y-3 text-xs leading-relaxed text-slate-300">
      <p>
        Proyek ini sudah dilengkapi file <span className="font-mono text-white">capacitor.config.json</span>,{' '}
        <span className="font-mono text-white">manifest PWA</span>, dan workflow otomatis{' '}
        <span className="font-mono text-white">.github/workflows/build-apk.yml</span>.
      </p>
      <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5">
        <p className="font-semibold text-white">Langkah singkat jadi APK:</p>
        <ol className="list-decimal space-y-1.5 pl-4">
          <li>Export atau push proyek ini ke repositori GitHub Anda.</li>
          <li>Buka tab <strong>Actions</strong> di GitHub.</li>
          <li>Jalankan workflow <strong>Build Android APK</strong> (otomatis jalan setiap push ke <span className="font-mono">main</span>).</li>
          <li>Setelah selesai, unduh file <strong>app-debug.apk</strong> dari bagian <strong>Artifacts</strong>.</li>
          <li>Pasang langsung di itel City 100 Anda.</li>
        </ol>
      </div>
      <p className="text-[11px] text-slate-400">
        Tip: Untuk layar penuh tanpa bilah browser sebelum jadi APK, Anda juga bisa menekan menu Chrome “Tambahkan ke layar utama”.
      </p>
    </div>
  </ModalShell>
);
