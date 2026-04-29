// ─── Menu Item Operations ─────────────────────────────────────────────────────
// Extracted from services/dataService.ts — getMenu (guest read path only).
// Admin CRUD (addMenuItem, updateMenuItem, deleteMenuItem) stays in dataService.ts.
import { apiClient } from '../../../../services/apiClient';
import type { MenuItem } from '../types';

type MenuCategory = 'Dining' | 'Spa' | 'Pool' | 'Butler';

/** Fetch menu items, optionally filtered by category and current language. */
export const getMenu = async (
  categoryFilter?: MenuCategory,
  language?: string,
): Promise<MenuItem[]> => {
  const params = new URLSearchParams();
  if (language) params.append('language', language);
  if (categoryFilter) params.append('category', categoryFilter);
  const qs = params.toString();
  const endpoint = `/menu-items${qs ? `?${qs}` : ''}`;

  const rows = await apiClient.get<any[]>(endpoint);
  let items: MenuItem[] = rows.map((r) => ({
    id: r.id.toString(),
    name: r.name,
    price: parseFloat(r.price),
    category: r.category,
    description: r.description ?? '',
    translations: r.translations ?? undefined,
  }));

  if (categoryFilter) {
    items = items.filter((i) => i.category === categoryFilter);
  }
  return items;
};
