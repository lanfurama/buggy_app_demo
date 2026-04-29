/** Placeholder stored in DB/API when the guest has not chosen a destination yet. */
export const DESTINATION_PLACEHOLDER = 'TBD';

/** User-facing label for empty / TBD destination (pass app `t()`). */
export const displayDestination = (
    destination: string | undefined,
    t: (key: string) => string
): string => {
    const d = destination?.trim();
    if (!d || d === DESTINATION_PLACEHOLDER) return t('destination_placeholder_tbd');
    return destination!;
};
