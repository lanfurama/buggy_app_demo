export interface HistoryTabProps {
    serviceHistory: any[];
    historyFilterType: string;
    setHistoryFilterType: (type: string) => void;
    historyFilterDate: string;
    setHistoryFilterDate: (date: string) => void;
    onRefresh?: () => Promise<void>;
}

export type HistoryFilterType = 'ALL' | 'BUGGY' | 'DINING' | 'SPA' | 'POOL' | 'BUTLER';
