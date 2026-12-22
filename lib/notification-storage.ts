import fs from 'fs';
import path from 'path';
import { PushNotificationItem, PushSubscriber } from '@/types/notification';
import { db as firestoreDb, isFirebaseConfigured } from './firebase-db';
import { doc, getDoc, setDoc } from 'firebase/firestore/lite';
import { sanitizeNotifications } from './notifications-sanitizer';

const DATA_DIR = path.join(process.cwd(), 'data');
const SUBSCRIBERS_FILE = path.join(DATA_DIR, 'subscribers.json');
const NOTIFICATIONS_FILE = path.join(DATA_DIR, 'notifications.json');
const STATS_FILE = path.join(DATA_DIR, 'notification_stats.json');

const NOTIF_SETTINGS_ID = 'push_notifications_list';
const SUBS_SETTINGS_ID = 'push_subscribers_list';
const STATS_SETTINGS_ID = 'push_notification_stats';

export interface NotificationServerStats {
  totalSent: number;
  totalSubscribers: number;
  totalClicks: number;
  lastSentAt?: string;
}

function ensureDataDir(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch (err) {
    console.error('Failed to create data dir:', err);
  }
}

function readJson<T>(filePath: string, fallback: T): T {
  try {
    ensureDataDir();
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
  }
  return fallback;
}

function writeJson<T>(filePath: string, data: T): void {
  try {
    ensureDataDir();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error(`Error writing ${filePath}:`, err);
  }
}

let memoryNotifications: PushNotificationItem[] | null = null;

