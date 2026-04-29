import React, { useState } from 'react';
import ConciergeChat from '../../../../../ConciergeChat';
import { useTestChat } from './hooks/useTestChat';
import { TestLogsTable } from './components/TestLogsTable';

export const TestTab: React.FC = () => {
  const { logs, fetchLogs } = useTestChat();
  const [showLogs, setShowLogs] = useState(false);

  const toggleLogs = () => {
    if (!showLogs) fetchLogs(1);
    setShowLogs(s => !s);
  };

  return (
    <div>
      {/* Reuse ConciergeChat in admin mode */}
      <div className="rounded-xl border-2 border-gray-200 overflow-hidden shadow-lg" style={{ height: '600px' }}>
        <ConciergeChat onClose={() => {}} mode="admin" />
      </div>

      <div className="mt-4">
        <button
          onClick={toggleLogs}
          className="text-sm font-semibold text-emerald-700 hover:text-emerald-900 underline underline-offset-2"
        >
          {showLogs ? 'Hide Test Logs' : 'View Test Logs'}
        </button>

        {showLogs && (
          <TestLogsTable logs={logs} onRefresh={fetchLogs} />
        )}
      </div>
    </div>
  );
};
