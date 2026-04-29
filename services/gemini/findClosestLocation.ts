import logger from "../../utils/logger.js";
import { similarityScore } from "./locationUtils.js";
import { resolveFromSynonym } from "./locationSynonymMatch.js";
import { resolveByType } from "./locationTypeMatch.js";

type LocationEntry = { id?: string; name: string; type?: string };

export function findClosestLocation(
  searchTerm: string,
  locations: LocationEntry[]
): LocationEntry | null {
  if (!searchTerm || !locations || locations.length === 0) return null;

  const lowerSearch = searchTerm.toLowerCase().trim();
  logger.debug(`[FindClosestLocation] Searching for: "${lowerSearch}" amongst ${locations.length} locations`);

  // 0. Synonym map
  const synonymMatch = resolveFromSynonym(lowerSearch, locations);
  if (synonymMatch) return synonymMatch;

  // 1. Exact match
  let match = locations.find((loc) => loc.name.toLowerCase() === lowerSearch);
  if (match) return match;

  // 2. Normalized spaces
  match = locations.find(
    (loc) =>
      loc.name.toLowerCase().replace(/\s+/g, " ") ===
      lowerSearch.replace(/\s+/g, " ")
  );
  if (match) return match;

  // 3. Contains match
  match = locations.find((loc) => {
    const lowerLoc = loc.name.toLowerCase();
    return lowerLoc.includes(lowerSearch) || lowerSearch.includes(lowerLoc);
  });
  if (match) return match;

  // 4. Fuzzy (Levenshtein > 0.7)
  const matchesWithScore = locations
    .map((loc) => ({
      location: loc,
      score: similarityScore(lowerSearch, loc.name.toLowerCase()),
    }))
    .filter((m) => m.score > 0.7)
    .sort((a, b) => b.score - a.score);

  if (matchesWithScore.length > 0) return matchesWithScore[0].location;

  // 5. Type-based match
  const typeMatch = resolveByType(lowerSearch, locations);
  if (typeMatch) return typeMatch;

  // 6. Partial word match
  match = locations.find((loc) => {
    const words = lowerSearch.split(/\s+/).filter((w) => w.length > 2);
    const locWords = loc.name.toLowerCase().split(/\s+/);
    return words.some((word) =>
      locWords.some((locWord) => locWord.includes(word) || word.includes(locWord))
    );
  });
  if (match) return match;

  // 7. Character similarity fallback (> 0.5)
  const charSimilarity = locations
    .map((loc) => ({
      location: loc,
      score: similarityScore(lowerSearch, loc.name.toLowerCase()),
    }))
    .sort((a, b) => b.score - a.score);

  if (charSimilarity.length > 0 && charSimilarity[0].score > 0.5) {
    return charSimilarity[0].location;
  }

  return null;
}
