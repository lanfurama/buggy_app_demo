import React, { useState, useMemo } from 'react';
import { Trash2, Pencil } from 'lucide-react';
import { KnowledgeItem, CATEGORIES, SOURCE_LABELS, SourceType } from '../types';

interface KnowledgeTableProps {
  items: KnowledgeItem[];
  loading: boolean;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: number) => void;
  onToggle: (id: number) => void;
  onDeleteInactive: () => void;
}

const CLS = 'border border-gray-300 rounded p-1.5 text-xs bg-gray-50 text-gray-800 outline-none focus:ring-1 focus:ring-emerald-500';
const SOURCE_TYPES: SourceType[] = ['manual', 'document', 'text', 'url'];

export const KnowledgeTable: React.FC<KnowledgeTableProps> = ({
  items, loading, onEdit, onDelete, onToggle, onDeleteInactive,
}) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [srcFilter, setSrcFilter] = useState('');
  const [activeOnly, setActiveOnly] = useState(false);

  const filtered = useMemo(() => items.filter(i => {
    const text = `${i.question ?? ''} ${i.content_raw ?? ''}`.toLowerCase();
    return (!search || text.includes(search.toLowerCase()))
      && (!catFilter || i.category === catFilter)
      && (!srcFilter || i.source_type === srcFilter)
      && (!activeOnly || i.is_active);
  }), [items, search, catFilter, srcFilter, activeOnly]);

  const exportCsv = () => {
    const rows = [['Question', 'Answer', 'Category', 'Source', 'Language', 'Active']];
    filtered.forEach(i => rows.push([
      i.question ?? i.content_raw?.slice(0, 80) ?? '',
      i.answer ?? '',
      i.category ?? '',
      i.source_type,
      i.language,
      i.is_active ? 'yes' : 'no',
    ]));
    const csv = rows.map(r => r.map(c => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = Object.assign(document.createElement('a'), { href: `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`, download: 'knowledge.csv' });
    a.click();
  };

  if (loading) return <div className="text-center py-8 text-gray-400 text-sm">Loading...</div>;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 p-2.5 border-b border-gray-100 bg-gray-50/50">
        <div className="relative flex-1 min-w-[200px]">
          <input 
            className="w-full border border-gray-200 rounded-lg pl-3 pr-8 py-1.5 text-xs bg-white text-gray-900 focus:ring-1 focus:ring-emerald-500/30 focus:border-emerald-500/50 outline-none transition-all shadow-sm" 
            placeholder="Search knowledge items..." 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
          />
        </div>
        <div className="flex items-center gap-2">
          <select className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs bg-white text-gray-700 focus:ring-1 focus:ring-emerald-500/30 focus:border-emerald-500/50 outline-none transition-all shadow-sm" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
            <option value="">All Categories</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs bg-white text-gray-700 focus:ring-1 focus:ring-emerald-500/30 focus:border-emerald-500/50 outline-none transition-all shadow-sm" value={srcFilter} onChange={e => setSrcFilter(e.target.value)}>
            <option value="">All Sources</option>
            {SOURCE_TYPES.map(s => <option key={s} value={s}>{SOURCE_LABELS[s]}</option>)}
          </select>
          <label className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-[10px] font-bold text-gray-500 uppercase cursor-pointer hover:bg-gray-50 transition-colors shadow-sm select-none">
            <input type="checkbox" checked={activeOnly} onChange={e => setActiveOnly(e.target.checked)} className="accent-emerald-600 w-3 h-3 rounded" />
            Active Only
          </label>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-gray-50/80 border-b border-gray-100">
              <th className="text-left px-4 py-2.5 font-bold text-gray-400 uppercase tracking-wider">Content Preview</th>
              <th className="text-left px-4 py-2.5 font-bold text-gray-400 uppercase tracking-wider">Category</th>
              <th className="text-left px-4 py-2.5 font-bold text-gray-400 uppercase tracking-wider">Source</th>
              <th className="text-left px-4 py-2.5 font-bold text-gray-400 uppercase tracking-wider">Lang</th>
              <th className="text-center px-4 py-2.5 font-bold text-gray-400 uppercase tracking-wider w-20">Status</th>
              <th className="text-right px-4 py-2.5 font-bold text-gray-400 uppercase tracking-wider w-24">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="text-center py-12 text-gray-400 font-medium">No knowledge items match your filters</td></tr>
            )}
            {filtered.map(item => (
              <tr key={item.id} className="group hover:bg-emerald-50/30 transition-colors">
                <td className="px-4 py-2.5">
                  <div className="flex flex-col">
                    <span className="text-gray-900 font-semibold line-clamp-1 group-hover:text-emerald-900 transition-colors">
                      {item.question || (item.content_raw && item.content_raw.split('\n')[0]) || 'Untitled Document'}
                    </span>
                    {item.content_raw && (
                      <span className="text-[10px] text-gray-400 line-clamp-1 mt-0.5">
                        {item.content_raw.slice(0, 100)}...
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-2.5">
                  <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-tighter group-hover:bg-emerald-100 group-hover:text-emerald-700 transition-colors">
                    {item.category || 'GENERAL'}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  <span className="text-gray-500 font-medium flex items-center gap-1">
                    <span className="opacity-50 text-[10px]">
                      {item.source_type === 'url' ? '🌐' : item.source_type === 'document' ? '📄' : '✍️'}
                    </span>
                    {SOURCE_LABELS[item.source_type]}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-gray-400 font-mono font-bold uppercase tracking-widest">{item.language}</td>
                <td className="px-4 py-2.5 text-center">
                  <button 
                    onClick={() => onToggle(item.id)} 
                    className={`relative inline-flex h-4 w-8 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500/20 ${item.is_active ? 'bg-emerald-500' : 'bg-gray-200'}`}
                  >
                    <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${item.is_active ? 'translate-x-4.5' : 'translate-x-0.5'}`} />
                  </button>
                </td>
                <td className="px-4 py-2.5 text-right">
                  <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => onEdit(item)} className="p-1.5 text-emerald-600 hover:bg-emerald-100 rounded-lg transition-all" title="Edit">
                      <Pencil size={14} />
                    </button>
                    <button onClick={() => onDelete(item.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-all" title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {/* Footer */}
      <div className="flex justify-between items-center px-4 py-2 border-t border-gray-100 bg-gray-50/50 text-[10px] font-bold uppercase tracking-wider text-gray-400">
        <div className="flex gap-4">
          <span>Total: <span className="text-gray-600">{items.length}</span></span>
          <span>Filtered: <span className="text-emerald-600">{filtered.length}</span></span>
          <span>Active: <span className="text-emerald-600">{items.filter(i => i.is_active).length}</span></span>
        </div>
        <div className="flex gap-4">
          <button onClick={exportCsv} className="text-emerald-700 hover:text-emerald-800 transition-colors uppercase">Export CSV</button>
          <button onClick={onDeleteInactive} className="text-red-500 hover:text-red-600 transition-colors uppercase">Clean Inactive</button>
        </div>
      </div>
    </div>
  );
};
