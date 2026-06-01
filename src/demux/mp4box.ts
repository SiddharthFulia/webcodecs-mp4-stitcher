import type { ClipInfo } from '../types.js';

// Lazy import so jsdom unit tests don't blow up at module load.
type MP4BoxFile = any;
type MP4Sample = any;

async function loadMP4Box(): Promise<any> {
  // @ts-ignore — mp4box ships its own loose types
  const mod = await import('mp4box');
  return mod.default ?? mod;
}

export interface DemuxedClip {
  info: ClipInfo;
  videoChunks: EncodedVideoChunk[];
  audioChunks: EncodedAudioChunk[];
  videoDescription: Uint8Array | null;
  audioDescription: Uint8Array | null;
}

interface DemuxOptions {
  metadataOnly?: boolean;
  audioOnly?: boolean;
}

/** Read a File/Blob into mp4box and resolve once samples (or just moov) are delivered. */
export async function demuxClip(
  source: File | Blob,
  options: DemuxOptions = {},
): Promise<DemuxedClip> {
  const MP4Box = await loadMP4Box();
  const file: MP4BoxFile = MP4Box.createFile();

  const videoChunks: EncodedVideoChunk[] = [];
  const audioChunks: EncodedAudioChunk[] = [];
  let videoDescription: Uint8Array | null = null;
  let audioDescription: Uint8Array | null = null;
  let info: ClipInfo | null = null;

  return new Promise<DemuxedClip>((resolve, reject) => {
    file.onError = (e: string) => reject(new Error(`mp4box: ${e}`));

    file.onReady = (movie: any) => {
      const videoTrack = movie.videoTracks?.[0];
      const audioTrack = movie.audioTracks?.[0];
      if (!videoTrack && !options.audioOnly) {
        reject(new Error('demuxClip: no video track found'));
        return;
      }

      const durationSec = movie.duration / movie.timescale;
      const w = videoTrack?.video?.width ?? 0;
      const h = videoTrack?.video?.height ?? 0;
      const sampleCount = videoTrack?.nb_samples ?? 0;
      const fps = sampleCount > 0 ? sampleCount / durationSec : 30;

      info = {
        width: w,
        height: h,
        durationSec,
        fps,
        videoCodec: videoTrack?.codec ?? '',
        audioCodec: audioTrack?.codec,
        hasAudio: !!audioTrack,
      };

      if (options.metadataOnly) {
        resolve({
          info,
          videoChunks: [],
          audioChunks: [],
          videoDescription: null,
          audioDescription: null,
        });
        return;
      }

      videoDescription = extractAvcDescription(file, videoTrack?.id);
      if (audioTrack) {
        audioDescription = extractAudioDescription(file, audioTrack.id);
      }

      if (!options.audioOnly && videoTrack) {
        file.setExtractionOptions(videoTrack.id, 'video', { nbSamples: 100 });
      }
      if (audioTrack) {
        file.setExtractionOptions(audioTrack.id, 'audio', { nbSamples: 100 });
      }
      file.start();
    };

    file.onSamples = (_id: number, user: 'video' | 'audio', samples: MP4Sample[]) => {
      for (const s of samples) {
        const ts = (s.cts * 1_000_000) / s.timescale;
        const duration = (s.duration * 1_000_000) / s.timescale;
        if (user === 'video' && !options.audioOnly) {
          videoChunks.push(
            new EncodedVideoChunk({
              type: s.is_sync ? 'key' : 'delta',
              timestamp: ts,
              duration,
              data: s.data,
            }),
          );
        } else if (user === 'audio') {
          audioChunks.push(
            new EncodedAudioChunk({
              type: 'key',
              timestamp: ts,
              duration,
              data: s.data,
            }),
          );
        }
      }
    };

    source
      .arrayBuffer()
      .then((buf) => {
        const ab = buf as ArrayBuffer & { fileStart?: number };
        ab.fileStart = 0;
        file.appendBuffer(ab);
        file.flush();
        queueMicrotask(() => {
          if (!info) return;
          resolve({
            info,
            videoChunks,
            audioChunks,
            videoDescription,
            audioDescription,
          });
        });
      })
      .catch(reject);
  });
}

function extractAvcDescription(file: MP4BoxFile, trackId: number | undefined): Uint8Array | null {
  if (trackId == null) return null;
  try {
    const trak = file.getTrackById(trackId);
    const entry = trak.mdia.minf.stbl.stsd.entries[0];
    const box = entry.avcC ?? entry.hvcC ?? entry.vpcC ?? entry.av1C;
    if (!box) return null;
    const stream = new (globalThis as any).MP4Box.DataStream(
      undefined,
      0,
      (globalThis as any).MP4Box.DataStream.BIG_ENDIAN,
    );
    box.write(stream);
    // Strip 8-byte box header (size + 'avcC').
    return new Uint8Array(stream.buffer, 8);
  } catch {
    return null;
  }
}

// TODO: extract AudioSpecificConfig from esds for non-AAC-LC tracks
function extractAudioDescription(_file: MP4BoxFile, _trackId: number): Uint8Array | null {
  return null;
}
