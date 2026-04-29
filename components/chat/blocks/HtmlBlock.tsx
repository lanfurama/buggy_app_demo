import React, { useMemo } from 'react';
import DOMPurify from 'dompurify';

const ALLOWED_TAGS = [
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 'a', 'ul', 'ol', 'li',
  'h1', 'h2', 'h3', 'h4', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'span', 'div', 'blockquote', 'code', 'pre', 'hr', 'img', 'figure', 'figcaption',
  'iframe', 'video', 'source', 'audio',
];

const ALLOWED_ATTR = [
  'href', 'target', 'rel', 'src', 'alt', 'width', 'height', 'class', 'style',
  'allow', 'allowfullscreen', 'frameborder', 'title', 'loading', 'controls',
  'type', 'colspan', 'rowspan',
];

/** Whitelist only YouTube, Google Maps, Vimeo, OpenStreetMap iframes */
const ALLOWED_IFRAME_HOSTS = [
  'www.youtube.com', 'youtube.com', 'www.youtube-nocookie.com',
  'player.vimeo.com',
  'www.google.com', 'maps.google.com',
  'www.openstreetmap.org',
];

function isAllowedIframe(src: string): boolean {
  try {
    const url = new URL(src);
    return ALLOWED_IFRAME_HOSTS.includes(url.hostname);
  } catch {
    return false;
  }
}

export const HtmlBlock: React.FC<{ content: string; title?: string }> = ({ content, title }) => {
  const sanitized = useMemo(() => {
    const clean = DOMPurify.sanitize(content, {
      ALLOWED_TAGS,
      ALLOWED_ATTR,
      ADD_TAGS: ['iframe'],
      ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder'],
    });

    // Post-process: remove disallowed iframes
    const div = document.createElement('div');
    div.innerHTML = clean;
    div.querySelectorAll('iframe').forEach((iframe) => {
      const src = iframe.getAttribute('src') || '';
      if (!isAllowedIframe(src)) iframe.remove();
    });

    return div.innerHTML;
  }, [content]);

  return (
    <div className="space-y-1.5">
      {title && <p className="text-[11px] font-black text-emerald-700 uppercase tracking-wider">{title}</p>}
      <div
        className="rich-html-block text-[13px] leading-relaxed text-gray-800 [&_a]:text-blue-600 [&_a]:underline [&_a]:font-bold [&_strong]:font-black [&_h1]:text-[15px] [&_h1]:font-extrabold [&_h1]:text-emerald-800 [&_h1]:mt-2 [&_h2]:text-[14px] [&_h2]:font-black [&_h2]:text-gray-900 [&_h2]:mt-1.5 [&_h3]:text-[13px] [&_h3]:font-black [&_h3]:mt-1 [&_ul]:space-y-0.5 [&_ul]:ml-3 [&_ul]:list-disc [&_ol]:space-y-0.5 [&_ol]:ml-3 [&_ol]:list-decimal [&_li]:text-[13px] [&_blockquote]:border-l-2 [&_blockquote]:border-emerald-300 [&_blockquote]:pl-2 [&_blockquote]:italic [&_blockquote]:text-gray-600 [&_code]:bg-gray-100 [&_code]:px-1 [&_code]:rounded [&_code]:text-[12px] [&_table]:w-full [&_table]:text-[12px] [&_th]:bg-emerald-50 [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_th]:font-black [&_td]:px-2 [&_td]:py-1 [&_td]:border-t [&_td]:border-gray-100 [&_img]:rounded-lg [&_img]:max-w-full [&_img]:h-auto [&_hr]:border-gray-200 [&_hr]:my-2 [&_iframe]:w-full [&_iframe]:rounded-xl [&_iframe]:border [&_iframe]:border-gray-200"
        dangerouslySetInnerHTML={{ __html: sanitized }}
      />
    </div>
  );
};
