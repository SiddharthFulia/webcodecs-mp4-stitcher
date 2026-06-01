export interface CreateVideoEncoderOptions {
  width: number;
  height: number;
  fps: number;
  bitrate: number;
  codec: string;
  signal: AbortSignal;
  onChunk: (chunk: EncodedVideoChunk, meta: EncodedVideoChunkMetadata | undefined) => void;
}

export interface VideoEncoderHandle {
  encode(frame: VideoFrame): Promise<void>;
  flush(): Promise<void>;
}

const MAX_QUEUE = 16;
// Keyframe every ~2s at 30fps to keep seek granularity sane.
const KEYFRAME_INTERVAL = 60;

export function createVideoEncoder(opts: CreateVideoEncoderOptions): VideoEncoderHandle {
  let error: unknown = null;

  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      if (opts.signal.aborted) return;
      opts.onChunk(chunk, meta);
    },
    error: (e) => {
      error = e;
    },
  });

  const baseConfig: VideoEncoderConfig = {
    codec: opts.codec,
    width: opts.width,
    height: opts.height,
    framerate: opts.fps,
    bitrate: opts.bitrate,
    // mp4-muxer expects the AVC bitstream format, not annex-B
    avc: opts.codec.startsWith('avc1') ? { format: 'avc' } : undefined,
    latencyMode: 'quality',
    hardwareAcceleration: 'prefer-hardware',
  };

  encoder.configure(baseConfig);

  let frameIdx = 0;

  return {
    async encode(frame: VideoFrame): Promise<void> {
      if (error) throw error instanceof Error ? error : new Error(String(error));
      if (opts.signal.aborted) return;

      while (encoder.encodeQueueSize > MAX_QUEUE) {
        await new Promise((r) => setTimeout(r, 0));
        if (opts.signal.aborted) return;
      }

      const keyFrame = frameIdx % KEYFRAME_INTERVAL === 0;
      encoder.encode(frame, { keyFrame });
      frameIdx += 1;
    },

    async flush(): Promise<void> {
      if (error) throw error instanceof Error ? error : new Error(String(error));
      if (opts.signal.aborted) {
        encoder.close();
        return;
      }
      await encoder.flush();
      encoder.close();
      if (error) throw error instanceof Error ? error : new Error(String(error));
    },
  };
}

/** Static probe — returns the best supported config or null. */
export async function probeVideoEncoder(
  codec: string,
  width: number,
  height: number,
  fps: number,
  bitrate: number,
): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder === 'undefined') return null;
  const candidate: VideoEncoderConfig = {
    codec,
    width,
    height,
    framerate: fps,
    bitrate,
    avc: codec.startsWith('avc1') ? { format: 'avc' } : undefined,
  };
  try {
    const res = await VideoEncoder.isConfigSupported(candidate);
    if (res.supported && res.config) return res.config;
  } catch {
    /* fall through */
  }
  return null;
}
