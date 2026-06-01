export interface CreateAudioEncoderOptions {
  bitrate: number;
  signal: AbortSignal;
  onChunk: (chunk: EncodedAudioChunk, meta: EncodedAudioChunkMetadata | undefined) => void;
}

export interface AudioEncoderHandle {
  encode(data: AudioData): Promise<void>;
  flush(): Promise<void>;
}

const MAX_QUEUE = 16;

// Always AAC-LC 48 kHz stereo — universally playable in <video>.
export function createAudioEncoder(opts: CreateAudioEncoderOptions): AudioEncoderHandle {
  let error: unknown = null;

  const encoder = new AudioEncoder({
    output: (chunk, meta) => {
      if (opts.signal.aborted) return;
      opts.onChunk(chunk, meta);
    },
    error: (e) => {
      error = e;
    },
  });

  encoder.configure({
    codec: 'mp4a.40.2',
    sampleRate: 48000,
    numberOfChannels: 2,
    bitrate: opts.bitrate,
  });

  return {
    async encode(data: AudioData): Promise<void> {
      if (error) throw error instanceof Error ? error : new Error(String(error));
      if (opts.signal.aborted) {
        data.close();
        return;
      }

      while (encoder.encodeQueueSize > MAX_QUEUE) {
        await new Promise((r) => setTimeout(r, 0));
        if (opts.signal.aborted) {
          data.close();
          return;
        }
      }

      encoder.encode(data);
      data.close();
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
