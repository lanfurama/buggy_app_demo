import React from 'react';
import { FileText } from 'lucide-react';
import { ResortEvent } from '../../../../../types';
import { formatEventDate } from '../utils';
import { getLocalizedField } from '../../../../../utils/i18nUtils';

interface EventTableProps {
    events: ResortEvent[];
    onEdit: (event: ResortEvent) => void;
}

export const EventTable: React.FC<EventTableProps> = ({ events, onEdit }) => {
    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="divide-y divide-gray-100">
                {events.length === 0 ? (
                    <div className="p-8 text-center text-gray-500 font-medium">
                        No events found
                    </div>
                ) : (
                    events.map((event) => (
                        <div key={event.id} className="p-4 flex justify-between items-center hover:bg-gray-50 transition-colors">
                            <div>
                                <div className="font-bold text-gray-800">{getLocalizedField(event.title, 'en')}</div>
                                <div className="text-sm text-emerald-600">{formatEventDate(event.date)} • {event.time}</div>
                                <div className="text-xs text-gray-500 mt-1">{getLocalizedField(event.location, 'en')}</div>
                            </div>
                            <div className="flex items-center space-x-1">
                                <button
                                    onClick={() => onEdit(event)}
                                    className="text-emerald-600 p-2 hover:bg-emerald-50 rounded-lg transition-colors"
                                    title="Edit"
                                >
                                    <FileText size={16} />
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};
