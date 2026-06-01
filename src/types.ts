export type ClipSpec =
  | File
  | Blob
  | {
      source: File | Blob;
      trim?: [number, number];
    };

export type Codec = 'avc' | 'vp9' | 'av1';

export interface StitchOptions {
  width?: number;
  height?: number;
  fps?: number;
  bitrate?: number;
  codec?: Codec;
  audio?: File | Blob | null;
  audioBitrate?: number;
  signal?: AbortSignal;
  onProgress?: (ratio: number) => void;
}

export interface ResolvedOptions {
  width: number;
  height: number;
  fps: number;
  bitrate: number;
  codec: Codec;
  audio: File | Blob | null;
  audioBitrate: number;
  signal: AbortSignal | null;
  onProgress: (ratio: number) => void;
}

export interface ClipInfo {
  width: number;
  height: number;
  durationSec: number;
  fps: number;
  videoCodec: string;
  audioCodec?: string;
  hasAudio: boolean;
}

export interface FeatureSupport {
  videoDecoder: boolean;
  videoEncoder: boolean;
  audioDecoder: boolean;
  audioEncoder: boolean;
  offscreenCanvas: boolean;
  ok: boolean;
}
