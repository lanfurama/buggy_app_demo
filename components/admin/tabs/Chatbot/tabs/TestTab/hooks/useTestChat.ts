import { useState, useCallback } from 'react';
import { apiClient } from '../../../../../../../services/apiClient';
import { Message, TestLog } from '../types';

interface TestResponse {
  answer: string;
  provider: string;
  model: string | null;
  latencyMs: number;
}

export const useTestChat = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [logs, setLogs]         = useState<TestLog[]>([]);
  const [sending, setSending]   = useState(false);

  const sendMessage = async (question: string) => {
    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: question,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setSending(true);
    try {
      const res = await apiClient.post<TestResponse>('/chatbot/test', { question });
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'bot',
        text: res.answer,
        latencyMs: res.latencyMs,
        model: res.model,
        provider: res.provider,
        timestamp: new Date(),
      }]);
    } catch (e: any) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'bot',
        text: `⚠️ ${e.message ?? 'Request failed'}`,
        timestamp: new Date(),
      }]);
    } finally {
      setSending(false);
    }
  };

  const fetchLogs = useCallback(async (page = 1) => {
    try {
      const data = await apiClient.get<TestLog[]>(`/chatbot/test/logs?page=${page}&limit=20`);
      setLogs(data ?? []);
    } catch { /* ignore */ }
  }, []);

  const clearChat = () => setMessages([]);

  return { messages, logs, sending, sendMessage, fetchLogs, clearChat };
};
