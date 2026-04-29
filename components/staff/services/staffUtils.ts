import { getLocalizedValue } from '../../../utils/i18nUtils';
import { ServiceRequest } from '../../../types';

export const formatTime = (ts?: number) => {
    if (!ts) return '-';
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export const getElapsedTime = (timestamp: number) => {
    if (!timestamp || isNaN(timestamp)) return '-';
    const mins = Math.floor((Date.now() - timestamp) / 60000);
    if (isNaN(mins)) return '-';
    if (mins < 1) return '< 1m';
    if (mins < 60) return `${mins}m`;
    return `${Math.floor(mins / 60)}h ${mins % 60}m`;
};

export const isUrgent = (timestamp: number) => {
    if (!timestamp || isNaN(timestamp)) return false;
    return (Date.now() - timestamp) > 15 * 60 * 1000;
};

export const getStatusStyle = (status: string) => {
    switch (status) {
        case 'PENDING': return 'bg-amber-100 text-amber-700 border-amber-200';
        case 'CONFIRMED': return 'bg-blue-100 text-blue-700 border-blue-200';
        case 'COMPLETED': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
        default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
};

export const getTypeStyle = (type: string) => {
    switch (type) {
        case 'DINING': return 'bg-amber-100 text-amber-800 border-amber-200';
        case 'SPA': return 'bg-pink-100 text-pink-800 border-pink-200';
        case 'POOL': return 'bg-blue-100 text-blue-800 border-blue-200';
        case 'BUTLER': return 'bg-purple-100 text-purple-800 border-purple-200';
        case 'HOUSEKEEPING': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
        default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
};

export const parseOrderDetails = (req: ServiceRequest) => {
    let orderItems: Array<{ name: string }> = [];
    let orderNote = '';
    if (req.items && req.items.length > 0) {
        orderItems = req.items.map((item: any) => ({
            ...item,
            name: getLocalizedValue(item, 'name', 'en')
        }));
    } else if (req.details) {
        const details = req.details.trim();
        if (details.includes('Items:')) {
            const itemsMatch = details.match(/Items:\s*(.+?)(?:\s*Order for:|$)/);
            if (itemsMatch?.[1]) {
                orderItems = itemsMatch[1].trim().replace(/\.$/, '').split(',').filter((i: string) => i.trim()).map((name: string) => ({ name: name.trim() }));
            }
        }
        const noteMatch = details.match(/Order for:\s*(.+)/);
        if (noteMatch?.[1]) orderNote = noteMatch[1].trim();
    }
    return { orderItems, orderNote };
};
