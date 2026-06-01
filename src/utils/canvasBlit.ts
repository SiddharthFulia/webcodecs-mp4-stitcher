declare const OffscreenCanvas: {
  prototype: OffscreenCanvas;
  new (width: number, height: number): OffscreenCanvas;
};

// Shared canvas avoids GC pressure across rapid frame resizes.
let sharedCanvas: OffscreenCanvas | null = null;
let sharedCtx: OffscreenCanvasRenderingContext2D | null = null;

function getCanvas(w: number, h: number): OffscreenCanvasRenderingContext2D {
  if (!sharedCanvas || sharedCanvas.width !== w || sharedCanvas.height !== h) {
    sharedCanvas = new OffscreenCanvas(w, h);
    sharedCtx = sharedCanvas.getContext('2d', {
      alpha: false,
      desynchronized: true,
    }) as OffscreenCanvasRenderingContext2D | null;
  }
  if (!sharedCtx) throw new Error('canvasBlit: failed to get 2D context');
  return sharedCtx;
}

/** Letterbox-fit rect for (srcW, srcH) inside (dstW, dstH). */
export function letterboxFit(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): { x: number; y: number; w: number; h: number } {
  const srcAspect = srcW / srcH;
  const dstAspect = dstW / dstH;
  let w: number;
  let h: number;
  if (srcAspect > dstAspect) {
    w = dstW;
    h = Math.round(dstW / srcAspect);
  } else {
    h = dstH;
    w = Math.round(dstH * srcAspect);
  }
  return {
    x: Math.round((dstW - w) / 2),
    y: Math.round((dstH - h) / 2),
    w,
    h,
  };
}

/** Resize a VideoFrame to (targetW, targetH); returns the same frame if already matching. */
export async function normalizeFrame(
  frame: VideoFrame,
  targetW: number,
  targetH: number,
): Promise<VideoFrame> {
  const fw = frame.displayWidth ?? frame.codedWidth;
  const fh = frame.displayHeight ?? frame.codedHeight;
  if (fw === targetW && fh === targetH) return frame;

  const ctx = getCanvas(targetW, targetH);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, targetW, targetH);

  const box = letterboxFit(fw, fh, targetW, targetH);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (ctx as any).drawImage(frame, box.x, box.y, box.w, box.h);

  return new VideoFrame(sharedCanvas as unknown as CanvasImageSource, {
    timestamp: frame.timestamp,
    duration: frame.duration ?? undefined,
  });
}
