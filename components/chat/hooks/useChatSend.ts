import React, { useRef } from 'react';
import { ChatMessage } from '../../../types';
import { useTranslation } from '../../../contexts/LanguageContext';
import { apiClient } from '../../../services/apiClient';
import { deriveAiStatusFromError } from './useAiStatus';
import type { AiStatus } from '../types';

interface UseChatSendParams {
  isGuest: boolean;
  input: string;
  setInput: (v: string) => void;
  isLoading: boolean;
  setIsLoading: (v: boolean) => void;
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  setAiStatus: (s: AiStatus) => void;
  getRoomNumber: () => string | null;
  loadData: () => void;
  scrollRef: React.RefObject<HTMLDivElement | null>;
}

export function useChatSend(params: UseChatSendParams) {
  const { isGuest, input, setInput, isLoading, setIsLoading, setMessages, setAiStatus, getRoomNumber, loadData, scrollRef } = params;
  const { t } = useTranslation();

  const getErrorText = (status: 'limited' | 'config_error' | 'error') => {
    if (status === 'limited') return t('ai_quota_limited_msg') || 'AI service has reached its daily limit.';
    if (status === 'config_error') return t('ai_config_error_msg') || 'AI service is not configured.';
    return t('ai_error_msg') || 'Sorry, I could not process your request.';
  };

  const handleSend = async (textToSend?: string) => {
    const userInput = textToSend || input.trim();
    if (!userInput || isLoading) return;
    if (!textToSend) setInput('');
    setIsLoading(true);

    // Optimistic user message
    setMessages(prev => [...prev, { id: `opt-${Date.now()}`, role: 'user', text: userInput, serviceType: 'GENERAL', timestamp: Date.now() } as any]);
    setTimeout(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }); }, 50);

    if (isGuest) {
      const roomNumber = getRoomNumber();
      if (!roomNumber) { setIsLoading(false); return; }
      try {
        // Save user message first, then call AI — ensures DB timestamp order is always correct
        await apiClient.post('/chat-messages', {
          role: 'user', text: userInput, room_number: roomNumber, service_type: 'GENERAL',
        }).catch(() => {}); // swallow save errors — message is already shown optimistically

        const result = await apiClient.post<{ answer: string; blocks?: any[]; category?: string }>(
          '/chatbot/guest/chat', { message: userInput, roomNumber },
        );
        const hasContent = !!(result?.answer?.trim()) || (Array.isArray(result?.blocks) && result.blocks.length > 0);
        if (!hasContent) throw new Error('No response from AI');

        setAiStatus('online');

        // Save AI response after user message is guaranteed in DB
        await apiClient.post('/chat-messages', {
          role: 'model', text: result.answer || '', room_number: roomNumber,
          service_type: result.category || 'GENERAL', response_blocks: result.blocks || null,
        }).catch(() => {});
        loadData();
      } catch (error) {
        const s = (() => { try { return deriveAiStatusFromError(error); } catch { return 'error' as const; } })();
        setAiStatus(s);
        // User message already saved above; save AI error after it
        await apiClient.post('/chat-messages', {
          role: 'model', text: getErrorText(s), room_number: roomNumber, service_type: 'GENERAL',
        }).catch(() => {});
        loadData();
      } finally { setIsLoading(false); }
    } else {
      try {
        const result = await apiClient.post<{ answer: string; blocks?: any[] }>('/chatbot/guest/chat', { message: userInput });
        const hasContent = !!(result?.answer?.trim()) || (Array.isArray(result?.blocks) && result.blocks.length > 0);
        if (!hasContent) throw new Error('No response from AI');
        setAiStatus('online');
        setMessages(prev => [...prev, { id: `ai-${Date.now()}`, role: 'model', text: result.answer || '', responseBlocks: result.blocks, timestamp: Date.now() } as any]);
      } catch (error) {
        const s = (() => { try { return deriveAiStatusFromError(error); } catch { return 'error' as const; } })();
        setAiStatus(s);
        setMessages(prev => [...prev, { id: `err-${Date.now()}`, role: 'model', text: getErrorText(s), timestamp: Date.now() } as any]);
      } finally { setIsLoading(false); }
    }
  };

  return { handleSend };
}
