import { MenuItem } from '../../../../../types';
import { addMenuItem as dbAddMenuItem, updateMenuItem as dbUpdateMenuItem } from '../../../../../services/dataService';
import { generateTranslations } from '../../../../../services/geminiService';

export const menuService = {
    add: async (item: MenuItem) => {
        return await dbAddMenuItem(item);
    },
    update: async (id: string, item: MenuItem) => {
        return await dbUpdateMenuItem(id, item);
    },
    translate: async (content: Record<string, string>) => {
        return await generateTranslations(content);
    }
};
