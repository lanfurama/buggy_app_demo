import React from 'react';
import { LocationListBlock } from './blocks/LocationListBlock';
import { MapBlock } from './blocks/MapBlock';
import { MenuItemsBlock } from './blocks/MenuItemsBlock';
import { EventListBlock } from './blocks/EventListBlock';
import { ActionButtonsBlock } from './blocks/ActionButtonsBlock';
import { LinkBlock } from './blocks/LinkBlock';
import { VideoBlock } from './blocks/VideoBlock';
import { HtmlBlock } from './blocks/HtmlBlock';
import { ImageBlock } from './blocks/ImageBlock';
import { WeatherBlock } from './blocks/WeatherBlock';
import { InfoCardBlock } from './blocks/InfoCardBlock';
import { TableBlock } from './blocks/TableBlock';

export interface ContentBlock {
  type: string;
  [key: string]: any;
}

interface RichBlockRendererProps {
  blocks: ContentBlock[];
  onAction?: (action: string) => void;
}

export const RichBlockRenderer: React.FC<RichBlockRendererProps> = ({ blocks, onAction }) => (
  <div className="space-y-2.5">
    {blocks.map((block, i) => (
      <BlockSwitch key={i} block={block} onAction={onAction} />
    ))}
  </div>
);

/** Render inline markdown: **bold** and *italic* */
function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**'))
      return <strong key={i} className="font-bold">{part.slice(2, -2)}</strong>;
    if (part.startsWith('*') && part.endsWith('*'))
      return <em key={i}>{part.slice(1, -1)}</em>;
    return part;
  });
}

/** Markdown-aware text block: supports bold, bullet lists, numbered lists, headers */
const MarkdownText: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];
  let listType: 'ul' | 'ol' | null = null;

  function flushList() {
    if (!listItems.length) return;
    if (listType === 'ul') {
      elements.push(
        <ul key={`ul-${elements.length}`} className="space-y-0.5 mt-0.5 mb-0.5">
          {listItems.map((item, i) => (
            <li key={i} className="flex items-start gap-1.5 text-[13px]">
              <span className="text-emerald-600 mt-px leading-5 flex-shrink-0">•</span>
              <span className="leading-5 text-gray-700">{renderInline(item)}</span>
            </li>
          ))}
        </ul>,
      );
    } else {
      elements.push(
        <ol key={`ol-${elements.length}`} className="space-y-0.5 mt-0.5 mb-0.5">
          {listItems.map((item, i) => (
            <li key={i} className="flex items-start gap-1.5 text-[13px]">
              <span className="text-emerald-600 mt-px leading-5 flex-shrink-0 min-w-[14px]">{i + 1}.</span>
              <span className="leading-5 text-gray-700">{renderInline(item)}</span>
            </li>
          ))}
        </ol>,
      );
    }
    listItems = [];
    listType = null;
  }

  lines.forEach((line, i) => {
    const bulletMatch = line.match(/^[-*•]\s+(.+)/);
    if (bulletMatch) {
      if (listType !== 'ul') { flushList(); listType = 'ul'; }
      listItems.push(bulletMatch[1]);
      return;
    }
    const numMatch = line.match(/^\d+\.\s+(.+)/);
    if (numMatch) {
      if (listType !== 'ol') { flushList(); listType = 'ol'; }
      listItems.push(numMatch[1]);
      return;
    }
    flushList();
    if (!line.trim()) {
      elements.push(<br key={`br-${i}`} />);
      return;
    }
    const h2Match = line.match(/^##\s+(.+)/);
    if (h2Match) {
      elements.push(<p key={i} className="font-semibold text-[13px] text-gray-900 mt-2 mb-0.5">{renderInline(h2Match[1])}</p>);
      return;
    }
    const h1Match = line.match(/^#\s+(.+)/);
    if (h1Match) {
      elements.push(<p key={i} className="font-bold text-[15px] text-emerald-800 mt-2 mb-0.5">{renderInline(h1Match[1])}</p>);
      return;
    }
    elements.push(
      <p key={i} className="text-[13.5px] font-normal leading-relaxed text-gray-800">{renderInline(line)}</p>,
    );
  });
  flushList();

  return <div className="space-y-0.5">{elements}</div>;
};

const BlockSwitch: React.FC<{ block: ContentBlock; onAction?: (action: string) => void }> = ({ block, onAction }) => {
  switch (block.type) {
    case 'text':
      return block.content ? <MarkdownText content={block.content} /> : null;
    case 'location_list':
      return <LocationListBlock title={block.title} items={block.items} />;
    case 'map':
      return <MapBlock markers={block.markers} title={block.title} address={block.address} />;
    case 'menu_items':
      return <MenuItemsBlock title={block.title} items={block.items} />;
    case 'event_list':
      return <EventListBlock title={block.title} items={block.items} />;
    case 'action_buttons':
      return <ActionButtonsBlock buttons={block.buttons} onAction={onAction} />;
    case 'link':
      return <LinkBlock url={block.url} title={block.title} description={block.description} />;
    case 'video':
      return <VideoBlock url={block.url} title={block.title} description={block.description} />;
    case 'html':
      return <HtmlBlock content={block.content} title={block.title} />;
    case 'image':
      return <ImageBlock url={block.url} title={block.title} caption={block.caption} alt={block.alt} />;
    case 'weather':
      return <WeatherBlock title={block.title} location={block.location} current={block.current} forecast={block.forecast} />;
    case 'info_card':
      return <InfoCardBlock title={block.title} description={block.description} items={block.items} image={block.image} badge={block.badge} />;
    case 'table':
      return <TableBlock title={block.title} headers={block.headers} rows={block.rows} />;
    default:
      return block.content ? <MarkdownText content={block.content} /> : null;
  }
};