export const NotificationServerStore = {
  // SUBSCRIBERS
  getSubscribers: async (): Promise<PushSubscriber[]> => {
    if (isFirebaseConfigured()) {
      try {
        const snap = await getDoc(doc(firestoreDb, 'settings', SUBS_SETTINGS_ID));
        if (snap.exists() && Array.isArray(snap.data()?.data)) {
          return snap.data().data as PushSubscriber[];
        }
      } catch (e) {
        console.warn('Firestore getSubscribers fallback:', e);
      }
    }
    return readJson<PushSubscriber[]>(SUBSCRIBERS_FILE, []);
  },

  addOrUpdateSubscriber: async (sub: PushSubscriber): Promise<{ subscribers: PushSubscriber[]; count: number }> => {
    const list = await NotificationServerStore.getSubscribers();
    const existingIndex = list.findIndex(
      (s) => s.id === sub.id || (s.endpoint && s.endpoint === sub.endpoint)
    );

    if (existingIndex >= 0) {
      list[existingIndex] = {
        ...list[existingIndex],
        ...sub,
        lastActiveAt: new Date().toISOString(),
      };
    } else {
      list.unshift({
        ...sub,
        subscribedAt: sub.subscribedAt || new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
      });
    }

    // Save locally
    writeJson(SUBSCRIBERS_FILE, list);

    // Save to Firebase Firestore
    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(firestoreDb, 'settings', SUBS_SETTINGS_ID), { data: list });
      } catch (e) {
        console.error('Failed to save subscribers to Firestore:', e);
      }
    }

    return { subscribers: list, count: list.length };
  },

  saveSubscribers: async (subs: PushSubscriber[]): Promise<void> => {
    writeJson(SUBSCRIBERS_FILE, subs);
    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(firestoreDb, 'settings', SUBS_SETTINGS_ID), { data: subs });
      } catch (e) {
        console.error('Failed to save subscribers to Firestore:', e);
      }
    }
  },

  removeSubscriber: async (id: string): Promise<{ count: number }> => {
    const list = await NotificationServerStore.getSubscribers();
    const filtered = list.filter((s) => s.id !== id);

    writeJson(SUBSCRIBERS_FILE, filtered);

    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(firestoreDb, 'settings', SUBS_SETTINGS_ID), { data: filtered });
      } catch (e) {
        console.error('Failed to remove subscriber in Firestore:', e);
      }
    }

    return { count: filtered.length };
  },

  removeSubscribersByEndpoints: async (endpoints: string[]): Promise<{ count: number }> => {
    if (!endpoints || endpoints.length === 0) return { count: 0 };
    const deadSet = new Set(endpoints);
    const list = await NotificationServerStore.getSubscribers();
    const filtered = list.filter((s) => {
      const ep = s.endpoint || s.subscription?.endpoint;
      return !ep || !deadSet.has(ep);
    });

    writeJson(SUBSCRIBERS_FILE, filtered);

    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(firestoreDb, 'settings', SUBS_SETTINGS_ID), { data: filtered });
      } catch (e) {
        console.error('Failed to prune dead subscribers in Firestore:', e);
      }
    }

    return { count: filtered.length };
  },


  // NOTIFICATIONS
  getNotifications: async (allowFirestoreFallback = true): Promise<PushNotificationItem[]> => {
    let local = readJson<PushNotificationItem[]>(NOTIFICATIONS_FILE, []);
    if ((!local || local.length === 0) && allowFirestoreFallback && isFirebaseConfigured()) {
      try {
        const snap = await getDoc(doc(firestoreDb, 'settings', NOTIF_SETTINGS_ID));
        if (snap.exists() && Array.isArray(snap.data()?.data)) {
          local = snap.data().data as PushNotificationItem[];
          if (local.length > 0) {
            writeJson(NOTIFICATIONS_FILE, local);
          }
        }
      } catch (e) {
        console.warn('Firestore getNotifications fallback error:', e);
      }
    }
    const { items } = sanitizeNotifications(Array.isArray(local) ? local : []);
    return items;
  },

  syncFromFirestore: async (): Promise<{ count: number; items: PushNotificationItem[] }> => {
    let items: PushNotificationItem[] = [];
    if (isFirebaseConfigured()) {
      try {
        const snap = await getDoc(doc(firestoreDb, 'settings', NOTIF_SETTINGS_ID));
        if (snap.exists() && Array.isArray(snap.data()?.data)) {
          items = snap.data().data as PushNotificationItem[];
        }
      } catch (e) {
        console.error('Failed to sync notifications from Firestore:', e);
      }
    }
    if (items.length > 0) {
      // Merge with existing local notifications by id
      const current = readJson<PushNotificationItem[]>(NOTIFICATIONS_FILE, []);
      const existingIds = new Set(items.map((i) => i.id));
      const extraLocal = current.filter((c) => !existingIds.has(c.id));
      const merged = [...items, ...extraLocal];
      const sanitized = sanitizeNotifications(merged).items;
      writeJson(NOTIFICATIONS_FILE, sanitized);
      return { count: sanitized.length, items: sanitized };
    }
    const current = sanitizeNotifications(readJson<PushNotificationItem[]>(NOTIFICATIONS_FILE, [])).items;
    return { count: current.length, items: current };
  },

  saveNotifications: async (items: PushNotificationItem[]): Promise<void> => {
    memoryNotifications = items;
    writeJson(NOTIFICATIONS_FILE, items);
    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(firestoreDb, 'settings', NOTIF_SETTINGS_ID), { data: items });
      } catch (e) {
        console.error('Failed to save notifications to Firestore:', e);
      }
    }
  },

  deleteNotification: async (id: string): Promise<{ count: number }> => {
    const list = await NotificationServerStore.getNotifications();
    const filtered = list.filter((n) => n.id !== id);
    await NotificationServerStore.saveNotifications(filtered);
    return { count: filtered.length };
  },

  clearNotifications: async (): Promise<void> => {
    await NotificationServerStore.saveNotifications([]);
  },

  addNotification: async (item: PushNotificationItem): Promise<{ notification: PushNotificationItem; totalSent: number }> => {
    const list = await NotificationServerStore.getNotifications();
    list.unshift(item);
    await NotificationServerStore.saveNotifications(list);

    // Update Stats
    const stats = await NotificationServerStore.getStats();
    stats.totalSent = (stats.totalSent || 0) + 1;
    stats.lastSentAt = item.sentAt;

    writeJson(STATS_FILE, stats);
    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(firestoreDb, 'settings', STATS_SETTINGS_ID), { data: stats });
      } catch (e) {
        console.error('Failed to save stats to Firestore:', e);
      }
    }

    return { notification: item, totalSent: stats.totalSent };
  },

  getStats: async (): Promise<NotificationServerStats> => {
    let stats: NotificationServerStats = { totalSent: 0, totalSubscribers: 0, totalClicks: 0 };
    if (isFirebaseConfigured()) {
      try {
        const snap = await getDoc(doc(firestoreDb, 'settings', STATS_SETTINGS_ID));
        if (snap.exists() && snap.data()?.data) {
          stats = snap.data().data as NotificationServerStats;
        }
      } catch (e) {
        console.warn('Firestore getStats fallback:', e);
      }
    }
    if (!stats || typeof stats.totalSent !== 'number') {
      stats = readJson<NotificationServerStats>(STATS_FILE, { totalSent: 0, totalSubscribers: 0, totalClicks: 0 });
    }

    const subscribers = await NotificationServerStore.getSubscribers();
    const notifications = await NotificationServerStore.getNotifications();

    return {
      totalSent: Math.max(stats.totalSent || 0, notifications.length),
      totalSubscribers: subscribers.length,
      totalClicks: stats.totalClicks || 0,
      lastSentAt: stats.lastSentAt || (notifications[0] ? notifications[0].sentAt : undefined),
    };
  },
};
