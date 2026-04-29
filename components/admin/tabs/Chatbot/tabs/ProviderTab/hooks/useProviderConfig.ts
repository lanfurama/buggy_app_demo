import { useState, useCallback } from 'react';
import { apiClient } from '../../../../../../../services/apiClient';
import { ChatbotConfig, ConfigFormState } from '../types';

export const useProviderConfig = () => {
  const [configs, setConfigs] = useState<ChatbotConfig[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchConfigs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiClient.get<ChatbotConfig[]>('/chatbot/config');
      setConfigs(data ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  const createConfig = async (form: ConfigFormState): Promise<ChatbotConfig> => {
    const created = await apiClient.post<ChatbotConfig>('/chatbot/config', form);
    await fetchConfigs();
    return created;
  };

  const updateConfig = async (id: number, form: Partial<ConfigFormState>): Promise<ChatbotConfig> => {
    const updated = await apiClient.put<ChatbotConfig>(`/chatbot/config/${id}`, form);
    await fetchConfigs();
    return updated;
  };

  const deleteConfig = async (id: number): Promise<void> => {
    await apiClient.delete(`/chatbot/config/${id}`);
    await fetchConfigs();
  };

  const activateConfig = async (id: number): Promise<void> => {
    await apiClient.post(`/chatbot/config/${id}/activate`);
    await fetchConfigs();
  };

  const deactivateAllConfigs = async (): Promise<void> => {
    await apiClient.post('/chatbot/config/deactivate-all');
    await fetchConfigs();
  };

  const testApiKey = async (configId: number): Promise<boolean> => {
    try {
      await apiClient.post('/chatbot/test', { question: 'hello', configId });
      return true;
    } catch {
      return false;
    }
  };

  return {
    configs, loading, fetchConfigs, createConfig, updateConfig, deleteConfig, activateConfig, deactivateAllConfigs, testApiKey,
  };
};
