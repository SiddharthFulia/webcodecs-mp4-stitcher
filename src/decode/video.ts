import type { DemuxedClip } from '../demux/mp4box.js';

export interface DecodeVideoOptions {
  demuxed: DemuxedClip;
  trim?: [number, number];
  signal: AbortSignal;
  onFrame: (frame: VideoFrame) => Promise<void> | void;
}

// WebCodecs has no built-in back-pressure; we cap queue depth ourselves.
const MAX_QUEUE = 16;

export async function decodeVideo(opts: DecodeVideoOptions): Promise<void> {
  const { demuxed, trim, signal, onFrame } = opts;
  if (!demuxed.videoChunks.length) return;

  const trimStartUs = trim ? Math.floor(trim[0] * 1_000_000) : -Infinity;
  const trimEndUs = trim ? Math.floor(trim[1] * 1_000_000) : Infinity;

  let decodeError: unknown = null;
  const inFlight: Promise<unknown>[] = [];

  const decoder = new VideoDecoder({
    output: (frame: VideoFrame) => {
      if (signal.aborted) {
        frame.close();
        return;
      }
      if (frame.timestamp < trimStartUs || frame.timestamp >= trimEndUs) {
        frame.close();
        return;
      }
      const p = Promise.resolve(onFrame(frame)).catch((e) => {
        decodeError = e;
        try {
          frame.close();
        } catch {
          // already closed
        }
      });
      inFlight.push(p);
    },
    error: (e) => {
      decodeError = e;
    },
  });

  decoder.configure({
    codec: demuxed.info.videoCodec || 'avc1.42E01E',
    codedWidth: demuxed.info.width,
    codedHeight: demuxed.info.height,
    ...(demuxed.videoDescription ? { description: demuxed.videoDescription } : {}),
    hardwareAcceleration: 'prefer-hardware',
    optimizeForLatency: false,
  });

  for (const chunk of demuxed.videoChunks) {
    if (signal.aborted) break;
    if (decodeError) break;

    while (decoder.decodeQueueSize > MAX_QUEUE) {
      await new Promise((r) => setTimeout(r, 0));
      if (signal.aborted || decodeError) break;
    }

    decoder.decode(chunk);
  }

  if (!decodeError && !signal.aborted) {
    await decoder.flush();
  }
  decoder.close();

  await Promise.all(inFlight);

  if (decodeError) {
    throw decodeError instanceof Error
      ? decodeError
      : new Error(`decodeVideo: ${String(decodeError)}`);
  }
}
