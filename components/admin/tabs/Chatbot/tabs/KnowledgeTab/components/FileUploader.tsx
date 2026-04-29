import React, { useState, useRef, DragEvent } from 'react';
import { Upload, Loader2 } from 'lucide-react';
import { KnowledgeItem } from '../types';

type FileState = 'pending' | 'uploading' | 'done' | 'error';
interface FileEntry { file: File; state: FileState; words?: number; error?: string }

interface FileUploaderProps {
  onUpload: (file: File) => Promise<KnowledgeItem>;
}

const ACCEPT = '.pdf,.docx,.jpg,.jpeg,.png,.webp';
const MAX = 10 * 1024 * 1024;

export const FileUploader: React.FC<FileUploaderProps> = ({ onUpload }) => {
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const valid = Array.from(list).filter(f => f.size <= MAX);
    setFiles(prev => [...prev, ...valid.map(f => ({ file: f, state: 'pending' as FileState }))]);
  };

  const onDrop = (e: DragEvent) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); };

  const processAll = async () => {
    for (let i = 0; i < files.length; i++) {
      if (files[i].state !== 'pending') continue;
      setFiles(p => p.map((f, j) => j === i ? { ...f, state: 'uploading' } : f));
      try {
        const result = await onUpload(files[i].file);
        const words = result.content_raw?.split(/\s+/).filter(Boolean).length ?? 0;
        setFiles(p => p.map((f, j) => j === i ? { ...f, state: 'done', words } : f));
      } catch (err: any) {
        setFiles(p => p.map((f, j) => j === i ? { ...f, state: 'error', error: err.message } : f));
      }
    }
  };

  return (
    <div className="animate-in fade-in slide-in-from-top-1 duration-200">
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-300 ${dragging ? 'border-emerald-500 bg-emerald-50 scale-[1.01]' : 'border-gray-200 hover:border-emerald-400 bg-gray-50/30'}`}
      >
        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm">
          <Upload size={20} className={dragging ? 'text-emerald-600' : 'text-gray-400'} />
        </div>
        <p className="text-sm font-semibold text-gray-700">Choose files or drag & drop</p>
        <p className="text-xs text-gray-400 mt-1">PDF, DOCX, or images (JPG/PNG) · max 10 MB per file</p>
        <input ref={inputRef} type="file" multiple accept={ACCEPT} className="hidden" onChange={e => addFiles(e.target.files)} />
      </div>

      {files.length > 0 && (
        <div className="mt-4 bg-gray-50 rounded-lg border border-gray-100 divide-y divide-gray-100 overflow-hidden">
          {files.map((f, i) => (
            <div key={i} className="flex justify-between items-center px-3 py-2 text-[11px] text-gray-600">
              <span className="truncate flex-1 mr-2 font-medium">{f.file.name}</span>
              <span className="shrink-0 flex items-center gap-1.5">
                {f.state === 'pending'    && <span className="text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full font-bold">⏳ PENDING</span>}
                {f.state === 'uploading' && <span className="text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full font-bold flex items-center"><Loader2 size={10} className="animate-spin mr-1" />PROCESSING</span>}
                {f.state === 'done'      && <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">✅ {f.words} WORDS</span>}
                {f.state === 'error'     && <span className="text-red-600 bg-red-50 px-2 py-0.5 rounded-full font-bold" title={f.error}>❌ ERROR</span>}
              </span>
            </div>
          ))}
        </div>
      )}

      {files.some(f => f.state === 'pending') && (
        <div className="flex justify-end mt-4">
          <button onClick={processAll} className="bg-emerald-700 text-white px-6 py-2 rounded-lg text-sm font-bold hover:bg-emerald-800 transition-all shadow-sm active:scale-95">
            Process {files.filter(f => f.state === 'pending').length} Files
          </button>
        </div>
      )}
    </div>
  );
};
