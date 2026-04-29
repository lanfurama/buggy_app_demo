import { useState, useEffect, useCallback } from 'react';
import { ChatMessage, ServiceRequest } from '../../../types';
import { getAllChatMessages, getGuestHistory, clearGuestMessages } from '../../../services/dataService';

export function useGuestData(isGuest: boolean) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);

  const getRoomNumber = useCallback((): string | null => {
    if (!isGuest) return null;
    try {
      const savedUser = localStorage.getItem('furama_user');
      if (savedUser) return JSON.parse(savedUser).roomNumber || null;
    } catch {}
    return null;
  }, [isGuest]);

  const loadData = useCallback(async () => {
    if (!isGuest) return;
    const roomNumber = getRoomNumber();
    if (!roomNumber) return;
    try {
      const [allMsgs, allReqs] = await Promise.all([
        getAllChatMessages(roomNumber),
        getGuestHistory(roomNumber),
      ]);
      setMessages(allMsgs);
      setRequests(allReqs);
    } catch (error) {
      console.error('Failed to load concierge data:', error);
    }
  }, [isGuest, getRoomNumber]);

  const clearMessages = useCallback(async () => {
    const roomNumber = getRoomNumber();
    if (!roomNumber) { setMessages([]); return; }
    try {
      await clearGuestMessages(roomNumber);
    } catch (error) {
      console.error('Failed to clear messages:', error);
    }
    setMessages([]);
  }, [getRoomNumber]);

  useEffect(() => {
    if (!isGuest) return;
    loadData();
    const interval = setInterval(loadData, 8000);
    return () => clearInterval(interval);
  }, [isGuest, loadData]);

  return { messages, setMessages, requests, getRoomNumber, loadData, clearMessages };
}
