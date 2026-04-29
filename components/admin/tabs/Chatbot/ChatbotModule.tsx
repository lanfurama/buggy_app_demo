import React, { useState } from 'react';
import { ProviderTab } from './tabs/ProviderTab/ProviderTab';
import { KnowledgeTab } from './tabs/KnowledgeTab/KnowledgeTab';
import { TestTab } from './tabs/TestTab/TestTab';
import { EmbeddingsTab } from './tabs/EmbeddingsTab/EmbeddingsTab';

type TabId = 'provider' | 'knowledge' | 'embeddings' | 'livetest';

const TABS: { id: TabId; label: string }[] = [
  { id: 'provider',   label: 'AI Provider' },
  { id: 'knowledge',  label: 'Knowledge Base' },
  { id: 'embeddings', label: 'Embeddings' },
  { id: 'livetest',   label: 'Live Test' },
];

export const ChatbotModule: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('provider');

  return (
    <div className="max-w-6xl mx-auto">
      {/* Tab bar */}
      <div className="flex border-b border-gray-200 mb-4 overflow-x-auto no-scrollbar">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 -mb-px whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-gray-400 hover:text-gray-600'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="animate-in fade-in duration-300">
        {activeTab === 'provider'   && <ProviderTab />}
        {activeTab === 'knowledge'  && <KnowledgeTab />}
        {activeTab === 'embeddings' && <EmbeddingsTab />}
        {activeTab === 'livetest'   && <TestTab />}
      </div>
    </div>
  );
};
