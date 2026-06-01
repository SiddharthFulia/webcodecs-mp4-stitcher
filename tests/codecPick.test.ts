import { describe, it, expect } from 'vitest';
import { pickCodecString, isWidelyPlayable } from '../src/utils/codecPick.js';

describe('pickCodecString', () => {
  it('chooses AVC Baseline 3.0 for 720p', () => {
    expect(pickCodecString('avc', 1280, 720)).toBe('avc1.42E01E');
  });

  it('chooses AVC High 4.0 for 1080p', () => {
    expect(pickCodecString('avc', 1920, 1080)).toBe('avc1.640028');
  });

  it('chooses AVC High 5.1 for 4K', () => {
    expect(pickCodecString('avc', 3840, 2160)).toBe('avc1.640033');
  });

  it('returns vp9 profile string for vp9', () => {
    expect(pickCodecString('vp9', 1280, 720)).toBe('vp09.00.10.08');
  });

  it('returns av1 profile string for av1', () => {
    expect(pickCodecString('av1', 1280, 720)).toBe('av01.0.04M.08');
  });

  it('isWidelyPlayable favours AVC', () => {
    expect(isWidelyPlayable('avc')).toBe(true);
    expect(isWidelyPlayable('vp9')).toBe(false);
    expect(isWidelyPlayable('av1')).toBe(false);
  });
});
