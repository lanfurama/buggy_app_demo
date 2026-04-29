const parseYmd = (ymd: string) => {
    const [y, m, d] = ymd.split('-').map(Number);
    return new Date(y, m - 1, d);
};

/** Short locale date for dashboard labels (no extra deps). */
export const formatYmdRange = (fromYmd: string, toYmd: string): string => {
    if (fromYmd === toYmd) {
        return parseYmd(fromYmd).toLocaleDateString(undefined, {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    }
    const a = parseYmd(fromYmd).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    const b = parseYmd(toYmd).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
    return `${a} – ${b}`;
};
