import type { DemuxedClip } from '../demux/mp4box.js';

export interface DecodeAudioOptions {
  demuxed: DemuxedClip;
  signal: AbortSignal;
  maxDurationSec: number;
  onSamples: (data: AudioData) => Promise<void> | void;
}

const MAX_QUEUE = 16;

export async function decodeAudio(opts: DecodeAudioOptions): Promise<void> {
  const { demuxed, signal, maxDurationSec, onSamples } = opts;
  if (!demuxed.audioChunks.length) return;

  const maxUs = Math.floor(maxDurationSec * 1_000_000);
  let error: unknown = null;
  const inFlight: Promise<unknown>[] = [];

  const decoder = new AudioDecoder({
    output: (data) => {
      if (signal.aborted || data.timestamp >= maxUs) {
        data.close();
        return;
      }
      const p = Promise.resolve(onSamples(data)).catch((e) => {
        error = e;
        try {
          data.close();
        } catch {
          // already closed
        }
      });
      inFlight.push(p);
    },
    error: (e) => {
      error = e;
    },
  });

  decoder.configure({
    // AAC-LC default — covers the overwhelmingly common case
    codec: demuxed.info.audioCodec || 'mp4a.40.2',
    sampleRate: 48000,
    numberOfChannels: 2,
    ...(demuxed.audioDescription ? { description: demuxed.audioDescription } : {}),
  });

  for (const chunk of demuxed.audioChunks) {
    if (signal.aborted || error) break;
    if (chunk.timestamp >= maxUs) break;

    while (decoder.decodeQueueSize > MAX_QUEUE) {
      await new Promise((r) => setTimeout(r, 0));
      if (signal.aborted || error) break;
    }
    decoder.decode(chunk);
  }

  if (!error && !signal.aborted) {
    await decoder.flush();
  }
  decoder.close();
  await Promise.all(inFlight);

  if (error) {
    throw error instanceof Error ? error : new Error(`decodeAudio: ${String(error)}`);
  }
}
