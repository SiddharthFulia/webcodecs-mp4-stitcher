import { describe, it, expect } from 'vitest';
import { TimebaseStitcher } from '../src/utils/timebase.js';

describe('TimebaseStitcher', () => {
  it('two 1-second 30fps clips stitch into a 2-second monotonic timeline', () => {
    const t = new TimebaseStitcher(30);
    const seq: number[] = [];

    for (let i = 0; i < 30; i++) seq.push(t.next());
    expect(seq.length).toBe(30);
    expect(seq[0]).toBe(0);

    t.advanceToNextClip();

    for (let i = 0; i < 30; i++) seq.push(t.next());
    expect(seq.length).toBe(60);

    for (let i = 1; i < seq.length; i++) {
      expect(seq[i]).toBeGreaterThan(seq[i - 1]);
    }

    const totalSec = t.totalSec();
    expect(totalSec).toBeGreaterThan(1.99);
    expect(totalSec).toBeLessThanOrEqual(2.001);
  });

  it('rejects invalid fps', () => {
    expect(() => new TimebaseStitcher(0)).toThrow();
    expect(() => new TimebaseStitcher(NaN)).toThrow();
    expect(() => new TimebaseStitcher(-1)).toThrow();
  });

  it('totalFrames counts across clips', () => {
    const t = new TimebaseStitcher(30);
    for (let i = 0; i < 15; i++) t.next();
    t.advanceToNextClip();
    for (let i = 0; i < 10; i++) t.next();
    expect(t.totalFrames()).toBe(25);
  });

  it('PTS stay aligned to the frame period', () => {
    const t = new TimebaseStitcher(30);
    const period = Math.floor(1_000_000 / 30);
    for (let i = 0; i < 5; i++) {
      expect(t.next()).toBe(i * period);
    }
  });
});
