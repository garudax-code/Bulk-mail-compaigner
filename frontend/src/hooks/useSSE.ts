import { useEffect, useRef } from 'react';

type Handlers = {
  onProgress?: (data: unknown) => void;
  onResult?: (data: unknown) => void;
  onDone?: (data: unknown) => void;
  onError?: (err: Event) => void;
};

/**
 * Subscribe to SSE. Automatically closes on unmount or url change.
 */
export function useSSE(url: string | null, handlers: Handlers): void {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!url) return;
    const es = new EventSource(url);
    const parse = (fn?: (d: unknown) => void) => (ev: MessageEvent) => {
      try { fn?.(JSON.parse(ev.data)); } catch { /* ignore */ }
    };
    es.addEventListener('progress', parse(handlersRef.current.onProgress) as EventListener);
    es.addEventListener('result', parse(handlersRef.current.onResult) as EventListener);
    es.addEventListener('done', parse(handlersRef.current.onDone) as EventListener);
    es.onerror = (e) => handlersRef.current.onError?.(e);
    return () => es.close();
  }, [url]);
}
