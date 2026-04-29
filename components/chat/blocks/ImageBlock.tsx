import React, { useState } from 'react';
import { Image as ImageIcon, ExternalLink, X } from 'lucide-react';

export const ImageBlock: React.FC<{
  url: string;
  title?: string;
  caption?: string;
  alt?: string;
}> = ({ url, title, caption, alt }) => {
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState(false);

  if (error) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2.5 bg-gray-50 rounded-xl px-3 py-2.5 border border-gray-200 hover:bg-gray-100 transition-colors"
      >
        <ImageIcon size={16} className="text-gray-400 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-extrabold text-gray-700 truncate">{title || 'View Image'}</p>
          {caption && <p className="text-[10px] text-gray-500 truncate">{caption}</p>}
        </div>
        <ExternalLink size={12} className="text-gray-400 flex-shrink-0" />
      </a>
    );
  }

  return (
    <div className="space-y-1.5">
      {title && <p className="text-[11px] font-black text-emerald-700 uppercase tracking-wider">{title}</p>}
      <div className="relative rounded-xl overflow-hidden border border-gray-200 shadow-sm cursor-pointer" onClick={() => setExpanded(true)}>
        <img
          src={url}
          alt={alt || title || 'Image'}
          className="w-full h-auto max-h-[240px] object-cover"
          loading="lazy"
          onError={() => setError(true)}
        />
      </div>
      {caption && <p className="text-[10px] text-gray-500 font-medium">{caption}</p>}

      {/* Lightbox */}
      {expanded && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setExpanded(false)}>
          <button className="absolute top-4 right-4 text-white/80 hover:text-white" onClick={() => setExpanded(false)}>
            <X size={24} />
          </button>
          <img
            src={url}
            alt={alt || title || 'Image'}
            className="max-w-full max-h-[85vh] object-contain rounded-lg"
          />
        </div>
      )}
    </div>
  );
};
