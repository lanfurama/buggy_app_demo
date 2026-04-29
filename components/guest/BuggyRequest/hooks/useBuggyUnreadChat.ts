// Migrated from hooks/useBuggyUnreadChat.ts
// Adaptive polling for unread buggy-chat count; fires callback on new messages.
import { useState, useRef } from 'react';
import type { RideRequest } from '../types';
import { getServiceUnreadCount } from '../../shared/Chat/chatService';
import { useAdaptivePolling } from '../../../../hooks/useAdaptivePolling';

interface Params {
  roomNumber: string;
  activeRide: RideRequest | null | undefined;
  showChat: boolean;
  onNewMessage: () => void;
}

export const useBuggyUnreadChat = ({ roomNumber, activeRide, showChat, onNewMessage }: Params) => {
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const prevCountRef = useRef(0);

  useAdaptivePolling(async () => {
    if (showChat || !activeRide) {
      if (showChat) { setUnreadChatCount(0); prevCountRef.current = 0; }
      return;
    }
    try {
      const raw = await getServiceUnreadCount(roomNumber, 'BUGGY', 'user');
      const count = typeof raw === 'number' ? raw : (raw as any).unreadCount ?? 0;
      if (count > prevCountRef.current) onNewMessage();
      setUnreadChatCount(count);
      prevCountRef.current = count;
    } catch { /* silent */ }
  }, { enabled: !!activeRide && !showChat, activeInterval: 5000, idleInterval: 15_000 });

  return { unreadChatCount, setUnreadChatCount };
};
