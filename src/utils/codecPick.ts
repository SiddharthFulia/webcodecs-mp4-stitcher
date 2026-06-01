import type { Codec } from '../types.js';

/** Pick a codec string for VideoEncoder.configure based on output dims. */
export function pickCodecString(codec: Codec, width: number, height: number): string {
  if (codec === 'vp9') return 'vp09.00.10.08';
  if (codec === 'av1') return 'av01.0.04M.08';

  const pixels = width * height;
  if (pixels <= 1280 * 720) return 'avc1.42E01E';
  if (pixels <= 1920 * 1080) return 'avc1.640028';
  return 'avc1.640033';
}

export function isWidelyPlayable(codec: Codec): boolean {
  return codec === 'avc';
}
