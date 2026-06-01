import { Muxer, ArrayBufferTarget } from 'mp4-muxer';

import type { Codec } from '../types.js';

export interface CreateMuxerOptions {
  width: number;
  height: number;
  codec: Codec;
  audio: boolean;
  audioBitrate: number;
}

export interface MuxerHandle {
  addVideoChunk(
    chunk: EncodedVideoChunk,
    meta: EncodedVideoChunkMetadata | undefined,
  ): void;
  addAudioChunk(
    chunk: EncodedAudioChunk,
    meta: EncodedAudioChunkMetadata | undefined,
  ): void;
  finalize(): Uint8Array;
}

function muxerCodec(c: Codec): 'avc' | 'vp9' | 'av1' {
  return c;
}

// TODO: swap to FileSystemWritableFileStreamTarget for outputs > ~60s
export function createMuxer(opts: CreateMuxerOptions): MuxerHandle {
  const target = new ArrayBufferTarget();

  const muxer = new Muxer({
    target,
    video: {
      codec: muxerCodec(opts.codec),
      width: opts.width,
      height: opts.height,
    },
    audio: opts.audio
      ? {
          codec: 'aac',
          numberOfChannels: 2,
          sampleRate: 48000,
        }
      : undefined,
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  });

  return {
    addVideoChunk(chunk, meta): void {
      muxer.addVideoChunk(chunk, meta);
    },
    addAudioChunk(chunk, meta): void {
      muxer.addAudioChunk(chunk, meta);
    },
    finalize(): Uint8Array {
      muxer.finalize();
      return new Uint8Array(target.buffer);
    },
  };
}
