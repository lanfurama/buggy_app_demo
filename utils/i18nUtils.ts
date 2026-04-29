
/**
 * Utility to extract a localized string from a field that might be:
 * 1. A direct string (e.g., "Wagyu Burger")
 * 2. A multilingual object (e.g., { en: "Wagyu Burger", vi: "Bánh Burger Wagyu" })
 * 3. A JSON stringified object (e.g., '{"en": "...", "vi": "..."}')
 * 
 * @param field The field value from the backend
 * @param locale The current user locale (e.g., 'en', 'vi', 'ko')
 * @param fallbackLocale The fallback locale if the requested one is missing (defaults to 'en')
 * @returns The localized string or a fallback
 */
export function getLocalizedField(
  field: any,
  locale: string = 'en',
  fallbackLocale: string = 'en'
): string {
  if (field === null || field === undefined) return '';

  let data = field;

  // Case: Field is a string - check if it's a JSON stringified object
  if (typeof field === 'string') {
    const trimmed = field.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        data = JSON.parse(trimmed);
      } catch (e) {
        // Not valid JSON, treat as a regular string
        return field;
      }
    } else {
      // Regular string
      return field;
    }
  }

  // Case: Field is an array - take the first element if it's a string, otherwise recurse
  if (Array.isArray(data)) {
    if (data.length === 0) return '';
    return getLocalizedField(data[0], locale, fallbackLocale);
  }

  // Case: Field is a multilingual object { en: "...", vi: "..." }
  if (typeof data === 'object') {
    // Try requested locale
    if (data[locale]) return String(data[locale]);
    
    // Try fallback locale
    if (data[fallbackLocale]) return String(data[fallbackLocale]);

    // Try variants (e.g., 'English' instead of 'en')
    const langMap: Record<string, string> = {
      'en': 'English',
      'vi': 'Vietnamese',
      'ko': 'Korean',
      'ja': 'Japanese',
      'zh': 'Chinese',
      'fr': 'French',
      'ru': 'Russian'
    };
    
    const longLang = langMap[locale];
    if (longLang && data[longLang]) return String(data[longLang]);

    const longFallback = langMap[fallbackLocale];
    if (longFallback && data[longFallback]) return String(data[longFallback]);

    // Final fallback: return the first available string value
    const values = Object.values(data).filter(v => typeof v === 'string');
    if (values.length > 0) return String(values[0]);
    
    // If no strings found, check if values are objects and recurse (e.g. { en: { name: "..." } })
    const objectValues = Object.values(data).filter(v => v && typeof v === 'object');
    if (objectValues.length > 0) return getLocalizedField(objectValues[0], locale, fallbackLocale);
  }

  return String(field || '');
}

/**
 * Enhanced helper for objects that have a 'translations' property (legacy format)
 * and potentially multilingual direct fields (new format).
 */
export function getLocalizedValue(
  item: any,
  fieldName: string,
  locale: string = 'en'
): string {
  if (!item) return '';

  let translations = item.translations;
  if (typeof translations === 'string') {
    try {
      translations = JSON.parse(translations);
    } catch (e) {
      translations = null;
    }
  }

  // 1. Check legacy translations property: item.translations[locale][fieldName]
  const langMap: Record<string, string> = {
    'en': 'English',
    'vi': 'Vietnamese',
    'ko': 'Korean',
    'ja': 'Japanese',
    'zh': 'Chinese',
    'fr': 'French',
    'ru': 'Russian'
  };

  if (translations) {
    const tr = translations[locale] || translations[langMap[locale]];
    if (tr && tr[fieldName]) return String(tr[fieldName]);
  }

  // 2. Check the field itself (new format: item[fieldName] is an object)
  return getLocalizedField(item[fieldName], locale);
}
