import { useMemo, useState } from 'react';

export const useHistory = (serviceHistory: any[], historyFilterType: string, historyFilterDate: string, onRefresh?: () => Promise<void>) => {
    const [isRefreshing, setIsRefreshing] = useState(false);

    const handleRefresh = async () => {
        if (!onRefresh) return;
        setIsRefreshing(true);
        try {
            await onRefresh();
        } finally {
            setIsRefreshing(false);
        }
    };

    const filteredHistory = useMemo(() => {
        return serviceHistory.filter(req => {
            const matchesType = historyFilterType === 'ALL' || req.type === historyFilterType;
            const date = new Date(req.timestamp);
            if (isNaN(date.getTime())) return false;
            const reqDate = date.toISOString().split('T')[0];
            const matchesDate = !historyFilterDate || reqDate === historyFilterDate;
            return matchesType && matchesDate;
        });
    }, [serviceHistory, historyFilterType, historyFilterDate]);

    return {
        isRefreshing,
        handleRefresh,
        filteredHistory
    };
};
