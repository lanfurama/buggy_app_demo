import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AdminOutletContext } from '../../constants';
import { useHistory } from './hooks/useHistory';
import { HistoryFilters } from './components/HistoryFilters';
import { HistoryTable } from './components/HistoryTable';

export const HistoryTab: React.FC = () => {
    const { data, refreshData } = useOutletContext<AdminOutletContext>();
    const [historyFilterType, setHistoryFilterType] = useState('ALL');
    const [historyFilterDate, setHistoryFilterDate] = useState('');

    const onRefresh = () => refreshData('serviceHistory');

    const { isRefreshing, handleRefresh, filteredHistory } = useHistory(
        data.serviceHistory,
        historyFilterType,
        historyFilterDate,
        onRefresh
    );

    return (
        <>
            <HistoryFilters
                filterType={historyFilterType}
                onFilterTypeChange={setHistoryFilterType}
                filterDate={historyFilterDate}
                onFilterDateChange={setHistoryFilterDate}
                onRefresh={handleRefresh}
                isRefreshing={isRefreshing}
            />
            <HistoryTable history={filteredHistory} />
        </>
    );
};
