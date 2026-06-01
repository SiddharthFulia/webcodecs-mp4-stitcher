import type { FeatureSupport } from '../types.js';

/** Sync probe; returns ok=false in jsdom/Node where the surface is missing. */
export function featureDetect(): FeatureSupport {
  const g: any = typeof globalThis !== 'undefined' ? globalThis : {};

  const videoDecoder = typeof g.VideoDecoder === 'function';
  const videoEncoder = typeof g.VideoEncoder === 'function';
  const audioDecoder = typeof g.AudioDecoder === 'function';
  const audioEncoder = typeof g.AudioEncoder === 'function';
  const offscreenCanvas = typeof g.OffscreenCanvas === 'function';

  const ok =
    videoDecoder && videoEncoder && audioDecoder && audioEncoder && offscreenCanvas;

  return {
    videoDecoder,
    videoEncoder,
    audioDecoder,
    audioEncoder,
    offscreenCanvas,
    ok,
  };
}

export function isWebCodecsAvailable(): boolean {
  return featureDetect().ok;
}
