# Performance

The default `stitch()` runs the entire pipeline on the main thread. For a quick demo on short clips that's fine. For production, push the work into a worker.

## Worker pattern

```ts
// worker.ts
import { stitch } from 'webcodecs-mp4-stitcher';

self.onmessage = async (e) => {
  const { clips, opts } = e.data;
  const blob = await stitch(clips, {
    ...opts,
    onProgress: (p) => self.postMessage({ type: 'progress', p }),
  });
  self.postMessage({ type: 'done', blob }, [await blob.arrayBuffer()]);
};
```

```ts
// app.ts
const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
w.postMessage({ clips, opts: { width: 1280, height: 720, fps: 30 } });
```

`Blob` is structured-clone-friendly. `File` is too. So you can pass the user-uploaded files straight to the worker without re-reading them.

## Transferring frames between contexts

If you build a custom pipeline that decodes in one worker and encodes in another:

- `VideoFrame` is transferable via `postMessage([..., { transfer: [frame] }])`
- `ImageBitmap` is too. Use `OffscreenCanvas.transferToImageBitmap()` to escape the canvas context boundary.
- Always `close()` the frame on the sending side after `postMessage`.

## Memory tips

- Keep `decodeQueueSize`/`encodeQueueSize` below ~16. The wrappers in `src/decode/*` + `src/encode/*` already do this.
- For very long stitches (> 60s output), swap mp4-muxer's `ArrayBufferTarget` for `FileSystemWritableFileStreamTarget` so the in-memory MP4 doesn't balloon.
- `OffscreenCanvas` is shared in `src/utils/canvasBlit.ts` to avoid GC pressure on rapid frame resizes.

## Benchmark snapshot

Two 5-second 1080p30 source clips, stitched to 1080p30 AVC @ 6 Mbps on a 2024 MacBook Air M3:

| Pipeline             | Time   | Output size |
| -------------------- | ------ | ----------- |
| Hardware AVC         | 1.4 s  | 3.8 MB      |
| Software AVC fallback| 5.2 s  | 3.8 MB      |
| ffmpeg.wasm (baseline) | 11.0 s | 4.1 MB    |
