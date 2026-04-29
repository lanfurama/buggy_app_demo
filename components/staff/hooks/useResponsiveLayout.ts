import { useState, useEffect } from 'react';

const TABLET_BREAKPOINT = 768;

export const useResponsiveLayout = () => {
    const [isMobile, setIsMobile] = useState(() => window.innerWidth < TABLET_BREAKPOINT);

    useEffect(() => {
        const mql = window.matchMedia(`(min-width: ${TABLET_BREAKPOINT}px)`);
        const handler = (e: MediaQueryListEvent) => setIsMobile(!e.matches);
        mql.addEventListener('change', handler);
        setIsMobile(!mql.matches);
        return () => mql.removeEventListener('change', handler);
    }, []);

    return { isMobile, isTablet: !isMobile };
};
