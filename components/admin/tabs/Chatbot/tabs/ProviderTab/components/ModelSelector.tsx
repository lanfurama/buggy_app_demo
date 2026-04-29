import React, { useState, useEffect } from 'react';
import { ProviderType } from '../types';

const CUSTOM_VALUE = '__custom__';

const MODELS: Record<ProviderType, { value: string; label: string; badge?: string }[]> = {
  gemini: [
    { value: 'gemini-2.5-pro-exp-03-25', label: 'Gemini 2.5 Pro (Exp)',    badge: 'Best'    },
    { value: 'gemini-2.0-flash',          label: 'Gemini 2.0 Flash',        badge: 'Fast'    },
    { value: 'gemini-2.0-flash-exp',      label: 'Gemini 2.0 Flash (Exp)',  badge: 'New'     },
    { value: 'gemini-1.5-pro',            label: 'Gemini 1.5 Pro',          badge: 'Stable'  },
    { value: 'gemini-1.5-flash',          label: 'Gemini 1.5 Flash',                         },
  ],
  openai: [
    { value: 'gpt-4o',         label: 'GPT-4o',         badge: 'Best'  },
    { value: 'gpt-4o-mini',    label: 'GPT-4o Mini',    badge: 'Fast'  },
    { value: 'gpt-4-turbo',    label: 'GPT-4 Turbo',                   },
    { value: 'gpt-3.5-turbo',  label: 'GPT-3.5 Turbo', badge: 'Light' },
  ],
  openrouter: [
    { value: 'anthropic/claude-sonnet-4-6',          label: 'Claude Sonnet 4.6 (Anthropic)',   badge: 'Best'    },
    { value: 'anthropic/claude-3-5-sonnet',          label: 'Claude 3.5 Sonnet (Anthropic)',   badge: 'Stable'  },
    { value: 'anthropic/claude-3-haiku',             label: 'Claude 3 Haiku (Anthropic)',      badge: 'Fast'    },
    { value: 'openai/gpt-4o',                        label: 'GPT-4o (OpenAI)',                 badge: 'Strong'  },
    { value: 'openai/gpt-4o-mini',                   label: 'GPT-4o Mini (OpenAI)',            badge: 'Light'   },
    { value: 'google/gemini-2.0-flash-001',          label: 'Gemini 2.0 Flash (Google)',                        },
    { value: 'google/gemini-1.5-pro',                label: 'Gemini 1.5 Pro (Google)',                          },
    { value: 'meta-llama/llama-3.3-70b-instruct',    label: 'Llama 3.3 70B (Meta)',            badge: 'Free'    },
    { value: 'qwen/qwen3-235b-a22b:free',            label: 'Qwen3 235B (Alibaba)',            badge: 'Free'    },
    { value: 'qwen/qwen3-30b-a3b:free',              label: 'Qwen3 30B (Alibaba)',             badge: 'Free'    },
    { value: 'deepseek/deepseek-r1:free',            label: 'DeepSeek R1 (Thinking)',          badge: 'Free'    },
    { value: CUSTOM_VALUE,                            label: 'Other (enter manually)...'                         },
  ],
};

interface ModelSelectorProps {
  provider: ProviderType;
  value: string;
  onChange: (v: string) => void;
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({ provider, value, onChange }) => {
  const options = MODELS[provider];
  const knownValues = options.map(o => o.value).filter(v => v !== CUSTOM_VALUE);
  const isCustom = !!value && !knownValues.includes(value);
  const [showCustom, setShowCustom] = useState(isCustom);

  useEffect(() => {
    setShowCustom(!!value && !knownValues.includes(value));
  }, [provider]);

  const handleSelectChange = (v: string) => {
    if (v === CUSTOM_VALUE) {
      setShowCustom(true);
      onChange('');
    } else {
      setShowCustom(false);
      onChange(v);
    }
  };

  return (
    <div>
      <label className="block text-[10px] font-bold text-gray-400 uppercase ml-1 mb-1">Model</label>
      <select
        className="w-full border border-gray-200 rounded-lg p-2 text-sm bg-gray-50/50 text-gray-900 focus:ring-1 focus:ring-emerald-500/30 focus:border-emerald-500/50 outline-none transition-all"
        value={showCustom ? CUSTOM_VALUE : (value || options[0]?.value || '')}
        onChange={e => handleSelectChange(e.target.value)}
      >
        {options.map(o => (
          <option key={o.value} value={o.value}>
            {o.badge ? `${o.label} · ${o.badge}` : o.label}
          </option>
        ))}
      </select>
      {showCustom && (
        <input
          type="text"
          className="w-full border border-gray-200 rounded-lg p-2 text-sm bg-gray-50/50 text-gray-900 focus:ring-1 focus:ring-emerald-500/30 focus:border-emerald-500/50 outline-none transition-all mt-2"
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={provider === 'openrouter' ? 'e.g. anthropic/claude-opus-4' : 'Enter model name...'}
          autoFocus
        />
      )}
    </div>
  );
};
