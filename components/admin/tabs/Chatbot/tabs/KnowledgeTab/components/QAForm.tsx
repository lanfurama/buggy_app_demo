import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { CATEGORIES, LANGUAGES, QAFormState, EMPTY_QA, KnowledgeItem } from '../types';

interface QAFormProps {
  editing?: KnowledgeItem | null;
  onSave: (data: QAFormState) => Promise<void>;
  onCancel?: () => void;
}

const CLS = 'w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 focus:ring-1 focus:ring-emerald-500 outline-none';

export const QAForm: React.FC<QAFormProps> = ({ editing, onSave, onCancel }) => {
  const [form, setForm] = useState<QAFormState>(EMPTY_QA);
  const [saving, setSaving] = useState(false);
  const set = (p: Partial<QAFormState>) => setForm(f => ({ ...f, ...p }));

  useEffect(() => {
    if (editing) {
      setForm({
        question: editing.question ?? '',
        answer: editing.answer ?? '',
        category: editing.category ?? '',
        language: editing.language ?? 'vi',
      });
    } else {
      setForm(EMPTY_QA);
    }
  }, [editing]);

  const handleSave = async () => {
    if (!form.question.trim() || !form.answer.trim()) return;
    setSaving(true);
    try { await onSave(form); if (!editing) setForm(EMPTY_QA); }
    finally { setSaving(false); }
  };

  return (
    <div className="animate-in fade-in slide-in-from-top-1 duration-200">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-3">
          <input className={CLS} placeholder="Question / User Query" value={form.question} onChange={e => set({ question: e.target.value })} />
          <textarea className={CLS} rows={5} placeholder="AI Answer / Content" value={form.answer} onChange={e => set({ answer: e.target.value })} />
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 mb-1 block">Category</label>
              <select className={CLS} value={form.category} onChange={e => set({ category: e.target.value })}>
                <option value="">Select Category...</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 mb-1 block">Language</label>
              <select className={CLS} value={form.language} onChange={e => set({ language: e.target.value })}>
                {LANGUAGES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </div>
          </div>
          <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-lg text-xs text-emerald-800 leading-relaxed">
            💡 <strong>Tip:</strong> Keep answers concise and informative. Use <code>\n</code> for line breaks if needed. This Q&A pair will be prioritized over crawled content.
          </div>
          <div className="flex justify-end gap-2 pt-1">
            {onCancel && <button onClick={onCancel} className="px-4 py-2 text-sm text-gray-500 font-semibold hover:text-gray-700 transition-colors">Cancel</button>}
            <button onClick={handleSave} disabled={saving || !form.question.trim() || !form.answer.trim()}
              className="bg-emerald-700 text-white px-6 py-2 rounded-lg text-sm font-bold disabled:opacity-50 flex items-center gap-2 hover:bg-emerald-800 shadow-sm transition-all active:scale-95">
              {saving && <Loader2 size={14} className="animate-spin" />}
              {editing ? 'Update Knowledge' : 'Save Q&A Pair'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
