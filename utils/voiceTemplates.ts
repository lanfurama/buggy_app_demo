// utils/voiceTemplates.ts

export type VoiceEvent =
  // Single ride
  | 'NEW_RIDE_REQUEST'
  | 'HEADING_TO_PICKUP'
  | 'ON_TRIP'
  | 'GUEST_DROPPED_OFF'
  | 'RIDE_CANCELLED'
  // Merged ride
  | 'MERGE_SUGGESTION'
  | 'MERGE_ACCEPTED'
  | 'MERGED_GUEST_PICKED_UP'
  | 'MERGED_GUEST_DROPPED_OFF'
  | 'MERGED_ALL_COMPLETED'
  // Merged ride — context-aware (loop)
  | 'MERGED_NEXT_PICKUP'
  | 'MERGED_ALL_ONTRIP'
  | 'MERGED_REMAINING_ONTRIP'
  | 'MERGED_REMAINING_PICKUP'
  // Other
  | 'NEW_CHAT_MESSAGE'
  | 'WELCOME_SELECT_VEHICLE';

/** Events that need to loop until the driver takes action. */
export const LOOPING_EVENTS = new Set<VoiceEvent>([
  'NEW_RIDE_REQUEST',
  'MERGE_SUGGESTION',
  'MERGE_ACCEPTED',
  'MERGED_GUEST_PICKED_UP',
  'MERGED_NEXT_PICKUP',
  'MERGED_ALL_ONTRIP',
  'MERGED_REMAINING_ONTRIP',
  'MERGED_REMAINING_PICKUP',
  'HEADING_TO_PICKUP',
  'ON_TRIP',
  'NEW_CHAT_MESSAGE',
  'WELCOME_SELECT_VEHICLE',
]);

export const VOICE_TEMPLATES: Record<VoiceEvent, string> = {
  NEW_RIDE_REQUEST: '', // built dynamically by buildNewRideText()
  HEADING_TO_PICKUP: 'Đang đến đón khách, vui lòng đến điểm đón',
  ON_TRIP: 'Đã đón khách, vui lòng đưa khách đến điểm cuối',
  GUEST_DROPPED_OFF: 'Đã trả khách, cảm ơn bạn',
  RIDE_CANCELLED: 'Chuyến đã bị hủy',
  MERGE_SUGGESTION: 'Có gợi ý ghép chuyến',
  MERGE_ACCEPTED: 'Đã ghép chuyến, vui lòng đến đón khách',
  MERGED_GUEST_PICKED_UP: 'Đã đón khách, vui lòng đưa khách đến điểm cuối',
  MERGED_GUEST_DROPPED_OFF: 'Đã trả khách',
  MERGED_ALL_COMPLETED: 'Đã hoàn thành tất cả chuyến ghép, cảm ơn bạn',
  MERGED_NEXT_PICKUP: 'Đã đón khách, vui lòng đến đón khách tiếp theo',
  MERGED_ALL_ONTRIP: 'Đã đón tất cả khách, vui lòng đưa khách đến điểm cuối',
  MERGED_REMAINING_ONTRIP: 'Đã trả khách, vui lòng đưa khách còn lại đến điểm cuối',
  MERGED_REMAINING_PICKUP: 'Đã trả khách, vui lòng đến đón khách còn lại',
  NEW_CHAT_MESSAGE: 'Có tin nhắn mới từ khách',
  WELCOME_SELECT_VEHICLE: 'Chào bạn ngày mới, vui lòng chọn xe để bắt đầu hành trình',
};

// Notes keyword detection
const NOTE_KEYWORDS: Array<{ patterns: RegExp; label: string }> = [
  { patterns: /hành lý|luggage|vali/i, label: 'có hành lý' },
  { patterns: /em bé|baby|trẻ em|child/i, label: 'có em bé' },
  { patterns: /xe lăn|wheelchair/i, label: 'có xe lăn' },
];

export function buildNewRideText(guestCount?: number, notes?: string): string {
  const parts: string[] = ['Có khách mới'];

  if (guestCount && guestCount > 1) {
    parts.push(`số lượng ${guestCount}`);
  }

  if (notes) {
    for (const { patterns, label } of NOTE_KEYWORDS) {
      if (patterns.test(notes)) {
        parts.push(label);
      }
    }
  }

  return parts.join(', ');
}
