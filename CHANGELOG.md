# Changelog

All notable changes to `webcodecs-mp4-stitcher` will be documented in this file. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-06-01

### Added
- Initial public release.
- Pure-browser MP4 stitching via WebCodecs + mp4-muxer + mp4box.js.
- Support for AVC, VP9, and AV1 video codecs (output container is always MP4).
- Optional overlay audio track (AAC-LC, 48 kHz stereo).
- AbortSignal piped through every codec stage.
- Letterbox-fit resizing via OffscreenCanvas.
- Vite-powered drag-and-drop demo (`demo/`).
- Vitest unit tests for `featureDetect`, `timebase`, `codecPick`, `canvasBlit`.
- Playwright end-to-end test that actually stitches two fixture clips.
- Compatibility, codec, and performance docs.
