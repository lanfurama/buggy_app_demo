// ─── Chat / Messaging Operations ─────────────────────────────────────────────
// Extracted from services/dataService.ts — service-scoped chat path.
// Used by shared/Chat hooks (useServiceChat, useChatUnread).
import { apiClient } from '../../../../services/apiClient';
import type { ChatMessage } from './types';

const mapMsg = (m: any): ChatMessage => ({
  id: m.id.toString(),
  role: m.role === 'model' ? 'staff' : m.role,
  text: m.text,
  translatedText: m.translated_text ?? null,
  targetLanguage: m.target_language ?? null,
  timestamp: m.created_at ? new Date(m.created_at).getTime() : undefined,
  serviceType: m.service_type,
});

/** Fetch messages for a room + service type. */
export const getServiceMessages = async (
  roomNumber: string,
  service: string,
): Promise<ChatMessage[]> => {
  const rows = await apiClient.get<any[]>(
    `/chat-messages/room/${roomNumber}?service_type=${service}`,
  );
  return rows.map(mapMsg);
};

/** Send a chat message. */
export const sendServiceMessage = async (
  roomNumber: string,
  service: string,
  text: string,
  senderRole: 'user' | 'staff' = 'user',
  translatedText?: string,
  targetLanguage?: string,
): Promise<void> => {
  const savedUser = localStorage.getItem('furama_user');
  const userId = savedUser ? (JSON.parse(savedUser).id ?? null) : null;
  await apiClient.post('/chat-messages', {
    role: senderRole === 'staff' ? 'model' : 'user',
    text,
    user_id: userId,
    room_number: roomNumber,
    service_type: service,
    translated_text: translatedText,
    target_language: targetLanguage,
  });
};

/** Mark messages as read up to a given messageId. */
export const markServiceMessagesAsRead = async (
  roomNumber: string,
  service: string,
  messageId: number,
  userRole: 'user' | 'staff',
): Promise<void> => {
  await apiClient.post(`/chat-messages/room/${roomNumber}/mark-read`, {
    service_type: service,
    message_id: messageId,
    user_role: userRole,
  });
};

/** Return unread count for the given room + service + role. */
export const getServiceUnreadCount = async (
  roomNumber: string,
  service: string,
  userRole: 'user' | 'staff',
): Promise<number> => {
  const res = await apiClient.get<{ unreadCount: number }>(
    `/chat-messages/room/${roomNumber}/unread?service_type=${service}&user_role=${userRole}`,
  );
  return res.unreadCount ?? 0;
};
