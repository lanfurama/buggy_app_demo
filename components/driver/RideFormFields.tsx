import React from 'react';
import { Users, Minus, Plus } from 'lucide-react';

interface GuestCountStepperProps {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  label: string;
  paxLabel: string;
  max?: number;
}

/** Guest count stepper with +/- buttons */
export const GuestCountStepper: React.FC<GuestCountStepperProps> = ({
  value,
  onChange,
  disabled,
  label,
  paxLabel,
  max = 7,
}) => (
  <div>
    <label className="block text-xs uppercase text-gray-500 font-bold mb-2 tracking-wide flex items-center gap-1.5">
      <Users size={12} />
      {label}
    </label>
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={() => onChange(Math.max(1, value - 1))}
        disabled={disabled || value <= 1}
        className="w-11 h-11 rounded-full border-2 border-gray-200 bg-white flex items-center justify-center text-gray-700 active:bg-gray-200 disabled:opacity-40 shadow-sm touch-manipulation"
      >
        <Minus size={18} strokeWidth={2.5} />
      </button>
      <div className="flex-1 text-center">
        <span className="text-3xl font-black text-gray-900 tabular-nums">{value}</span>
        <span className="text-sm text-gray-400 ml-1">{paxLabel}</span>
      </div>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        className="w-11 h-11 rounded-full border-2 border-emerald-300 bg-emerald-50 flex items-center justify-center text-emerald-700 active:bg-emerald-200 disabled:opacity-40 shadow-sm touch-manipulation"
      >
        <Plus size={18} strokeWidth={2.5} />
      </button>
    </div>
  </div>
);

interface OptionalInputProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  disabled?: boolean;
}

/** Small optional text input field */
export const OptionalInput: React.FC<OptionalInputProps> = ({
  label,
  value,
  onChange,
  placeholder,
  disabled,
}) => (
  <div>
    <label className="block text-xs uppercase text-gray-500 font-bold mb-1.5 tracking-wide">
      {label}
    </label>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      className="w-full bg-gray-50 border-2 border-gray-200 rounded-xl px-3 py-3 text-gray-900 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none min-h-[48px] disabled:opacity-50"
    />
  </div>
);
