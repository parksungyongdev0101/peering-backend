import type { SupabaseClient } from '@supabase/supabase-js';
import type { TagEvent } from '@/types';

export async function insertTagEvent(supabase: SupabaseClient, event: TagEvent): Promise<void> {
  const taggedAt = event.tagged_at ?? new Date().toISOString();
  const { data, error } = await supabase.rpc('record_nfc_rewards', { p_events: [{
    student_id: event.student_id,
    school_id: event.school_id,
    card_type: event.card_type,
    card_subtype: event.card_subtype ?? null,
    card_pack: event.card_pack ?? null,
    selected_value: event.selected_value ?? {},
    miso_delta: event.miso_delta ?? 0,
    teacher_id: event.teacher_id ?? null,
    tagged_at: taggedAt,
    synced: true,
    client_event_id: event.client_event_id ?? null,
    timetable_slot_id: event.timetable_slot_id ?? null,
    current_period: event.current_period ?? null,
    current_subject: event.current_subject ?? null,
    is_sos: event.is_sos ?? false,
    is_positive_behavior: event.is_positive_behavior ?? null,
  }] });
  if (error) throw error;
  if (event.client_event_id && !data?.acknowledged_ids?.includes(event.client_event_id)) {
    throw new Error("서버가 기록 저장을 확인하지 못했습니다.");
  }
}
