// Context and provider for guest buggy status; delegates polling/timing/chime to dedicated hooks
import React, { createContext, useState, useContext, ReactNode } from 'react';
import { BuggyStatus, UserRole } from '../types';
import { useBuggyStatusPoller } from '../hooks/useBuggyStatusPoller';
import { useBuggyWaitTimer } from '../hooks/useBuggyWaitTimer';
import { useBuggySearchingChime } from '../hooks/useBuggySearchingChime';

interface BuggyStatusContextProps {
  buggyStatus: BuggyStatus | null;
  buggyWaitTime: number;
}

const BuggyStatusContext = createContext<BuggyStatusContextProps | undefined>(undefined);

export const BuggyStatusProvider: React.FC<{
  children: ReactNode;
  user: { role: UserRole; roomNumber?: string } | null;
  currentView?: string;
}> = ({ children, user, currentView = '' }) => {
  const [buggyStatus, setBuggyStatus] = useState<BuggyStatus | null>(null);
  const [buggyWaitTime, setBuggyWaitTime] = useState<number>(0);
  const isOnBuggyPage = currentView === 'BUGGY';

  const { activeRideTimestampRef, prevBuggyWaitTimeRef } = useBuggyStatusPoller({
    user, currentView, setBuggyStatus, setBuggyWaitTime,
  });

  useBuggyWaitTimer({
    user, buggyStatus, isOnBuggyPage, activeRideTimestampRef, prevBuggyWaitTimeRef, setBuggyWaitTime,
  });

  useBuggySearchingChime(buggyStatus);

  return (
    <BuggyStatusContext.Provider value={{ buggyStatus, buggyWaitTime }}>
      {children}
    </BuggyStatusContext.Provider>
  );
};

export const useBuggyStatus = () => {
  const context = useContext(BuggyStatusContext);
  if (!context) return { buggyStatus: null, buggyWaitTime: 0 };
  return context;
};
