"use client";

import { useEffect } from "react";

const archivedFragments = new Set([
  "#outreach-title",
  "#streamline-outreach",
  "#outreach-toolkit",
  "#other-workflows",
  "#workflow-assessment",
]);

export function LegacyServicesBookmarks() {
  useEffect(() => {
    function forwardBookmark() {
      const { pathname, search, hash } = window.location;

      if (pathname === "/services" && archivedFragments.has(hash)) {
        window.location.replace(`/services-old${search}${hash}`);
      }
    }

    forwardBookmark();
    window.addEventListener("hashchange", forwardBookmark);

    return () => window.removeEventListener("hashchange", forwardBookmark);
  }, []);

  return null;
}
