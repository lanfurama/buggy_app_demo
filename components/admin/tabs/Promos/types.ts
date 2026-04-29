import { Promotion } from '../../../../types';

export interface PromosTabProps {
    promotions: Promotion[];
    onDelete: (id: string) => Promise<void>;
    onRefresh: () => Promise<void>;
    setPromotions: (promotions: Promotion[]) => void;
}

export interface PromoFormState {
    title: string;
    description: string;
    discount: string;
    validUntil: string;
    imageColor: string;
    imageUrl: string;
}
