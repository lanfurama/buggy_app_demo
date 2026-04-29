// Polls for unread service chat messages while chat panel is closed and an active ride exists
import { useState, useRef } from 'react';
import { RideRequest } from '../types';
import { getServiceUnreadCount } from '../services/dataService';
import { useAdaptivePolling } from './useAdaptivePolling';

interface Params {
  roomNumber: string;
  activeRide: RideRequest | null;
  showChat: boolean;
  onNewMessage: () => void;
}

export function useBuggyUnreadChat({ roomNumber, activeRide, showChat, onNewMessage }: Params) {
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const prevUnreadCountRef = useRef(0);

  useAdaptivePolling(async () => {
    if (showChat || !activeRide) {
      if (showChat) {
        setUnreadChatCount(0);
        prevUnreadCountRef.current = 0;
      }
      return;
    }
    try {
      const countObj = await getServiceUnreadCount(roomNumber, 'BUGGY', 'user');
      const count = typeof countObj === 'number' ? countObj : (countObj as any).unreadCount || 0;
      if (count > prevUnreadCountRef.current) {
        onNewMessage();
      }
      setUnreadChatCount(count);
      prevUnreadCountRef.current = count;
    } catch (error) {
      console.error('Failed to fetch unread chat count:', error);
    }
  }, {
    enabled: !!activeRide && !showChat,
    activeInterval: 5000,
    idleInterval: 15000,
  });

  return { unreadChatCount, setUnreadChatCount };
}
