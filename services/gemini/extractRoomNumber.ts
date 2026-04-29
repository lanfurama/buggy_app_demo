export function extractRoomNumber(text: string): string | null {
  if (!text) return null;
  const trimmed = text.trim();

  const roomPatterns = [
    /(?:room|phòng|rồm|r)\s*:?\s*([A-Z]{1,3}\d{0,3}[A-Z]?|\d{2,4}[A-Z]?)/i,
    /(?:villa|biệt thự|v)\s*:?\s*([A-Z]\d{1,3})/i,
    /(?:số|number|no\.?|#)\s*:?\s*([A-Z]{1,3}\d{0,3}[A-Z]?|\d{2,4}[A-Z]?)/i,
  ];

  for (const pattern of roomPatterns) {
    const match = trimmed.match(pattern);
    if (match && match[1]) {
      const extracted = match[1].trim().toUpperCase();
      if (/^[A-Z]{1,3}\d{0,3}[A-Z]?$|^\d{2,4}[A-Z]?$|^[A-Z]\d{1,3}$/.test(extracted)) {
        return extracted;
      }
    }
  }

  const directPatterns = [
    /^([A-Z]{2,3})$/i,
    /^([A-Z]\d{1,3})$/i,
    /^([A-Z]?\d{2,4}[A-Z]?)$/i,
    /^([DP]\d{1,2})$/i,
  ];

  for (const pattern of directPatterns) {
    if (pattern.test(trimmed)) {
      return trimmed.toUpperCase();
    }
  }

  const inTextPatterns = [
    /\b([A-Z]{2,3})\b/i,
    /\b([A-Z]\d{1,3})\b/i,
    /\b([A-Z]?\d{2,4}[A-Z]?)\b/i,
    /\b([DP]\d{1,2})\b/i,
  ];

  const excludeWords = [
    "ACC","THE","AND","FOR","ARE","BUT","NOT","YOU","ALL","CAN","HER","WAS",
    "ONE","OUR","OUT","DAY","GET","HAS","HIM","HIS","HOW","ITS","MAY","NEW",
    "NOW","OLD","SEE","TWO","WAY","WHO","BOY","DID","ITS","LET","PUT","SAY",
    "SHE","TOO","USE",
  ];

  for (const pattern of inTextPatterns) {
    const match = trimmed.match(pattern);
    if (match && match[1]) {
      const extracted = match[1].trim().toUpperCase();
      if (!excludeWords.includes(extracted) && extracted.length >= 2) {
        return extracted;
      }
    }
  }

  return null;
}
