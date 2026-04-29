import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { CATEGORIES } from '../types';

interface TextImporterProps {
  onSave: (data: { title: string; content: string; category: string }) => Promise<void>;
}

const CLS = 'w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 focus:ring-1 focus:ring-emerald-500 outline-none';

export const TextImporter: React.FC<TextImporterProps> = ({ onSave }) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!content.trim()) return;
    setSaving(true);
    try {
      await onSave({ title, content, category });
      setTitle(''); setContent(''); setCategory('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-in fade-in slide-in-from-top-1 duration-200">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="md:col-span-2 space-y-3">
          <div className="flex gap-2">
            <input
              className={`${CLS} flex-1`}
              placeholder="Title (e.g. Resort Policy, Room Service Info)"
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
            <select className={`${CLS} w-40`} value={category} onChange={e => setCategory(e.target.value)}>
              <option value="">Select Category...</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <textarea
            className={CLS}
            rows={8}
            placeholder="Paste your content here. The AI will use this as reference when answering guest questions..."
            value={content}
            onChange={e => setContent(e.target.value)}
          />
        </div>
        <div className="space-y-3">
          <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl text-xs text-blue-800 leading-relaxed">
            <h4 className="font-bold mb-1 flex items-center gap-1.5">📝 Text Import Guide</h4>
            <ul className="list-disc ml-4 space-y-1 mt-2">
              <li>Use clear headings within the text.</li>
              <li>Break long paragraphs into smaller chunks.</li>
              <li>Include specific details (prices, times, locations).</li>
              <li>The system will automatically split large text for processing.</li>
            </ul>
          </div>
          <div className="flex justify-end pt-2">
            <button
              onClick={handleSave}
              disabled={saving || !content.trim()}
              className="bg-emerald-700 text-white px-8 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50 flex items-center gap-2 hover:bg-emerald-800 shadow-sm transition-all active:scale-95 w-full justify-center"
            >
              {saving && <Loader2 size={14} className="animate-spin" />}
              Save Knowledge Item
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
