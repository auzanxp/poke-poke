import { useEffect, useState } from "react";

export function useDetails<T>(url: string, initial: T | null, previewingSearch: boolean) {
  // Reuse details when the user returns to a previously selected entry.
  const [cache, setCache] = useState<Record<string, T>>({});
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const data = initial ?? cache[url];
  const failed = failedUrl === url;

  useEffect(() => {
    if (!url || data || failed) return;
    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      try {
        const response = await fetch(url, { signal });
        if (!response.ok) throw new Error("Failed to load details");
        const details = await response.json();
        if (!signal.aborted) setCache((previous) => ({ ...previous, [url]: details }));
      } catch {
        if (!signal.aborted) setFailedUrl(url);
      }
    }

    const timer = setTimeout(load, previewingSearch ? 250 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, data, failed, previewingSearch]);

  return { data, failed, retry: () => setFailedUrl(null) };
}
