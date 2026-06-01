import type { ClipSpec, StitchOptions, ResolvedOptions } from './types.js';
import { featureDetect } from './utils/featureDetect.js';
import { pickCodecString } from './utils/codecPick.js';
import { TimebaseStitcher } from './utils/timebase.js';
import { linkAbort } from './utils/abort.js';
import { demuxClip } from './demux/mp4box.js';
import { decodeVideo } from './decode/video.js';
import { decodeAudio } from './decode/audio.js';
import { createVideoEncoder } from './encode/video.js';
import { createAudioEncoder } from './encode/audio.js';
import { createMuxer } from './mux/mp4.js';
import { normalizeFrame } from './utils/canvasBlit.js';

function normalizeClip(c: ClipSpec): { source: File | Blob; trim?: [number, number] } {
  if (c instanceof Blob) return { source: c };
  return c;
}

function resolveOptions(o: StitchOptions, firstW: number, firstH: number): ResolvedOptions {
  return {
    width: o.width ?? firstW,
    height: o.height ?? firstH,
    fps: o.fps ?? 30,
    bitrate: o.bitrate ?? 5_000_000,
    codec: o.codec ?? 'avc',
    audio: o.audio ?? null,
    audioBitrate: o.audioBitrate ?? 128_000,
    signal: o.signal ?? null,
    onProgress: o.onProgress ?? (() => {}),
  };
}

/**
 * Stitch an ordered list of clips into a single MP4 blob.
 *
 * @example
 * const out = await stitch([clipA, clipB], { width: 1280, height: 720, fps: 30 });
 */
export async function stitch(
  clips: ClipSpec[],
  options: StitchOptions = {},
): Promise<Blob> {
  if (!clips.length) throw new Error('stitch(): no clips provided');

  const features = featureDetect();
  if (!features.ok) {
    throw new Error(
      'stitch(): WebCodecs is not available in this environment. ' +
        'See docs/COMPATIBILITY.md for the support matrix.',
    );
  }

  const normalized = clips.map(normalizeClip);

  const firstInfo = await demuxClip(normalized[0].source, { metadataOnly: true });
  const opts = resolveOptions(options, firstInfo.info.width, firstInfo.info.height);

  const abort = linkAbort(opts.signal);

  const codecString = pickCodecString(opts.codec, opts.width, opts.height);

  const muxer = createMuxer({
    width: opts.width,
    height: opts.height,
    codec: opts.codec,
    audio: !!opts.audio,
    audioBitrate: opts.audioBitrate,
  });

  const timebase = new TimebaseStitcher(opts.fps);
  let totalFramesProcessed = 0;
  const totalFramesExpected = Math.max(
    1,
    Math.round(normalized.length * (firstInfo.info.durationSec || 1) * opts.fps),
  );

  const videoEncoder = createVideoEncoder({
    width: opts.width,
    height: opts.height,
    fps: opts.fps,
    bitrate: opts.bitrate,
    codec: codecString,
    signal: abort.signal,
    onChunk: (chunk, meta) => {
      muxer.addVideoChunk(chunk, meta);
      totalFramesProcessed += 1;
      opts.onProgress(Math.min(0.95, totalFramesProcessed / totalFramesExpected));
    },
  });

  for (let i = 0; i < normalized.length; i++) {
    abort.throwIfAborted();

    const clip = normalized[i];
    const demuxed = await demuxClip(clip.source);

    await decodeVideo({
      demuxed,
      trim: clip.trim,
      signal: abort.signal,
      onFrame: async (frame) => {
        const normalizedFrame = await normalizeFrame(frame, opts.width, opts.height);
        const rebasedTs = timebase.next();
        const tagged = new VideoFrame(normalizedFrame, {
          timestamp: rebasedTs,
          duration: Math.floor(1_000_000 / opts.fps),
        });
        normalizedFrame.close();
        if (frame !== normalizedFrame) frame.close();

        await videoEncoder.encode(tagged);
        tagged.close();
      },
    });

    timebase.advanceToNextClip();
  }

  await videoEncoder.flush();

  if (opts.audio) {
    abort.throwIfAborted();

    const audioEncoder = createAudioEncoder({
      bitrate: opts.audioBitrate,
      signal: abort.signal,
      onChunk: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
    });

    const audioDemuxed = await demuxClip(opts.audio, { audioOnly: true });
    await decodeAudio({
      demuxed: audioDemuxed,
      signal: abort.signal,
      maxDurationSec: timebase.totalSec(),
      onSamples: async (data) => {
        await audioEncoder.encode(data);
      },
    });

    await audioEncoder.flush();
  }

  opts.onProgress(1);

  const buf = muxer.finalize();
  // Copy into a fresh ArrayBuffer so the result is assignable to BlobPart
  // (mp4-muxer's Uint8Array may be backed by SharedArrayBuffer/ArrayBufferLike).
  const ab = new ArrayBuffer(buf.byteLength);
  new Uint8Array(ab).set(buf);
  return new Blob([ab], { type: 'video/mp4' });
}
