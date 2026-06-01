# Codecs

The stitcher targets three encoding paths.

## AVC / H.264 (default)

```ts
stitch(clips, { codec: 'avc' });
```

`src/utils/codecPick.ts` selects the AVC profile based on output resolution:

| Resolution             | Profile string  | Profile                 |
| ---------------------- | --------------- | ----------------------- |
| <= 1280 x 720          | `avc1.42E01E`   | Baseline 3.0            |
| 1281 x 721 ... 1920x1080 | `avc1.640028` | High 4.0                |
| > 1080p (4K)           | `avc1.640033`   | High 5.1                |

AVC is the only codec that plays back natively in every browser's `<video>`, which is why it's the default.

## VP9

```ts
stitch(clips, { codec: 'vp9' });
```

Profile: `vp09.00.10.08` (profile 0, level 1.0, 8-bit, 4:2:0). Container: still MP4 (mp4-muxer supports VP9 in MP4 via the `vpcC` box).

VP9 is **not** universally playable in Safari before 14.1.

## AV1

```ts
stitch(clips, { codec: 'av1' });
```

Profile: `av01.0.04M.08` (profile 0, level 4.0, main tier, 8-bit).

AV1 is the best for bandwidth/quality but encoder hardware is rare on consumer hardware. Expect 5-20x slower encodes than AVC in software.

## Bitrate guidance

`bitrate` is in bits/sec. Defaults to 5 Mbps.

| Resolution | AVC      | VP9      | AV1      |
| ---------- | -------- | -------- | -------- |
| 720p30     | 3 Mbps   | 2 Mbps   | 1.5 Mbps |
| 1080p30    | 6 Mbps   | 4 Mbps   | 3 Mbps   |
| 1080p60    | 10 Mbps  | 7 Mbps   | 5 Mbps   |
| 4K30       | 25 Mbps  | 18 Mbps  | 12 Mbps  |

## Audio

Always AAC-LC at 48 kHz stereo (`mp4a.40.2`). The `audioBitrate` option defaults to 128 kbps; use 192 kbps for music.
