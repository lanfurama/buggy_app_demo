import React, { useState, useEffect, useCallback } from 'react';
import { Database, RefreshCw, Trash2, CheckCircle, AlertCircle, Loader2, Zap } from 'lucide-react';
import { apiClient } from '../../../../../../services/apiClient';

interface EmbeddingStatus {
  embeddings: Array<{ source_type: string; count: string }>;
  totalEmbeddings: number;
  config: any;
  activeProvider: string | null;
  method: 'vector' | 'keyword';
}

interface RebuildReport {
  total: number;
  succeeded: number;
  failed: number;
  durationMs: number;
  method: 'vector' | 'keyword';
}

export const EmbeddingsTab: React.FC = () => {
  const [status, setStatus] = useState<EmbeddingStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRebuilding, setIsRebuilding] = useState(false);
  const [lastReport, setLastReport] = useState<RebuildReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      const data = await apiClient.get<EmbeddingStatus>('/chatbot/embeddings/status');
      setStatus(data);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { loadStatus(); }, [loadStatus]);

  const handleRebuild = async () => {
    setIsRebuilding(true);
    setLastReport(null);
    try {
      const report = await apiClient.post<RebuildReport>('/chatbot/embeddings/rebuild');
      setLastReport(report);
      await loadStatus();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsRebuilding(false);
    }
  };

  const handleClear = async () => {
    if (!confirm('Clear all embeddings? You will need to rebuild after.')) return;
    try {
      await apiClient.delete('/chatbot/embeddings/clear');
      await loadStatus();
      setLastReport(null);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const SOURCE_LABELS: Record<string, string> = {
    knowledge_item: 'Knowledge Base',
    location: 'Locations',
    menu_item: 'Menu Items',
    event: 'Events',
    promotion: 'Promotions',
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Status header */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Database size={18} className="text-emerald-600" />
            <h3 className="font-bold text-gray-900">Embedding Index</h3>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
              status?.method === 'vector'
                ? 'bg-purple-100 text-purple-700'
                : 'bg-blue-100 text-blue-700'
            }`}>
              {status?.method === 'vector' ? 'Vector Search' : 'Keyword Search (BM25)'}
            </span>
            {status?.activeProvider && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-gray-100 text-gray-600">
                {status.activeProvider}
              </span>
            )}
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
          {status?.embeddings.map((emb) => (
            <div key={emb.source_type} className="bg-gray-50 rounded-lg px-3 py-2 border border-gray-100">
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">{SOURCE_LABELS[emb.source_type] || emb.source_type}</p>
              <p className="text-lg font-black text-gray-900">{emb.count}</p>
            </div>
          ))}
          <div className="bg-emerald-50 rounded-lg px-3 py-2 border border-emerald-100">
            <p className="text-[10px] font-black text-emerald-600 uppercase tracking-wider">Total</p>
            <p className="text-lg font-black text-emerald-700">{status?.totalEmbeddings || 0}</p>
          </div>
        </div>

        {status?.config?.last_full_embed && (
          <p className="text-[11px] text-gray-400 font-medium">
            Last rebuild: {new Date(status.config.last_full_embed).toLocaleString()}
          </p>
        )}
      </div>

      {/* Method explanation */}
      <div className={`rounded-xl border p-3 ${
        status?.method === 'vector' ? 'bg-purple-50 border-purple-200' : 'bg-blue-50 border-blue-200'
      }`}>
        <div className="flex items-start gap-2">
          <Zap size={14} className={status?.method === 'vector' ? 'text-purple-500 mt-0.5' : 'text-blue-500 mt-0.5'} />
          <div>
            <p className="text-[12px] font-bold text-gray-900">
              {status?.method === 'vector'
                ? 'Using semantic vector search (AI embeddings)'
                : 'Using keyword search (BM25 algorithm)'}
            </p>
            <p className="text-[11px] text-gray-500 mt-0.5">
              {status?.method === 'vector'
                ? 'Queries are embedded and matched semantically against content vectors. Requires Gemini or OpenAI as active provider.'
                : 'Queries are matched using keyword relevance scoring. Works with any provider (including OpenRouter). Switch to Gemini/OpenAI for semantic search.'}
            </p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={handleRebuild}
          disabled={isRebuilding}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 disabled:opacity-50 transition-all active:scale-[0.98]"
        >
          {isRebuilding ? (
            <><Loader2 size={16} className="animate-spin" /> Rebuilding...</>
          ) : (
            <><RefreshCw size={16} /> Rebuild All Embeddings</>
          )}
        </button>
        <button
          onClick={handleClear}
          disabled={isRebuilding || !status?.totalEmbeddings}
          className="px-4 py-2.5 bg-white text-red-600 rounded-xl font-bold text-sm border-2 border-red-200 hover:bg-red-50 disabled:opacity-50 transition-all"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {/* Last rebuild report */}
      {lastReport && (
        <div className={`rounded-xl border p-3 ${lastReport.failed ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'}`}>
          <div className="flex items-center gap-2 mb-1">
            {lastReport.failed ? <AlertCircle size={14} className="text-amber-500" /> : <CheckCircle size={14} className="text-emerald-500" />}
            <span className="text-[12px] font-bold text-gray-900">Rebuild Complete</span>
          </div>
          <div className="flex gap-4 text-[11px] text-gray-600 font-medium">
            <span>Total: {lastReport.total}</span>
            <span className="text-emerald-600">OK: {lastReport.succeeded}</span>
            {lastReport.failed > 0 && <span className="text-red-600">Failed: {lastReport.failed}</span>}
            <span>Time: {(lastReport.durationMs / 1000).toFixed(1)}s</span>
            <span className="uppercase font-black text-[10px]">{lastReport.method}</span>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-[12px] text-red-700 font-medium">
          {error}
        </div>
      )}
    </div>
  );
};
