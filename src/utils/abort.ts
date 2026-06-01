export interface AbortHandle {
  signal: AbortSignal;
  throwIfAborted(): void;
  abort(reason?: unknown): void;
}

/** Forward a (possibly null) source signal into a local controller. */
export function linkAbort(source: AbortSignal | null): AbortHandle {
  const controller = new AbortController();

  if (source) {
    if (source.aborted) {
      controller.abort(source.reason);
    } else {
      source.addEventListener('abort', () => controller.abort(source.reason), {
        once: true,
      });
    }
  }

  return {
    signal: controller.signal,
    throwIfAborted(): void {
      if (controller.signal.aborted) {
        const reason = controller.signal.reason;
        if (reason instanceof Error) throw reason;
        throw new Error(typeof reason === 'string' ? reason : 'aborted');
      }
    },
    abort(reason?: unknown): void {
      controller.abort(reason);
    },
  };
}
