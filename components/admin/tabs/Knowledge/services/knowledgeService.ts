import { KnowledgeItem } from '../../../../../types';
import { addKnowledgeItem as dbAddKnowledgeItem, updateKnowledgeItem as dbUpdateKnowledgeItem, getKnowledgeBase as dbGetKnowledgeBase } from '../../../../../services/dataService';

export const knowledgeService = {
    getAll: async () => {
        return await dbGetKnowledgeBase();
    },
    add: async (item: Partial<KnowledgeItem>) => {
        return await dbAddKnowledgeItem(item as KnowledgeItem);
    },
    update: async (id: string, item: Partial<KnowledgeItem>) => {
        return await dbUpdateKnowledgeItem(id, item as KnowledgeItem);
    }
};
