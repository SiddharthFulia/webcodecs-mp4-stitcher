# webcodecs-mp4-stitcher

> Stitch multiple MP4 clips into one — **100% in the browser**, no upload, no server, no ffmpeg.wasm.

`webcodecs-mp4-stitcher` is a tiny TypeScript library that concatenates short video clips (with optional audio) into a single fragmented MP4, end-to-end on the client. It uses the browser-native [**WebCodecs API**](https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API) to decode each clip's frames, optionally re-encodes them to a unified configuration, and remuxes them through [`mp4-muxer`](https://github.com/Vanilagy/mp4-muxer). Source clips are parsed with [`mp4box.js`](https://github.com/gpac/mp4box.js).

```ts
import { stitch } from 'webcodecs-mp4-stitcher';

const blob = await stitch([clipA, clipB, clipC], {
  width: 1280,
  height: 720,
  fps: 30,
  audio: backgroundTrack,        // optional File | Blob
  onProgress: (p) => console.log(p),
});

video.src = URL.createObjectURL(blob);
```

## Why?

Most "video stitching" tutorials either:
1. Upload your clips to a server (privacy, cost, latency), or
2. Ship a 25 MB **ffmpeg.wasm** bundle.

WebCodecs gives modern browsers a real codec API, with hardware acceleration on Chrome/Edge/Safari. This library is **~12 KB minified** and never touches the network.

## WebCodecs availability (Q2 2026)

| Browser            | VideoDecoder | VideoEncoder | AudioDecoder | AudioEncoder | Notes                                          |
| ------------------ | :----------: | :----------: | :----------: | :----------: | ---------------------------------------------- |
| Chrome 94+         |      OK      |      OK      |      OK      |      OK      | HW accel for AVC, VP9, AV1                     |
| Edge 94+           |      OK      |      OK      |      OK      |      OK      | Same as Chrome                                 |
| Safari 16.4+       |      OK      |      OK      |      OK      |      OK      | HEVC HW on Apple silicon                       |
| Safari 17.0+       |      OK      |      OK      |      OK      |      OK      | AV1 decode only                                |
| Firefox 130+       |      OK      |      OK      |      OK      |      OK      | Stable since 2024-09                           |
| iOS Safari 16.4+   |      OK      |      OK      |      OK      |      OK      | Background tab restrictions still apply        |

See [`docs/COMPATIBILITY.md`](./docs/COMPATIBILITY.md) for a deeper matrix and known issues.

## Demo

![demo placeholder](./docs/demo.gif)

Run locally:

```bash
pnpm install
pnpm dev          # opens the drag-drop demo on http://localhost:5173
```

## API

```ts
function stitch(clips: ClipSpec[], options?: StitchOptions): Promise<Blob>;

type ClipSpec = File | Blob | { source: File | Blob; trim?: [number, number] };

interface StitchOptions {
  width?:  number;             // output width  (defaults to first clip)
  height?: number;             // output height (defaults to first clip)
  fps?:    number;             // output fps    (defaults to 30)
  bitrate?: number;            // video bitrate in bits/sec (default 5_000_000)
  codec?:  'avc' | 'vp9' | 'av1';   // default 'avc'
  audio?:  File | Blob | null; // optional single audio track to overlay
  audioBitrate?: number;       // default 128_000
  signal?: AbortSignal;        // cancel mid-stitch
  onProgress?: (ratio: number) => void;
}
```

## Browser-only

This is a **browser** library. It will not work in Node — the WebCodecs surface and `OffscreenCanvas` are required. In SSR / jsdom contexts, `featureDetect()` returns `false` so the rest of the pipeline short-circuits cleanly.

## License

MIT — Siddharth Fulia, 2026.
