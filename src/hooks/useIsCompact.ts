import { useEffect, useState } from "react";

export const COMPACT_QUERY = "(max-width: 768px)";

/** True on phone-sized viewports (matches the CSS compact breakpoint). */
export function useIsCompact(): boolean {
  const [isCompact, setIsCompact] = useState(() =>
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia(COMPACT_QUERY).matches
      : false
  );

  useEffect(() => {
    if (!window.matchMedia) return;
    const mql = window.matchMedia(COMPACT_QUERY);
    const onChange = (e: MediaQueryListEvent) => setIsCompact(e.matches);
    setIsCompact(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isCompact;
}
