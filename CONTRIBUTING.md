# Contributing

Thanks for considering a contribution! `webcodecs-mp4-stitcher` is a small, focused library — the goal is to keep it that way.

## Dev loop

```bash
npm install
npm run dev          # demo app at http://localhost:5173
npm test             # vitest unit tests
npm run test:e2e     # playwright (boots Vite first)
npm run typecheck
npm run build        # produces dist/
```

## Project layout

```
src/
  index.ts            # public re-exports
  stitch.ts           # orchestrator
  demux/mp4box.ts     # mp4box.js wrapper
  decode/             # VideoDecoder + AudioDecoder
  encode/             # VideoEncoder + AudioEncoder
  mux/mp4.ts          # mp4-muxer wrapper
  utils/              # featureDetect, timebase, codec selection, blit, abort
demo/                 # drag-drop UI used by integration tests
tests/                # vitest (*.test.ts) + playwright (*.spec.ts)
fixtures/             # tiny 1s clips for the integration test
examples/             # standalone HTML snippets
docs/                 # COMPATIBILITY / CODECS / PERFORMANCE
```

## Conventions

- **No new dependencies** without a strong reason. The whole point is to be small and browser-native.
- TypeScript strict mode is on. No `any` in new code.
- Every public function gets a JSDoc with at least one `@example`.
- Tests:
  - Pure logic (PTS math, codec picks, geometry) → vitest in jsdom.
  - Anything that touches WebCodecs for real → Playwright against the demo.

## Filing issues

Please include:
- Browser + version
- Source clip codec/profile (run `mediainfo` or use the demo's status panel)
- A minimal repro — ideally a fork of `examples/basic.html`.

## License

By contributing, you agree your code is released under the MIT license (see `LICENSE`).
