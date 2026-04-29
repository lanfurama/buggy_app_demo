export const SYNONYM_MAP: Record<string, string> = {
  "nhà hàng ý": "Don Cipriani's Italian Restaurant",
  "italian restaurant": "Don Cipriani's Italian Restaurant",
  "italian": "Don Cipriani's Italian Restaurant",
  "don cipriani": "Don Cipriani's Italian Restaurant",
  "nhà hàng": "Cafe Indochine",
  "lễ tân": "Main Lobby",
  "sảnh": "Main Lobby",
  "lobby": "Main Lobby",
  "reception": "Main Lobby",
  "hồ bơi": "Lagoon Pool",
  "pool": "Lagoon Pool",
  "biển": "Main Lobby",
  "bãi biển": "Main Lobby",
  "villa reception": "Resort Villas Reception",
  "lễ tân khu villa": "Resort Villas Reception",
};

export function levenshteinDistance(str1: string, str2: string): number {
  const matrix: number[][] = [];
  const len1 = str1.length;
  const len2 = str2.length;

  if (len1 === 0) return len2;
  if (len2 === 0) return len1;

  for (let i = 0; i <= len2; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= len1; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= len2; i++) {
    for (let j = 1; j <= len1; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[len2][len1];
}

export function similarityScore(str1: string, str2: string): number {
  const maxLen = Math.max(str1.length, str2.length);
  if (maxLen === 0) return 1;
  const distance = levenshteinDistance(str1.toLowerCase(), str2.toLowerCase());
  return 1 - distance / maxLen;
}
