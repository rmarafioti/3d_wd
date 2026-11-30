// useObjectUrlCleanup: lets go of every picked file's object URL a form has shown, once the form
// closes, or on releaseAll (the form timeout). For the staff profile forms, whose members are
// edited on copies, so a file left out of one may still be shown by another until the form closes.

"use client";

import { useCallback, useEffect, useRef } from "react";
import { releaseObjectUrl } from "../_lib/objectUrls";

// srcs: the object URLs the form shows now; each is remembered until the form closes.
export function useObjectUrlCleanup(srcs) {
  const seen = useRef(new Set());
  useEffect(() => {
    srcs.forEach((src) => seen.current.add(src));
  });

  const releaseAll = useCallback(() => {
    seen.current.forEach(releaseObjectUrl);
    seen.current.clear();
  }, []);

  useEffect(() => releaseAll, [releaseAll]);

  return releaseAll;
}
