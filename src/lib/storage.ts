import {GalleryPhoto} from '../types';

const DB_NAME = 'aetheros_launcher_db';
const DB_VERSION = 1;
const STORE_MEDIA = 'media';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA, {keyPath: 'id'});
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function idbPut<T extends {id: string}>(record: T): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    tx.objectStore(STORE_MEDIA).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbGet<T>(id: string): Promise<T | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readonly');
    const req = tx.objectStore(STORE_MEDIA).get(id);
    req.onsuccess = () => resolve((req.result as T) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function idbDelete(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    tx.objectStore(STORE_MEDIA).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbListByPrefix<T extends {id: string}>(prefix: string): Promise<T[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readonly');
    const req = tx.objectStore(STORE_MEDIA).getAll();
    req.onsuccess = () => {
      const items = (req.result as T[]) || [];
      resolve(items.filter((item) => item.id.startsWith(prefix)));
    };
    req.onerror = () => reject(req.error);
  });
}

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/**
 * Compress an uploaded or captured image using canvas so it stays lightweight
 * and safe for 4 GB RAM devices like itel City 100.
 */
export function compressImageFile(
  file: File | Blob,
  maxDimension = 1080,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung'));
      img.onload = () => {
        let {width, height} = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export async function saveGalleryPhoto(photo: GalleryPhoto): Promise<void> {
  await idbPut(photo);
}

export async function listGalleryPhotos(): Promise<GalleryPhoto[]> {
  try {
    const photos = await idbListByPrefix<GalleryPhoto>('photo_');
    return photos.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

export async function saveCustomWallpaper(dataUrl: string): Promise<void> {
  await idbPut({id: 'custom_wallpaper', dataUrl, updatedAt: Date.now()});
}

export async function getCustomWallpaper(): Promise<string | null> {
  try {
    const res = await idbGet<{id: string; dataUrl: string}>('custom_wallpaper');
    return res?.dataUrl ?? null;
  } catch {
    return null;
  }
}

export async function clearCustomWallpaper(): Promise<void> {
  try {
    await idbDelete('custom_wallpaper');
  } catch {
    // ignore
  }
}

export interface StoredAudioRecord {
  id: string;
  title: string;
  artist: string;
  durationSec: number;
  dataUrl: string;
  createdAt: number;
}

export async function saveAudioRecord(record: StoredAudioRecord): Promise<void> {
  await idbPut(record);
}

export async function listAudioRecords(): Promise<StoredAudioRecord[]> {
  try {
    const items = await idbListByPrefix<StoredAudioRecord>('audio_');
    return items.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}
