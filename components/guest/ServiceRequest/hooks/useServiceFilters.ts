// Extracted from components/ServiceBooking.tsx — filter/sort state + derived list.
import { useState, useMemo } from 'react';
import type { MenuItem } from '../types';
import type { PriceFilter, DietaryFilter, DurationFilter, SortBy } from '../components/ServiceFilters';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { getLocalizedValue } from '../../../../utils/i18nUtils';

const isVegetarian = (item: MenuItem, lang: string): boolean => {
  const name = getLocalizedValue(item, 'name', lang);
  const desc = getLocalizedValue(item, 'description', lang);
  const text = `${name} ${desc}`.toLowerCase();
  const meat = ['beef','pork','chicken','meat','bò','heo','gà','thịt','burger','steak','fish','cá','seafood','hải sản'];
  const veg = ['vegetarian','chay','rau','vegetable','salad','fruit','tofu','đậu'];
  if (meat.some(k => text.includes(k))) return false;
  return veg.some(k => text.includes(k));
};

const isVegan = (item: MenuItem, lang: string): boolean => {
  if (!isVegetarian(item, lang)) return false;
  const name = getLocalizedValue(item, 'name', lang);
  const desc = getLocalizedValue(item, 'description', lang);
  const text = `${name} ${desc}`.toLowerCase();
  const nonVegan = ['milk','cheese','butter','egg','sữa','phô mai','bơ','trứng','cream','kem'];
  const vegan = ['vegan','thuần chay','plant-based','không sữa','no dairy','no egg','không trứng'];
  if (nonVegan.some(k => text.includes(k))) return false;
  return vegan.some(k => text.includes(k));
};

const getDuration = (item: MenuItem, lang: string): DurationFilter | null => {
  const name = getLocalizedValue(item, 'name', lang);
  const desc = getLocalizedValue(item, 'description', lang);
  const text = `${name} ${desc}`.toLowerCase();
  if (text.includes('15 phút') || text.includes('15 minutes')) return '15_MIN';
  if (text.includes('30 phút') || text.includes('30 minutes') || text.includes('1/2 hour') || text.includes('nửa giờ')) return '30_MIN';
  if (text.includes('1 giờ') || text.includes('1 hour')) return '1_HOUR';
  if (text.includes('2 giờ') || text.includes('2 hours')) return '2_HOURS';
  if (text.includes('4 giờ') || text.includes('4 hours')) return '4_HOURS';
  return null;
};

export const useServiceFilters = (serviceType: string, items: MenuItem[]) => {
  const { language } = useTranslation();
  const [priceFilter, setPriceFilter] = useState<PriceFilter>('ALL');
  const [dietaryFilter, setDietaryFilter] = useState<DietaryFilter>('ALL');
  const [durationFilter, setDurationFilter] = useState<DurationFilter>('ALL');
  const [sortBy, setSortBy] = useState<SortBy>('NAME');

  const filtered = useMemo(() => {
    const f = [...items].filter(item => {
      const p = item.price;
      const matchesPrice = priceFilter === 'ALL' || (priceFilter === 'UNDER_100K' && p < 100000) ||
        (priceFilter === '100K_300K' && p >= 100000 && p < 300000) ||
        (priceFilter === '300K_500K' && p >= 300000 && p < 500000) || (priceFilter === 'OVER_500K' && p >= 500000);
      const matchesDietary = serviceType !== 'DINING' || dietaryFilter === 'ALL' ||
        (dietaryFilter === 'VEGETARIAN' && isVegetarian(item, language)) ||
        (dietaryFilter === 'VEGAN' && isVegan(item, language));
      const matchesDuration = serviceType !== 'POOL' || durationFilter === 'ALL' ||
        getDuration(item, language) === durationFilter;
      return matchesPrice && matchesDietary && matchesDuration;
    });
    f.sort((a, b) => {
      if (sortBy === 'PRICE_LOW') return a.price - b.price;
      if (sortBy === 'PRICE_HIGH') return b.price - a.price;
      return getLocalizedValue(a, 'name', language).localeCompare(getLocalizedValue(b, 'name', language));
    });
    return f;
  }, [items, priceFilter, dietaryFilter, durationFilter, sortBy, language, serviceType]);

  return { priceFilter, dietaryFilter, durationFilter, sortBy, setPriceFilter, setDietaryFilter, setDurationFilter, setSortBy, filtered };
};
