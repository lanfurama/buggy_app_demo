import React, { useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { CATEGORIES, KnowledgeItem } from '../types';

interface UrlImporterProps {
  onImport: (data: { url: string; category: string }) => Promise<KnowledgeItem>;
}

const CLS = 'w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 focus:ring-1 focus:ring-emerald-500 outline-none';

export const UrlImporter: React.FC<UrlImporterProps> = ({ onImport }) => {
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const [fetching, setFetching] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleFetch = async () => {
    if (!url.trim()) return;
    setFetching(true); setPreview(null); setSaved(false);
    try {
      const result = await onImport({ url: url.trim(), category });
      setPreview((result.content_raw ?? '').slice(0, 600));
      setSaved(true);
    } catch (e: any) {
      setPreview(`Error: ${e.message}`);
    } finally {
      setFetching(false);
    }
  };

  const discard = () => { setUrl(''); setCategory(''); setPreview(null); setSaved(false); };

  return (
    <div className="animate-in fade-in slide-in-from-top-1 duration-200">
      <div className="flex flex-col md:flex-row gap-3 items-start">
        <div className="flex-1 w-full space-y-3">
          <div className="flex gap-2">
            <input
              className={`${CLS} flex-1`}
              placeholder="https://example.com/resort-policy"
              value={url}
              onChange={e => { setUrl(e.target.value); setPreview(null); setSaved(false); }}
            />
            <select className={`${CLS} w-40 shrink-0`} value={category} onChange={e => setCategory(e.target.value)}>
              <option value="">Select Category...</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="bg-amber-50 border border-amber-100 p-3 rounded-xl text-[11px] text-amber-800 leading-relaxed">
            <strong>⚠️ Note:</strong> URL crawling works best for static pages. Content will be stripped of HTML tags and saved as a knowledge item.
          </div>
        </div>
        <button
          onClick={handleFetch}
          disabled={fetching || !url.trim()}
          className="bg-emerald-700 text-white px-6 py-2.5 rounded-lg text-sm font-bold disabled:opacity-50 flex items-center justify-center gap-2 hover:bg-emerald-800 shadow-sm transition-all active:scale-95 whitespace-nowrap w-full md:w-auto mt-0.5"
        >
          {fetching ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          Fetch & Crawl
        </button>
      </div>

      {preview && (
        <div className="mt-4 animate-in fade-in zoom-in-95 duration-300">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Content Preview</h4>
            <div className="flex items-center gap-3">
              {saved && <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full uppercase">✅ Imported Successfully</span>}
              <button onClick={discard} className="text-[10px] text-gray-400 hover:text-gray-600 font-bold uppercase underline underline-offset-2">
                Discard
              </button>
            </div>
          </div>
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-xs text-gray-600 max-h-40 overflow-y-auto whitespace-pre-wrap font-mono leading-relaxed shadow-inner">
            {preview}{preview.length >= 600 && '…'}
          </div>
        </div>
      )}
    </div>
  );
};
