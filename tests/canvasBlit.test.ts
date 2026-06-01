import { describe, it, expect } from 'vitest';
import { letterboxFit } from '../src/utils/canvasBlit.js';

describe('letterboxFit', () => {
  it('matches target size when aspect is identical', () => {
    const b = letterboxFit(1280, 720, 1280, 720);
    expect(b).toEqual({ x: 0, y: 0, w: 1280, h: 720 });
  });

  it('letterboxes a wider source with top/bottom bars', () => {
    const b = letterboxFit(1600, 900, 800, 600);
    expect(b.w).toBe(800);
    expect(b.h).toBe(450);
    expect(b.x).toBe(0);
    expect(b.y).toBe(75);
  });

  it('pillarboxes a taller source with left/right bars', () => {
    const b = letterboxFit(900, 1600, 1600, 900);
    expect(b.h).toBe(900);
    expect(b.w).toBe(506);
    expect(b.y).toBe(0);
    expect(b.x).toBe(Math.round((1600 - 506) / 2));
  });

  it('always returns non-negative coordinates within target', () => {
    const dims: [number, number][] = [[640, 480], [1920, 1080], [320, 568]];
    for (const [sw, sh] of dims) {
      const b = letterboxFit(sw, sh, 1280, 720);
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w).toBeLessThanOrEqual(1280);
      expect(b.y + b.h).toBeLessThanOrEqual(720);
    }
  });
});
