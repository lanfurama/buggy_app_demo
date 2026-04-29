import { useState, useCallback } from 'react';
import { ViewMode, ServiceTypeFilter, MobileTab } from '../types';

export const useStaffFilters = () => {
    const [viewMode, setViewMode] = useState<ViewMode>('ACTIVE');
    const [serviceTypeFilter, setServiceTypeFilter] = useState<ServiceTypeFilter>('ALL');
    const [activeTab, setActiveTab] = useState<MobileTab>('orders');
    const [newOrderAlert, setNewOrderAlert] = useState(false);

    const handleNewOrderClick = useCallback(() => {
        setNewOrderAlert(false);
        setViewMode('ACTIVE');
        setActiveTab('orders');
    }, []);

    const handleTabChange = useCallback((tab: MobileTab) => {
        setActiveTab(tab);
        if (tab === 'orders') setViewMode('ACTIVE');
        if (tab === 'history') setViewMode('HISTORY');
    }, []);

    return {
        viewMode, setViewMode,
        serviceTypeFilter, setServiceTypeFilter,
        activeTab, handleTabChange,
        newOrderAlert, setNewOrderAlert,
        handleNewOrderClick
    };
};
