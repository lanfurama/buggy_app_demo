import React, { useEffect, useState } from 'react';
import { useToast } from '../../../../../../hooks/useToast';
import { useProviderConfig } from './hooks/useProviderConfig';
import { ConfigForm } from './components/ConfigForm';
import { ConfigTable } from './components/ConfigTable';
import { ProviderActiveBar } from './components/ProviderActiveBar';
import { ChatbotConfig, ConfigFormState, EMPTY_FORM } from './types';

export const ProviderTab: React.FC = () => {
  const toast = useToast();
  const {
    configs, loading, fetchConfigs, createConfig, updateConfig, deleteConfig, activateConfig, deactivateAllConfigs, testApiKey,
  } = useProviderConfig();

  const [showForm, setShowForm] = useState(false);
  const [quickBusy, setQuickBusy] = useState<number | 'deactivate' | null>(null);
  const [editingConfig, setEditingConfig] = useState<ChatbotConfig | null>(null);
  const [formData, setFormData] = useState<ConfigFormState>(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => { fetchConfigs(); }, [fetchConfigs]);

  const openCreate = () => {
    setEditingConfig(null);
    setFormData(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (config: ChatbotConfig) => {
    setEditingConfig(config);
    setFormData({
      label: config.label ?? '',
      provider: config.provider,
      api_key: '',
      model: config.model ?? '',
      temperature: config.temperature,
      system_prompt: config.system_prompt ?? '',
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!formData.label) { toast.error('Label is required'); return; }
    if (!editingConfig && !formData.api_key) { toast.error('API Key is required'); return; }
    setIsSaving(true);
    try {
      if (editingConfig) {
        await updateConfig(editingConfig.id, formData);
        toast.success('Provider updated');
      } else {
        await createConfig(formData);
        toast.success('Provider saved');
      }
      setShowForm(false);
    } catch (e: any) {
      toast.error(e.message ?? 'Failed to save');
    } finally {
      setIsSaving(false);
    }
  };

  const handleActivate = async () => {
    if (!editingConfig) return;
    try {
      await activateConfig(editingConfig.id);
      toast.success('Provider set as active');
      setShowForm(false);
    } catch (e: any) {
      toast.error(e.message ?? 'Failed to activate');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteConfig(id);
      toast.success('Provider deleted');
    } catch (e: any) {
      toast.error(e.message ?? 'Failed to delete');
    }
  };

  const handleTestKey = editingConfig
    ? () => testApiKey(editingConfig.id)
    : undefined;

  const handleQuickActivate = async (id: number) => {
    setQuickBusy(id);
    try {
      await activateConfig(id);
      toast.success('Provider activated');
    } catch (e: any) {
      toast.error(e.message ?? 'Failed to activate');
    } finally {
      setQuickBusy(null);
    }
  };

  const handleQuickDeactivateAll = async () => {
    setQuickBusy('deactivate');
    try {
      await deactivateAllConfigs();
      toast.success('All providers deactivated');
    } catch (e: any) {
      toast.error(e.message ?? 'Failed to deactivate');
    } finally {
      setQuickBusy(null);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide">AI Provider Configs</h2>
        <button
          onClick={showForm ? () => setShowForm(false) : openCreate}
          className="bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-emerald-900 transition-colors"
        >
          {showForm ? 'Cancel' : '+ Add Provider'}
        </button>
      </div>

      {!loading && configs.length > 0 && (
        <ProviderActiveBar
          configs={configs}
          busy={quickBusy}
          onActivate={handleQuickActivate}
          onDeactivateAll={handleQuickDeactivateAll}
        />
      )}

      {showForm && (
        <ConfigForm
          formData={formData}
          onChange={setFormData}
          onSave={handleSave}
          onActivate={handleActivate}
          isSaving={isSaving}
          isEdit={!!editingConfig}
          onTestKey={handleTestKey}
        />
      )}

      {loading
        ? <div className="text-center py-8 text-gray-400 text-sm">Loading...</div>
        : <ConfigTable configs={configs} onEdit={openEdit} onDelete={handleDelete} />
      }
    </div>
  );
};
