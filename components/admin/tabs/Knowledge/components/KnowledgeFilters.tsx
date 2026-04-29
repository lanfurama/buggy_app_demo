import React from 'react';
import { Plus, X, RefreshCw } from 'lucide-react';

interface KnowledgeFiltersProps {
    onRefresh: () => void;
    isRefreshing: boolean;
    onAddClick: () => void;
    showForm: boolean;
    isEdit: boolean;
}

export const KnowledgeFilters: React.FC<KnowledgeFiltersProps> = ({
    onRefresh, isRefreshing, onAddClick, showForm, isEdit
}) => {
    return (
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
            <h2 className="text-xl font-bold text-gray-800 flex items-center">AI Chatbot Knowledge Base</h2>
            <div className="flex items-center gap-2">
                <button
                    onClick={onRefresh}
                    disabled={isRefreshing}
                    className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-70"
                    title="Refresh"
                >
                    <RefreshCw size={18} className={isRefreshing ? 'animate-spin' : ''} />
                </button>
                <button
                    onClick={onAddClick}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center justify-center space-x-2 shadow-md flex-1 md:flex-none"
                >
                    {showForm && !isEdit ? <X size={18} /> : <Plus size={18} />}
                    <span>{showForm && !isEdit ? 'Cancel' : 'Add Knowledge'}</span>
                </button>
            </div>
        </div>
    );
};
