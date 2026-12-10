import {
  ref,
  onValue,
  set,
  update,
  remove,
  runTransaction,
  get,
} from 'firebase/database';
import { db, isFirebaseConfigured } from '../config/firebase';
import {
  type Memorial,
  type SiteSettings,
  type TributeEntry,
  type CandleEntry,
  type GalleryPhoto,
  DEFAULT_SITE_SETTINGS,
} from '../types/memorial';

const LOCAL_MEMORIALS_KEY = 'er_memorials_store_v1';
const LOCAL_SETTINGS_KEY = 'er_site_settings_v1';
const LOCAL_EVENT_NAME = 'er_realtime_store_updated';

function readLocalMemorials(): Record<string, Memorial> {
  try {
    const raw = localStorage.getItem(LOCAL_MEMORIALS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, Memorial>;
  } catch {
    return {};
  }
}

function writeLocalMemorials(data: Record<string, Memorial>): void {
  try {
    localStorage.setItem(LOCAL_MEMORIALS_KEY, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent(LOCAL_EVENT_NAME));
  } catch {
    // ignore storage quota errors
  }
}

function readLocalSettings(): SiteSettings {
  try {
    const raw = localStorage.getItem(LOCAL_SETTINGS_KEY);
    if (!raw) return DEFAULT_SITE_SETTINGS;
    return { ...DEFAULT_SITE_SETTINGS, ...(JSON.parse(raw) as Partial<SiteSettings>) };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

function writeLocalSettings(settings: SiteSettings): void {
  try {
    localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent(LOCAL_EVENT_NAME));
  } catch {
    // ignore storage errors
  }
}

export function generateSlug(fullName: string, place?: string): string {
  const combined = `${fullName} ${place || ''}`.trim().toLowerCase();
  const clean = combined
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return clean || `memorial-${Date.now().toString(36)}`;
}

export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function subscribeToMemorials(
  callback: (memorials: Memorial[]) => void
): () => void {
  if (isFirebaseConfigured && db) {
    const memorialsRef = ref(db, 'memorials');
    const unsubscribe = onValue(
      memorialsRef,
      (snapshot) => {
        const val = snapshot.val() as Record<string, Memorial> | null;
        if (!val) {
          callback([]);
          return;
        }
        const list = Object.values(val).sort(
          (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
        );
        callback(list);
      },
      () => {
        const local = Object.values(readLocalMemorials()).sort(
          (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
        );
        callback(local);
      }
    );
    return unsubscribe;
  }

  const notifyLocal = () => {
    const local = Object.values(readLocalMemorials()).sort(
      (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
    );
    callback(local);
  };

  notifyLocal();
  window.addEventListener(LOCAL_EVENT_NAME, notifyLocal);
  window.addEventListener('storage', notifyLocal);
  return () => {
    window.removeEventListener(LOCAL_EVENT_NAME, notifyLocal);
    window.removeEventListener('storage', notifyLocal);
  };
}

export function subscribeToSiteSettings(
  callback: (settings: SiteSettings) => void
): () => void {
  if (isFirebaseConfigured && db) {
    const settingsRef = ref(db, 'siteSettings');
    const unsubscribe = onValue(
      settingsRef,
      (snapshot) => {
        const val = snapshot.val() as Partial<SiteSettings> | null;
        callback({ ...DEFAULT_SITE_SETTINGS, ...(val || {}) });
      },
      () => {
        callback(readLocalSettings());
      }
    );
    return unsubscribe;
  }

  const notifyLocal = () => {
    callback(readLocalSettings());
  };

  notifyLocal();
  window.addEventListener(LOCAL_EVENT_NAME, notifyLocal);
  window.addEventListener('storage', notifyLocal);
  return () => {
    window.removeEventListener(LOCAL_EVENT_NAME, notifyLocal);
    window.removeEventListener('storage', notifyLocal);
  };
}

export async function saveMemorial(memorial: Memorial): Promise<void> {
  const updated: Memorial = {
    ...memorial,
    updatedAt: Date.now(),
  };

  if (isFirebaseConfigured && db) {
    await set(ref(db, `memorials/${updated.id}`), updated);
  }
  const all = readLocalMemorials();
  all[updated.id] = updated;
  writeLocalMemorials(all);
}

export async function deleteMemorial(memorialId: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await remove(ref(db, `memorials/${memorialId}`));
  }
  const all = readLocalMemorials();
  delete all[memorialId];
  writeLocalMemorials(all);
}

export async function lightCandleForMemorial(
  memorialId: string,
  visitorName: string,
  visitorCity?: string
): Promise<CandleEntry> {
  const candleId = `candle_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const candleEntry: CandleEntry = {
    id: candleId,
    visitorName: visitorName.trim() || 'A Well-Wisher',
    visitorCity: visitorCity?.trim() || '',
    litAt: Date.now(),
  };

  if (isFirebaseConfigured && db) {
    const countRef = ref(db, `memorials/${memorialId}/candleCount`);
    await runTransaction(countRef, (current) => (Number(current) || 0) + 1);
    await set(ref(db, `memorials/${memorialId}/candles/${candleId}`), candleEntry);
    await update(ref(db, `memorials/${memorialId}`), { updatedAt: Date.now() });
  }

  const all = readLocalMemorials();
  if (all[memorialId]) {
    const mem = all[memorialId];
    mem.candleCount = (Number(mem.candleCount) || 0) + 1;
    mem.candles = { ...(mem.candles || {}), [candleId]: candleEntry };
    mem.updatedAt = Date.now();
    writeLocalMemorials(all);
  }

  return candleEntry;
}

export async function adjustMemorialCandleCount(
  memorialId: string,
  newCount: number
): Promise<void> {
  const sanitized = Math.max(0, Math.floor(newCount));
  if (isFirebaseConfigured && db) {
    await update(ref(db, `memorials/${memorialId}`), {
      candleCount: sanitized,
      updatedAt: Date.now(),
    });
  }
  const all = readLocalMemorials();
  if (all[memorialId]) {
    all[memorialId].candleCount = sanitized;
    all[memorialId].updatedAt = Date.now();
    writeLocalMemorials(all);
  }
}

export async function postTribute(
  memorialId: string,
  tributeData: {
    authorName: string;
    relationship?: string;
    location?: string;
    message: string;
  },
  requireApproval: boolean
): Promise<TributeEntry> {
  const tributeId = `trib_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const entry: TributeEntry = {
    id: tributeId,
    memorialId,
    authorName: tributeData.authorName.trim(),
    relationship: tributeData.relationship?.trim() || '',
    location: tributeData.location?.trim() || '',
    message: tributeData.message.trim(),
    status: requireApproval ? 'pending' : 'approved',
    createdAt: Date.now(),
  };

  if (isFirebaseConfigured && db) {
    await set(ref(db, `memorials/${memorialId}/tributes/${tributeId}`), entry);
    await update(ref(db, `memorials/${memorialId}`), { updatedAt: Date.now() });
  }

  const all = readLocalMemorials();
  if (all[memorialId]) {
    const mem = all[memorialId];
    mem.tributes = { ...(mem.tributes || {}), [tributeId]: entry };
    mem.updatedAt = Date.now();
    writeLocalMemorials(all);
  }

  return entry;
}

export async function updateTributeStatus(
  memorialId: string,
  tributeId: string,
  status: 'approved' | 'pending'
): Promise<void> {
  if (isFirebaseConfigured && db) {
    await update(ref(db, `memorials/${memorialId}/tributes/${tributeId}`), {
      status,
    });
  }
  const all = readLocalMemorials();
  if (all[memorialId]?.tributes?.[tributeId]) {
    all[memorialId].tributes![tributeId].status = status;
    writeLocalMemorials(all);
  }
}

export async function deleteTribute(
  memorialId: string,
  tributeId: string
): Promise<void> {
  if (isFirebaseConfigured && db) {
    await remove(ref(db, `memorials/${memorialId}/tributes/${tributeId}`));
  }
  const all = readLocalMemorials();
  if (all[memorialId]?.tributes) {
    delete all[memorialId].tributes![tributeId];
    writeLocalMemorials(all);
  }
}

export async function addGalleryPhoto(
  memorialId: string,
  photo: Omit<GalleryPhoto, 'id' | 'createdAt'>
): Promise<GalleryPhoto> {
  const photoId = `photo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const entry: GalleryPhoto = {
    id: photoId,
    url: photo.url,
    caption: photo.caption.trim(),
    albumName: photo.albumName.trim() || 'Cherished Memories',
    createdAt: Date.now(),
  };

  if (isFirebaseConfigured && db) {
    await set(ref(db, `memorials/${memorialId}/photos/${photoId}`), entry);
    await update(ref(db, `memorials/${memorialId}`), { updatedAt: Date.now() });
  }

  const all = readLocalMemorials();
  if (all[memorialId]) {
    const mem = all[memorialId];
    mem.photos = { ...(mem.photos || {}), [photoId]: entry };
    mem.updatedAt = Date.now();
    writeLocalMemorials(all);
  }

  return entry;
}

export async function removeGalleryPhoto(
  memorialId: string,
  photoId: string
): Promise<void> {
  if (isFirebaseConfigured && db) {
    await remove(ref(db, `memorials/${memorialId}/photos/${photoId}`));
  }
  const all = readLocalMemorials();
  if (all[memorialId]?.photos) {
    delete all[memorialId].photos![photoId];
    writeLocalMemorials(all);
  }
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  if (isFirebaseConfigured && db) {
    await set(ref(db, 'siteSettings'), settings);
  }
  writeLocalSettings(settings);
}

export async function getMemorialBySlug(slug: string): Promise<Memorial | null> {
  if (isFirebaseConfigured && db) {
    try {
      const snapshot = await get(ref(db, 'memorials'));
      const val = snapshot.val() as Record<string, Memorial> | null;
      if (val) {
        const found = Object.values(val).find((m) => m.slug === slug);
        if (found) return found;
      }
    } catch {
      // fall through to local store
    }
  }
  const all = Object.values(readLocalMemorials());
  return all.find((m) => m.slug === slug) || null;
}
