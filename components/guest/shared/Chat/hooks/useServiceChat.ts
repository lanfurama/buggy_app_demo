// TODO: new hook — extracted from components/ServiceChat.tsx (send/receive/polling logic)
// Responsibility: loads messages on mount, sends messages, drives adaptive polling refresh.
// Target: ≤90 lines
import type { ChatMessage } from '../types';

export const useServiceChat = (
  _roomNumber: string,
  _serviceType: string,
  _userRole: 'user' | 'staff' = 'user',
) => {
  // TODO: extract message load + send logic from components/ServiceChat.tsx
  // Import from ../chatService instead of ../../../../services/dataService
  return {
    messages: [] as ChatMessage[],
    isSending: false,
    sendMessage: async (_text: string) => {},
    refresh: () => {},
  };
};
