import { SYNONYM_MAP, similarityScore } from "./locationUtils.js";

type LocationEntry = { id?: string; name: string; type?: string };

export function resolveFromSynonym(
  lowerSearch: string,
  locations: LocationEntry[]
): LocationEntry | null {
  for (const [key, target] of Object.entries(SYNONYM_MAP)) {
    if (lowerSearch.includes(key) || key.includes(lowerSearch)) {
      const match = locations.find((l) => l.name === target);
      if (match) return match;
    }

    if (similarityScore(lowerSearch, key) > 0.85) {
      const match = locations.find((l) => l.name === target);
      if (match) return match;
    }
  }
  return null;
}
