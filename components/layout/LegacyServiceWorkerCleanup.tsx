"use client";

import { useEffect } from "react";

/**
 * Unregisters the old Gatsby site's root-scoped service worker if it is still
 * around (see public/sw.js). Only the "/" scope is touched so the /v1/ site
 * keeps its own worker.
 */
export function LegacyServiceWorkerCleanup() {
  useEffect(() => {
    // Some browsers (e.g. insecure contexts, certain in-app WebViews) expose
    // `navigator.serviceWorker` as undefined or without getRegistrations.
    const container = navigator.serviceWorker;
    if (typeof container?.getRegistrations !== "function") return;
    const rootScope = `${location.origin}/`;
    Promise.resolve()
      .then(() => container.getRegistrations())
      .then((registrations) => {
        for (const registration of registrations) {
          if (registration.scope === rootScope) {
            // Cleanup is best effort; ignore unregister failures, including
            // synchronous throws.
            Promise.resolve()
              .then(() => registration.unregister())
              .catch(() => {});
          }
        }
      })
      .catch(() => {});
  }, []);

  return null;
}
