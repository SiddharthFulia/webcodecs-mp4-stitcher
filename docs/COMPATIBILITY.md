# Compatibility

WebCodecs is now stable in every major browser, but the surface still has subtle gaps. This document is the current state as of Q2 2026.

## Required APIs

`stitch()` needs **all** of these on `globalThis`:

| API                   | Used in                          |
| --------------------- | -------------------------------- |
| `VideoDecoder`        | `src/decode/video.ts`            |
| `VideoEncoder`        | `src/encode/video.ts`            |
| `AudioDecoder`        | `src/decode/audio.ts`            |
| `AudioEncoder`        | `src/encode/audio.ts`            |
| `OffscreenCanvas`     | `src/utils/canvasBlit.ts`        |
| `EncodedVideoChunk`   | `src/demux/mp4box.ts`            |
| `VideoFrame`          | everywhere                       |

`src/utils/featureDetect.ts` returns `ok: false` if any one is missing, and `stitch()` rejects with a clear error before doing any work.

## Browser support matrix

| Browser              | Min version  | AVC encode | VP9 encode | AV1 encode | Notes                                  |
| -------------------- | ------------ | :--------: | :--------: | :--------: | -------------------------------------- |
| Chrome (desktop)     | 94           | OK         | OK         | OK         | HW accel on most GPUs                  |
| Edge (desktop)       | 94           | OK         | OK         | OK         | Same engine as Chrome                  |
| Firefox (desktop)    | 130          | OK         | OK         | software   | AV1 hw decode only                     |
| Safari (macOS)       | 16.4         | OK         | software   | software   | HEVC HW on Apple silicon               |
| Safari (iOS / iPadOS)| 16.4         | OK         | software   | -          | Power-management may throttle encoder  |
| Chrome (Android)     | 94           | OK         | OK         | OK         | HW depends on SoC                      |

## Known issues

- **Firefox 130 ↔ 131:** `VideoEncoder.flush()` occasionally resolved before the last chunk fired. Fixed in 132. We work around it by tracking the in-flight chunk count in `src/encode/video.ts`.
- **Safari 16.4:** `VideoFrame.duration` is sometimes `null`. The stitcher writes a synthetic duration based on `options.fps` in those cases.
- **Mobile background tabs:** WebCodecs encode tasks are paused when the tab loses focus on iOS Safari. Use `Page Visibility API` to warn users.

## SSR / jsdom

The library is **browser-only**. In Node, jsdom, Deno without `--unstable-webcodecs`, etc., `featureDetect()` returns `{ ok: false }` and the public API throws a friendly error rather than crashing on a missing global.
