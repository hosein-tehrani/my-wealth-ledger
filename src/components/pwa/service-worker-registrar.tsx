"use client";

import { useEffect } from "react";

/**
 * Registers the service worker in production only. Guarded so that dev and any
 * embedded/preview context never installs a worker that could serve stale HTML.
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const url = new URL(window.location.href);
    const disabled =
      process.env.NODE_ENV !== "production" ||
      url.searchParams.get("sw") === "off" ||
      window.self !== window.top;

    if (disabled) {
      void navigator.serviceWorker.getRegistrations().then((registrations) => {
        registrations
          .filter((registration) => registration.active?.scriptURL.endsWith("/sw.js"))
          .forEach((registration) => void registration.unregister());
      });
      return;
    }

    void navigator.serviceWorker.register("/sw.js", { scope: "/" });
  }, []);

  return null;
}
