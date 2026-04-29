import { useEffect, useRef, RefObject } from 'react';

export function useChatScroll(scrollRef: RefObject<HTMLDivElement | null>, deps: any[]) {
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (!scrollRef.current) return;
    // Instant scroll on first render, smooth after that
    const behavior = isFirstRender.current ? 'instant' : 'smooth';
    isFirstRender.current = false;

    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: behavior as ScrollBehavior });
    }, 100);
    return () => clearTimeout(timer);
  }, deps);
}
