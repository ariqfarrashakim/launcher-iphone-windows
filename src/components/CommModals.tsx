import React, {useState} from 'react';
import {
  Phone,
  MessageSquare,
  MessageCircle,
  Instagram,
  Delete,
  Plus,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  RefreshCw,
  MapPin,
  X,
} from 'lucide-react';
import {NextPrayerInfo, PrayerScheduleData, QuickContact} from '../types';
import {PRAYER_LIST_META, PRAYER_METHODS} from '../lib/prayerApi';

export const ModalShell: React.FC<{
  title: string;
  subtitle?: string;
  accent?: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({title, subtitle, accent = 'text-sky-300', onClose, children}) => (
  <div
    className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 sm:items-center sm:p-4"
    onClick={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}
  >
    <div className="sheet-glass flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-slate-700/60 shadow-2xl sm:rounded-3xl">
      <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-5 py-3.5">
        <div className="min-w-0">
          <h2 className={`truncate text-base font-bold ${accent}`}>{title}</h2>
          {subtitle && <p className="truncate text-xs text-slate-400">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/5 text-slate-200 hover:bg-white/10 active:scale-95"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4 pb-safe">{children}</div>
    </div>
  </div>
);

function normalizePhone(raw: string) {
  return raw.replace(/[^\d+]/g, '');
}

function toWaPhone(raw: string) {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

export const PrayerDetailModal: React.FC<{
  schedule: PrayerScheduleData | null;
  nextPrayer: NextPrayerInfo | null;
  methodId: number;
  isRefreshing: boolean;
  onRefresh: () => void;
  onOpenSettings: () => void;
  onClose: () => void;
}> = ({schedule, nextPrayer, methodId, isRefreshing, onRefresh, onOpenSettings, onClose}) => {
  const methodName = PRAYER_METHODS.find((m) => m.id === methodId)?.label || 'Kemenag RI';

  return (
    <ModalShell
      title={`Jadwal Adzan ${schedule?.city || 'Jakarta'}`}
      subtitle={`${methodName} · ${schedule?.hijriDate || ''}`}
      accent="text-emerald-300"
      onClose={onClose}
    >
      {nextPrayer && (
        <div className="mb-4 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4 text-center">
          <p className="text-xs font-medium text-emerald-200">
            Menuju waktu {nextPrayer.label} ({nextPrayer.isTomorrow ? 'Besok' : 'Hari ini'})
          </p>
          <p className="mt-1 font-clock text-5xl font-semibold text-white tabular-nums">
            {nextPrayer.time}
          </p>
          <p className="mt-1 font-mono text-sm font-semibold text-emerald-300 tabular-nums">
            -{nextPrayer.countdownText}
          </p>
        </div>
      )}

      <div className="divide-y divide-slate-800 rounded-2xl border border-slate-800 bg-slate-900/60">
        {PRAYER_LIST_META.map((item) => {
          const isNext = nextPrayer?.key === item.key;
          return (
            <div
              key={item.key}
              className={`flex items-center justify-between px-4 py-3.5 ${
                isNext ? 'bg-emerald-500/10' : ''
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className={`text-sm font-semibold ${isNext ? 'text-emerald-300' : 'text-slate-100'}`}>
                  {item.label}
                </span>
                {isNext && (
                  <span className="text-[11px] font-medium text-emerald-300">Berikutnya</span>
                )}
              </div>
              <span className="font-mono text-base font-semibold text-white tabular-nums">
                {schedule?.timings[item.key] || '--:--'}
              </span>
            </div>
          );
        })}
        <div className="flex items-center justify-between px-4 py-3 text-slate-400">
          <span className="text-xs">Terbit / Syuruq</span>
          <span className="font-mono text-xs tabular-nums">
            {schedule?.timings.Sunrise || '--:--'}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 text-xs text-slate-400">
        <span className="flex items-center gap-1.5 truncate">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          {schedule?.source === 'api' ? 'Tersimpan di cache harian' : 'Estimasi offline'}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[40px] rounded-xl border border-slate-700 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            Ubah Kota
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Segarkan
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

export const PhoneModal: React.FC<{
  contacts: QuickContact[];
  onAddContact: (c: Omit<QuickContact, 'id'>) => void;
  onDeleteContact: (id: string) => void;
  onClose: () => void;
}> = ({contacts, onAddContact, onDeleteContact, onClose}) => {
  const [number, setNumber] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('Keluarga');
  const [newPhone, setNewPhone] = useState('');

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
  const dialHref = number ? `tel:${normalizePhone(number)}` : undefined;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;
    onAddContact({name: newName.trim(), role: newRole.trim() || 'Kontak', phone: newPhone.trim()});
    setNewName('');
    setNewPhone('');
    setShowAdd(false);
  };

  return (
    <ModalShell title="Telepon" subtitle="Panggil cepat & kontak keluarga" accent="text-sky-300" onClose={onClose}>
      {/* Dialer display */}
      <div className="mb-3 flex min-h-[58px] items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/70 px-4">
        <input
          type="tel"
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          placeholder="Ketik nomor telepon..."
          className="w-full bg-transparent font-mono text-xl font-semibold tracking-wider text-white outline-none placeholder:text-slate-500"
        />
        {number && (
          <button
            type="button"
            onClick={() => setNumber((p) => p.slice(0, -1))}
            aria-label="Hapus digit"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800"
          >
            <Delete className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Keypad */}
      <div className="grid grid-cols-3 gap-2">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setNumber((p) => p + k)}
            className="tile-press flex h-12 items-center justify-center rounded-2xl bg-slate-800/70 font-mono text-lg font-semibold text-white hover:bg-slate-700/80"
          >
            {k}
          </button>
        ))}
      </div>

      <div className="mt-3">
        {dialHref ? (
          <a
            href={dialHref}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            <Phone className="h-4 w-4" />
            Hubungi {number}
          </a>
        ) : (
          <button
            type="button"
            disabled
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-slate-800 text-sm font-medium text-slate-400"
          >
            <Phone className="h-4 w-4" />
            Masukkan nomor untuk menelepon
          </button>
        )}
      </div>

      {/* Quick Contacts */}
      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-300">Kontak Cepat</h3>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="flex min-h-[36px] items-center gap-1 rounded-xl px-2.5 text-xs font-medium text-sky-300 hover:bg-white/5"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah
          </button>
        </div>

        {showAdd && (
          <form onSubmit={handleSave} className="mb-3 space-y-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-3">
            <input
              type="text"
              placeholder="Nama (mis. Mama)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-sky-500"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Label (Keluarga)"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-sky-500"
              />
              <input
                type="tel"
                placeholder="0812..."
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-sky-500"
              />
            </div>
            <button
              type="submit"
              className="h-10 w-full rounded-xl bg-sky-600 text-xs font-semibold text-white hover:bg-sky-500"
            >
              Simpan Kontak
            </button>
          </form>
        )}

        <div className="space-y-1.5">
          {contacts.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800/80 bg-slate-900/50 px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{c.name}</p>
                <p className="truncate text-xs text-slate-400">
                  {c.role} · <span className="font-mono tabular-nums">{c.phone}</span>
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={`tel:${normalizePhone(c.phone)}`}
                  aria-label={`Telepon ${c.name}`}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/30"
                >
                  <Phone className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={() => onDeleteContact(c.id)}
                  aria-label={`Hapus ${c.name}`}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ModalShell>
  );
};

export const SmsModal: React.FC<{
  contacts: QuickContact[];
  onClose: () => void;
}> = ({contacts, onClose}) => {
  const [phone, setPhone] = useState(contacts[0]?.phone || '');
  const [body, setBody] = useState('');

  const smsHref = `sms:${normalizePhone(phone)}${
    body.trim() ? `?body=${encodeURIComponent(body.trim())}` : ''
  }`;

  return (
    <ModalShell title="Pesan / SMS" subtitle="Kirim SMS cepat lewat aplikasi bawaan" accent="text-cyan-300" onClose={onClose}>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {contacts.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setPhone(c.phone)}
            className={`min-h-[36px] rounded-xl px-3 text-xs font-medium transition ${
              phone === c.phone
                ? 'bg-cyan-600 text-white'
                : 'border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      <label className="block text-xs font-medium text-slate-300">Nomor tujuan</label>
      <input
        type="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder="0812xxxxxxxx"
        className="mt-1.5 w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-3 font-mono text-sm text-white outline-none focus:border-cyan-500"
      />

      <label className="mt-3 block text-xs font-medium text-slate-300">Isi pesan</label>
      <textarea
        rows={4}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Tulis pesan SMS di sini..."
        className="mt-1.5 w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-3 text-sm text-white outline-none focus:border-cyan-500"
      />

      <a
        href={smsHref}
        className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-cyan-600 text-sm font-semibold text-white hover:bg-cyan-500"
      >
        <MessageSquare className="h-4 w-4" />
        Buka Aplikasi SMS
      </a>
    </ModalShell>
  );
};

export const WhatsAppModal: React.FC<{
  contacts: QuickContact[];
  defaultNumber: string;
  onSaveDefault: (num: string) => void;
  onClose: () => void;
}> = ({contacts, defaultNumber, onSaveDefault, onClose}) => {
  const [phone, setPhone] = useState(defaultNumber || contacts[0]?.phone || '');
  const [message, setMessage] = useState('Assalamualaikum, apa kabar?');
  const [copied, setCopied] = useState(false);

  const waNum = toWaPhone(phone);
  const waUrl = waNum
    ? `https://wa.me/${waNum}?text=${encodeURIComponent(message)}`
    : 'https://web.whatsapp.com';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(waUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <ModalShell title="WhatsApp" subtitle="Chat langsung tanpa perlu simpan nomor" accent="text-emerald-300" onClose={onClose}>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {contacts.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setPhone(c.phone);
              onSaveDefault(c.phone);
            }}
            className={`min-h-[36px] rounded-xl px-3 text-xs font-medium transition ${
              phone === c.phone
                ? 'bg-emerald-600 text-white'
                : 'border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      <label className="block text-xs font-medium text-slate-300">Nomor WhatsApp (08... / 628...)</label>
      <input
        type="tel"
        value={phone}
        onChange={(e) => {
          setPhone(e.target.value);
          onSaveDefault(e.target.value);
        }}
        placeholder="0812xxxxxxxx"
        className="mt-1.5 w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-3 font-mono text-sm text-white outline-none focus:border-emerald-500"
      />

      <label className="mt-3 block text-xs font-medium text-slate-300">Pesan cepat</label>
      <textarea
        rows={3}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        className="mt-1.5 w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-3 text-sm text-white outline-none focus:border-emerald-500"
      />

      <div className="mt-4 flex flex-col gap-2">
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-500"
        >
          <MessageCircle className="h-4 w-4" />
          Buka di WhatsApp
          <ExternalLink className="h-3.5 w-3.5 opacity-80" />
        </a>
        <button
          type="button"
          onClick={handleCopy}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-900 text-xs font-medium text-slate-200 hover:bg-slate-800"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Tautan disalin' : 'Salin tautan wa.me (fallback)'}
        </button>
      </div>
    </ModalShell>
  );
};

export const InstagramModal: React.FC<{
  handle: string;
  onSaveHandle: (handle: string) => void;
  onClose: () => void;
}> = ({handle, onSaveHandle, onClose}) => {
  const [input, setInput] = useState(handle);
  const [copied, setCopied] = useState(false);

  const cleanHandle = input.trim().replace(/^@/, '');
  const webUrl = cleanHandle
    ? `https://www.instagram.com/${encodeURIComponent(cleanHandle)}/`
    : 'https://www.instagram.com/';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(webUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <ModalShell title="Instagram" subtitle="Buka feed, reels, atau profil favorit" accent="text-rose-300" onClose={onClose}>
      <label className="block text-xs font-medium text-slate-300">Username pintasan (opsional)</label>
      <div className="mt-1.5 flex items-center rounded-2xl border border-slate-700 bg-slate-900 px-3.5">
        <span className="text-sm text-slate-400">@</span>
        <input
          type="text"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            onSaveHandle(e.target.value);
          }}
          placeholder="namapengguna"
          className="w-full bg-transparent py-3 pl-1 text-sm text-white outline-none placeholder:text-slate-500"
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <a
          href="https://www.instagram.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-500 to-fuchsia-600 text-sm font-semibold text-white"
        >
          <Instagram className="h-4 w-4" />
          Beranda IG
        </a>
        <a
          href={webUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-rose-400/35 bg-rose-500/15 text-sm font-semibold text-rose-100 hover:bg-rose-500/25"
        >
          Buka Profil
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <button
        type="button"
        onClick={handleCopy}
        className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-900 text-xs font-medium text-slate-200 hover:bg-slate-800"
      >
        {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
        {copied ? 'Tautan disalin' : `Salin tautan ${cleanHandle ? '@' + cleanHandle : 'Instagram'}`}
      </button>
      <p className="mt-3 text-center text-[11px] text-slate-400">
        Jika aplikasi Instagram terpasang di HP, sistem Android akan langsung membuka aplikasinya.
      </p>
    </ModalShell>
  );
};
