import React, { useState } from 'react';
import { Play, ExternalLink } from 'lucide-react';

function parseVideoUrl(url: string): { type: 'youtube' | 'youtube_search' | 'vimeo' | 'other'; id?: string; embedUrl: string; searchQuery?: string } {
  const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) {
    const id = ytMatch[1];
    return { type: 'youtube', id, embedUrl: `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1` };
  }
  // YouTube search URL: youtube.com/results?search_query=...
  const ytSearch = url.match(/youtube\.com\/results\?.*search_query=([^&]+)/);
  if (ytSearch) {
    const searchQuery = decodeURIComponent(ytSearch[1].replace(/\+/g, ' '));
    return { type: 'youtube_search', embedUrl: url, searchQuery };
  }
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) {
    const id = vimeoMatch[1];
    return { type: 'vimeo', id, embedUrl: `https://player.vimeo.com/video/${id}?title=0&byline=0&portrait=0` };
  }
  return { type: 'other', embedUrl: url };
}

export const VideoBlock: React.FC<{ url: string; title?: string; description?: string }> = ({ url, title, description }) => {
  const [playing, setPlaying] = useState(false);
  const video = parseVideoUrl(url);

  // YouTube search: render as a branded search button
  if (video.type === 'youtube_search') {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-3 bg-red-50 rounded-xl px-3 py-3 border border-red-200 hover:bg-red-100 transition-colors"
      >
        <div className="w-9 h-9 rounded-lg bg-red-600 flex items-center justify-center flex-shrink-0 shadow-sm">
          <Play size={16} className="text-white ml-0.5" fill="currentColor" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-extrabold text-gray-900 truncate">{title || `Search: ${video.searchQuery}`}</p>
          <p className="text-[10px] text-red-600 font-bold">Watch on YouTube →</p>
          {description && <p className="text-[10px] text-gray-500 truncate mt-0.5">{description}</p>}
        </div>
        <ExternalLink size={13} className="text-red-400 flex-shrink-0" />
      </a>
    );
  }

  if (video.type === 'other') {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2.5 bg-gray-50 rounded-xl px-3 py-2.5 border border-gray-200 hover:bg-gray-100 transition-colors"
      >
        <div className="w-8 h-8 rounded-lg bg-gray-200 flex items-center justify-center flex-shrink-0">
          <Play size={14} className="text-gray-600 ml-0.5" fill="currentColor" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-extrabold text-gray-900 truncate">{title || 'Watch Video'}</p>
          {description && <p className="text-[10px] text-gray-500 truncate">{description}</p>}
        </div>
        <ExternalLink size={13} className="text-gray-400 flex-shrink-0" />
      </a>
    );
  }

  const thumbnail =
    video.type === 'youtube' && video.id
      ? `https://img.youtube.com/vi/${video.id}/mqdefault.jpg`
      : null;

  return (
    <div className="space-y-1.5">
      {title && <p className="text-[11px] font-black text-emerald-700 uppercase tracking-wider">{title}</p>}
      {/* 16:9 ratio container */}
      <div className="relative w-full rounded-xl overflow-hidden border border-gray-200 shadow-sm bg-black" style={{ paddingTop: '56.25%' }}>
        {!playing && thumbnail ? (
          <button
            className="absolute inset-0 w-full h-full group"
            onClick={() => setPlaying(true)}
            aria-label={`Play ${title || 'video'}`}
          >
            <img
              src={thumbnail}
              alt={title || 'Video thumbnail'}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/40 transition-colors">
              <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                <Play size={22} className="text-gray-900 ml-1" fill="currentColor" />
              </div>
            </div>
          </button>
        ) : (
          <iframe
            className="absolute inset-0 w-full h-full"
            src={playing ? `${video.embedUrl}&autoplay=1` : video.embedUrl}
            title={title || 'Video'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            style={{ border: 0 }}
          />
        )}
      </div>
      {description && <p className="text-[10px] text-gray-500 font-medium">{description}</p>}
    </div>
  );
};
