import React from 'react';
import { ExternalLink } from 'lucide-react';

export const LinkBlock: React.FC<{ url: string; title: string; description?: string }> = ({ url, title, description }) => (
  <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 bg-blue-50/50 rounded-xl px-3 py-2.5 border border-blue-100 hover:bg-blue-50 transition-colors">
    <ExternalLink size={16} className="text-blue-500 flex-shrink-0" />
    <div className="flex-1 min-w-0">
      <p className="text-[12px] font-extrabold text-blue-700 truncate">{title}</p>
      {description && <p className="text-[10px] text-gray-500 truncate">{description}</p>}
    </div>
  </a>
);
