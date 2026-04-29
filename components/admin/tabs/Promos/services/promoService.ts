import { Promotion } from '../../../../../types';
import { addPromotion as dbAddPromotion, updatePromotion as dbUpdatePromotion, getPromotions as dbGetPromotions } from '../../../../../services/dataService';

export const promoService = {
    getAll: async () => {
        return await dbGetPromotions();
    },
    add: async (promo: Partial<Promotion>) => {
        return await dbAddPromotion(promo as Promotion);
    },
    update: async (id: string, promo: Partial<Promotion>) => {
        return await dbUpdatePromotion(id, promo as Promotion);
    }
};
