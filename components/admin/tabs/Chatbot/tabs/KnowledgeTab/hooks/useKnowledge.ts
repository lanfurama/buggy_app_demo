import { useState, useCallback } from 'react';
import { apiClient, getAuthHeaders } from '../../../../../../../services/apiClient';
import { KnowledgeItem } from '../types';

export const useKnowledge = () => {
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiClient.get<KnowledgeItem[]>('/knowledge');
      setItems(data ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  const createItem = async (body: object): Promise<KnowledgeItem> => {
    const item = await apiClient.post<KnowledgeItem>('/knowledge', body);
    setItems(prev => [item, ...prev]);
    return item;
  };

  const updateItem = async (id: number, body: object): Promise<KnowledgeItem> => {
    const item = await apiClient.put<KnowledgeItem>(`/knowledge/${id}`, body);
    setItems(prev => prev.map(i => (i.id === id ? item : i)));
    return item;
  };

  const deleteItem = async (id: number): Promise<void> => {
    await apiClient.delete(`/knowledge/${id}`);
    setItems(prev => prev.filter(i => i.id !== id));
  };

  const toggleActive = async (id: number): Promise<void> => {
    const item = await apiClient.patch<KnowledgeItem>(`/knowledge/${id}/toggle`);
    setItems(prev => prev.map(i => (i.id === id ? item : i)));
  };

  const uploadFile = async (file: File, category?: string): Promise<KnowledgeItem> => {
    const form = new FormData();
    form.append('file', file);
    if (category) form.append('category', category);
    // Don't set Content-Type — the browser adds the correct multipart boundary.
    const res = await fetch('/api/v1/knowledge/upload', {
      method: 'POST',
      body: form,
      headers: getAuthHeaders(),
    });
    if (!res.ok) { const e = await res.json(); throw new Error(e.error ?? 'Upload failed'); }
    const item: KnowledgeItem = await res.json();
    setItems(prev => [item, ...prev]);
    return item;
  };

  const importFromText = async (body: object): Promise<KnowledgeItem> => {
    const item = await apiClient.post<KnowledgeItem>('/knowledge/from-text', body);
    setItems(prev => [item, ...prev]);
    return item;
  };

  const importFromUrl = async (body: object): Promise<KnowledgeItem> => {
    const item = await apiClient.post<KnowledgeItem>('/knowledge/from-url', body);
    setItems(prev => [item, ...prev]);
    return item;
  };

  const deleteInactive = async (): Promise<void> => {
    const ids = items.filter(i => !i.is_active).map(i => i.id);
    for (const id of ids) await apiClient.delete(`/knowledge/${id}`);
    setItems(prev => prev.filter(i => i.is_active));
  };

  return {
    items, loading,
    fetchItems, createItem, updateItem, deleteItem,
    toggleActive, uploadFile, importFromText, importFromUrl, deleteInactive,
  };
};
