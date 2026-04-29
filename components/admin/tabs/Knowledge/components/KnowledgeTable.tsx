import React from 'react';
import { FileText, Trash2 } from 'lucide-react';
import { KnowledgeItem } from '../../../../../types';

interface KnowledgeTableProps {
    knowledge: KnowledgeItem[];
    onEdit: (item: KnowledgeItem) => void;
    onDelete: (id: string) => void;
}

export const KnowledgeTable: React.FC<KnowledgeTableProps> = ({ knowledge, onEdit, onDelete }) => {
    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="divide-y divide-gray-100">
                {knowledge.length === 0 ? (
                    <div className="p-8 text-center text-gray-500 font-medium">
                        No knowledge items found
                    </div>
                ) : (
                    knowledge.map((k) => (
                        <div key={k.id} className="p-4 flex justify-between items-start hover:bg-gray-50 transition-colors">
                            <div className="pr-4 flex-1">
                                <div className="font-semibold text-emerald-800 text-sm mb-1">Q: {k.question}</div>
                                <div className="text-gray-600 text-sm">A: {k.answer}</div>
                            </div>
                            <div className="flex items-center space-x-1">
                                <button
                                    onClick={() => onEdit(k)}
                                    className="text-emerald-600 p-2 hover:bg-emerald-50 rounded-lg transition-colors"
                                    title="Edit"
                                >
                                    <FileText size={16} />
                                </button>
                                <button
                                    onClick={() => onDelete(k.id)}
                                    className="text-red-500 p-2 hover:bg-red-50 rounded-lg transition-colors"
                                    title="Delete"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};
