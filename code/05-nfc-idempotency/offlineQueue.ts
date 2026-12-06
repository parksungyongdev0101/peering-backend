import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { supabase } from './supabase';
import { insertTagEvent } from '@/lib/nfcEvents';
import { TagEvent } from '@/types';

const QUEUE_KEY = 'offline_tag_events_queue';

/** 예전 큐 항목(card_subtype 없음) 호환 */
function normalizeQueuedTagEvent(ev: TagEvent): TagEvent {
  const sv = ev.selected_value ?? {};
  const legacyType = ev.card_type;
  if (ev.card_subtype != null) return ev;

  if (legacyType === 'mood') {
    return {
      ...ev,
      card_type: 'mood',
      card_subtype: 'morning_emotion',
      card_pack: 'mood',
      selected_value: typeof sv.mood === 'string' ? { morning_emotion: sv.mood } : sv,
      is_sos: false,
    };
  }
  if (legacyType === 'mission') {
    return {
      ...ev,
      card_type: 'choice',
      card_subtype: 'today_goal',
      card_pack: 'choice',
      selected_value: typeof sv.mission === 'string' ? { today_goal: sv.mission } : sv,
      is_sos: false,
    };
  }
  if (legacyType === 'sos' || (typeof sv.sos === 'string' && sv.sos === 'triggered')) {
    return {
      ...ev,
      card_type: 'behavior',
      card_subtype: 'sos',
      card_pack: 'behavior',
      selected_value: { sos: 'triggered' },
      is_sos: true,
    };
  }
  return {
    ...ev,
    card_subtype: ev.card_subtype ?? 'morning_emotion',
    card_pack: ev.card_pack ?? ev.card_type,
    is_sos: ev.is_sos ?? false,
  };
}

function safeParseQueue(raw: string | null): TagEvent[] {
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error('저장된 기록 큐를 읽지 못했습니다.');
  return parsed;
}

// IDs identify retries; they are not authentication tokens.
function eventId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const n = Math.floor(Math.random() * 16);
    return (c === 'x' ? n : (n & 3) | 8).toString(16);
  });
}
let storageWork: Promise<unknown> = Promise.resolve();
function withQueue<T>(work: () => Promise<T>): Promise<T> {
  const next = storageWork.then(work, work);
  storageWork = next.catch(() => {});
  return next;
}

export async function queueEvent(event: TagEvent): Promise<void> {
  await withQueue(async () => {
    const queue = safeParseQueue(await AsyncStorage.getItem(QUEUE_KEY));
    queue.push({ ...event, client_event_id: event.client_event_id ?? eventId(),
      tagged_at: event.tagged_at ?? new Date().toISOString() });
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  });
}

let syncInFlight: Promise<void> | null = null;
export function syncQueue(): Promise<void> {
  if (syncInFlight) return syncInFlight;
  syncInFlight = (async () => {
    // Persist IDs for old queue entries before uploading, so retries keep the same identity.
    const snapshot = await withQueue(async () => {
      const queue = safeParseQueue(await AsyncStorage.getItem(QUEUE_KEY))
        .map(ev => ({ ...ev, client_event_id: ev.client_event_id ?? eventId() }));
      if (queue.length) await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
      return queue;
    });
    for (const event of snapshot) {
      try {
        await insertTagEvent(supabase, normalizeQueuedTagEvent(event));
      } catch {
        continue;
      }
      // Re-read current storage: new records and failed records must survive this acknowledgement.
      await withQueue(async () => {
        const current = safeParseQueue(await AsyncStorage.getItem(QUEUE_KEY));
        const remaining = current.filter(ev => ev.client_event_id !== event.client_event_id);
        if (remaining.length) await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
        else await AsyncStorage.removeItem(QUEUE_KEY);
      });
    }
  })().finally(() => { syncInFlight = null; });
  return syncInFlight;
}

export function startOfflineQueueListener(): () => void {
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  const unsubscribe = NetInfo.addEventListener((state) => {
    if (state.isConnected) {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => { void syncQueue().catch(() => {}); }, 2000);
    }
  });
  return () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    unsubscribe();
  };
}
