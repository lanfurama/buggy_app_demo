import React from 'react';
import { Loader2 } from 'lucide-react';
import { ConfigFormState, ProviderType } from '../types';
import { ApiKeyInput } from './ApiKeyInput';
import { ModelSelector } from './ModelSelector';

interface ConfigFormProps {
  formData: ConfigFormState;
  onChange: (data: ConfigFormState) => void;
  onSave: () => void;
  onActivate?: () => void;
  isSaving: boolean;
  isEdit: boolean;
  onTestKey?: () => Promise<boolean>;
}

const PROVIDERS: { value: ProviderType; label: string }[] = [
  { value: 'gemini', label: 'Google Gemini' },
  { value: 'openai', label: 'OpenAI' },
  { value: 'openrouter', label: 'OpenRouter' },
];

export const ConfigForm: React.FC<ConfigFormProps> = ({
  formData, onChange, onSave, onActivate, isSaving, isEdit, onTestKey,
}) => {
  const set = (patch: Partial<ConfigFormState>) => onChange({ ...formData, ...patch });

  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 mb-6 animate-in fade-in slide-in-from-top-2 duration-300">
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100">
        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
          {isEdit ? '⚙️ Edit AI Configuration' : '➕ New AI Provider'}
        </h3>
        <div className="text-[10px] text-gray-400 font-medium">Configure how the AI behaves and connects</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="space-y-3">
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase ml-1 mb-1">Label / Environment</label>
            <input
              type="text"
              className="w-full border border-gray-200 rounded-lg p-2 text-sm bg-gray-50/50 text-gray-900 focus:ring-1 focus:ring-emerald-500/30 focus:border-emerald-500/50 outline-none transition-all"
              value={formData.label}
              onChange={e => set({ label: e.target.value })}
              placeholder="e.g. Production Gemini 1.5"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase ml-1 mb-1">Provider Engine</label>
            <select
              className="w-full border border-gray-200 rounded-lg p-2 text-sm bg-gray-50/50 text-gray-900 focus:ring-1 focus:ring-emerald-500/30 focus:border-emerald-500/50 outline-none transition-all"
              value={formData.provider}
              onChange={e => set({ provider: e.target.value as ProviderType, model: '' })}
            >
              {PROVIDERS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
          <ApiKeyInput value={formData.api_key} onChange={v => set({ api_key: v })} onTest={onTestKey} />
          <ModelSelector provider={formData.provider} value={formData.model} onChange={v => set({ model: v })} />
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase ml-1 mb-1 flex justify-between">
              <span>Creativity (Temperature)</span>
              <span className="text-emerald-600 font-mono">{formData.temperature.toFixed(1)}</span>
            </label>
            <input
              type="range" min={0} max={1} step={0.1}
              className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600 mt-2 mb-1"
              value={formData.temperature}
              onChange={e => set({ temperature: parseFloat(e.target.value) })}
            />
            <div className="flex justify-between text-[8px] text-gray-400 font-bold px-1 uppercase">
              <span>Precise</span>
              <span>Creative</span>
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase ml-1 mb-1">System Instructions</label>
            <textarea
              className="w-full border border-gray-200 rounded-lg p-2 text-sm bg-gray-50/50 text-gray-900 focus:ring-1 focus:ring-emerald-500/30 focus:border-emerald-500/50 outline-none transition-all font-sans leading-relaxed"
              rows={5}
              value={formData.system_prompt}
              onChange={e => set({ system_prompt: e.target.value })}
              placeholder="Define the AI's personality, goals, and constraints..."
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
        {isEdit && onActivate && (
          <button onClick={onActivate} className="text-blue-600 border border-blue-200 hover:bg-blue-50 px-4 py-2 rounded-lg text-xs font-bold transition-all active:scale-95 uppercase tracking-wide">
            Activate this Config
          </button>
        )}
        <button
          onClick={onSave}
          disabled={isSaving}
          className="bg-emerald-700 text-white px-8 py-2 rounded-lg text-xs font-bold disabled:opacity-50 flex items-center gap-2 hover:bg-emerald-800 shadow-sm transition-all active:scale-95 uppercase tracking-wide"
        >
          {isSaving && <Loader2 className="w-3 h-3 animate-spin" />}
          {isEdit ? 'Update Settings' : 'Create Provider'}
        </button>
      </div>
    </div>
  );
};
