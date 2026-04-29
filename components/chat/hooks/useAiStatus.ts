import { useState, useMemo, useEffect } from 'react';
import { useTranslation } from '../../../contexts/LanguageContext';
import { apiClient } from '../../../services/apiClient';
import type { AiStatus, AiStatusConfig } from '../types';

export function deriveAiStatusFromError(error: unknown): 'limited' | 'config_error' | 'error' {
  const message = error instanceof Error ? error.message : String(error ?? '');
  const lower = message.toLowerCase();
  if (lower.includes('quota') || lower.includes('429') || lower.includes('exceeded') || lower.includes('rate')) return 'limited';
  if (lower.includes('api key') || lower.includes('not configured') || lower.includes('invalid or missing') || lower.includes('config_error') || lower.includes('no active')) return 'config_error';
  return 'error';
}

export function useAiStatus() {
  const { t, language } = useTranslation();
  const [aiStatus, setAiStatus] = useState<AiStatus>('online');

  const isAiUnavailable = aiStatus === 'limited' || aiStatus === 'config_error' || aiStatus === 'error';

  const aiStatusConfig: AiStatusConfig = useMemo(() => {
    switch (aiStatus) {
      case 'online':       return { dotClass: 'bg-emerald-500', textClass: 'text-emerald-700', label: t('ai_online') || 'Online · Ready to help', dotShadow: '0 0 10px rgba(16,185,129,0.55)' };
      case 'limited':      return { dotClass: 'bg-amber-500',   textClass: 'text-amber-700',   label: t('ai_quota_limited') || 'Limited · Please try again later', dotShadow: '0 0 10px rgba(245,158,11,0.55)' };
      case 'config_error': return { dotClass: 'bg-gray-400',    textClass: 'text-gray-600',    label: t('ai_config_error') || 'Offline · Check AI configuration', dotShadow: '0 0 10px rgba(148,163,184,0.55)' };
      case 'error':        return { dotClass: 'bg-red-500',     textClass: 'text-red-700',     label: t('ai_error') || 'Offline · AI error', dotShadow: '0 0 10px rgba(239,68,68,0.5)' };
      default:             return { dotClass: 'bg-emerald-300', textClass: 'text-emerald-700', label: t('loading') || 'Loading...', dotShadow: '0 0 8px rgba(52,211,153,0.4)' };
    }
  }, [aiStatus, language, t]);

  const retryHealthCheck = async () => {
    setAiStatus('initializing');
    try {
      const result = await apiClient.get<{ status: string }>('/chatbot/guest/health');
      const s = result?.status;
      setAiStatus(s === 'online' ? 'online' : s === 'limited' ? 'limited' : s === 'config_error' ? 'config_error' : 'error');
    } catch { setAiStatus('error'); }
  };

  // Background health check on mount
  useEffect(() => {
    let cancelled = false;
    apiClient.get<{ status: string }>('/chatbot/guest/health')
      .then(result => {
        if (cancelled) return;
        const s = result?.status;
        if (s === 'online' || s === 'limited' || s === 'config_error' || s === 'error') setAiStatus(s);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  return { aiStatus, setAiStatus, isAiUnavailable, aiStatusConfig, retryHealthCheck };
}
