import { describe, it, expect } from 'vitest';
import { featureDetect, isWebCodecsAvailable } from '../src/utils/featureDetect.js';

describe('featureDetect', () => {
  it('returns ok=false in a jsdom environment without WebCodecs', () => {
    const r = featureDetect();
    expect(r.videoDecoder).toBe(false);
    expect(r.videoEncoder).toBe(false);
    expect(r.audioDecoder).toBe(false);
    expect(r.audioEncoder).toBe(false);
    expect(r.ok).toBe(false);
  });

  it('isWebCodecsAvailable mirrors featureDetect().ok', () => {
    expect(isWebCodecsAvailable()).toBe(featureDetect().ok);
  });

  it('flips to ok=true once the surface is stubbed', () => {
    const g = globalThis as any;
    const orig = {
      VideoDecoder: g.VideoDecoder,
      VideoEncoder: g.VideoEncoder,
      AudioDecoder: g.AudioDecoder,
      AudioEncoder: g.AudioEncoder,
      OffscreenCanvas: g.OffscreenCanvas,
    };
    try {
      g.VideoDecoder = function () {};
      g.VideoEncoder = function () {};
      g.AudioDecoder = function () {};
      g.AudioEncoder = function () {};
      g.OffscreenCanvas = function () {};
      const r = featureDetect();
      expect(r.ok).toBe(true);
      expect(r.videoDecoder).toBe(true);
      expect(r.offscreenCanvas).toBe(true);
    } finally {
      Object.assign(g, orig);
    }
  });
});
