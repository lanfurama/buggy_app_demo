import { MenuItem } from '../../../../types';

export interface MenuTabProps {
    menu: MenuItem[];
    onDelete: (id: string) => Promise<void>;
    onRefresh: () => Promise<void>;
}

export type MenuCategory = 'ALL' | 'Dining' | 'Spa' | 'Pool' | 'Butler';

export interface MenuFormState {
    name: string;
    price: number;
    category: 'Dining' | 'Spa' | 'Pool' | 'Butler';
    description: string;
}
