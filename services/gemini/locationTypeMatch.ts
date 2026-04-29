type LocationEntry = { id?: string; name: string; type?: string };

export function resolveByType(
  lowerSearch: string,
  locations: LocationEntry[]
): LocationEntry | null {
  const typeMatch = lowerSearch.match(
    /(pool|hồ bơi|restaurant|nhà hàng|villa|biệt thự|lobby|sảnh|beach|bãi biển|reception|spa)/i
  );
  if (!typeMatch) return null;

  const term = typeMatch[1].toLowerCase();

  if (term === "pool" || term === "hồ bơi") {
    const specificPool = locations.find(
      (loc) =>
        loc.type === "FACILITY" &&
        (loc.name.toLowerCase().includes("lagoon pool") ||
          loc.name.toLowerCase().includes("ocean pool"))
    );
    if (specificPool) return specificPool;

    const poolLocs = locations.filter(
      (loc) =>
        loc.type === "FACILITY" && loc.name.toLowerCase().includes("pool")
    );
    if (poolLocs.length > 0) return poolLocs[0];
  }

  if (term === "restaurant" || term === "nhà hàng") {
    const restaurantLocs = locations.filter((loc) => loc.type === "RESTAURANT");
    const preferred = restaurantLocs.find(
      (loc) =>
        loc.name.toLowerCase().includes("acc") ||
        loc.name.toLowerCase().includes("indochine") ||
        loc.name.toLowerCase().includes("cipriani")
    );
    if (preferred) return preferred;
    if (restaurantLocs.length > 0) return restaurantLocs[0];
  }

  if (term === "villa" || term === "biệt thự") {
    const villaLocs = locations.filter(
      (loc) => loc.type === "VILLA" || /^[D\d]/.test(loc.name)
    );
    if (villaLocs.length > 0) return villaLocs[0];
  }

  if (term === "lobby" || term === "sảnh" || term === "reception") {
    const match = locations.find(
      (loc) =>
        loc.name.toLowerCase().includes("reception") ||
        loc.name.toLowerCase().includes("lobby") ||
        loc.name.toLowerCase().includes("main entrance")
    );
    if (match) return match;
  }

  if (term === "beach" || term === "bãi biển") {
    const match = locations.find(
      (loc) =>
        loc.name.toLowerCase().includes("beach") ||
        loc.name.toLowerCase().includes("bãi biển")
    );
    if (match) return match;
  }

  if (term === "spa") {
    const match = locations.find((loc) =>
      loc.name.toLowerCase().includes("spa")
    );
    if (match) return match;
  }

  return null;
}
