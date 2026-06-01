# fixtures

The committed `a.mp4` and `b.mp4` are stub headers (32 bytes of `ftyp` box only). They exist so the repo stays self-contained and the file paths referenced in `tests/integration.spec.ts` resolve.

To run the Playwright integration test, regenerate real 1-second 640x360 30fps clips:

```bash
ffmpeg -f lavfi -i testsrc=duration=1:size=640x360:rate=30 \
       -pix_fmt yuv420p -c:v libx264 -y fixtures/a.mp4

ffmpeg -f lavfi -i "testsrc=duration=1:size=640x360:rate=30,hue=s=0" \
       -pix_fmt yuv420p -c:v libx264 -y fixtures/b.mp4
```

Both clips share the same codec config (`avc1.42E01E`, yuv420p, 30 fps) so the encoder doesn't need to reconfigure between them.
