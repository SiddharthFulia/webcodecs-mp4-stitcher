import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const fixturesDir = join(__dirname, '..', 'fixtures');

test('stitches two clips into a valid MP4', async ({ page }) => {
  await page.goto('/');

  const a = readFileSync(join(fixturesDir, 'a.mp4'));
  const b = readFileSync(join(fixturesDir, 'b.mp4'));

  await page.evaluate(
    async ([aBytes, bBytes]) => {
      const fa = new File([new Uint8Array(aBytes)], 'a.mp4', { type: 'video/mp4' });
      const fb = new File([new Uint8Array(bBytes)], 'b.mp4', { type: 'video/mp4' });
      (window as any).__addClips([fa, fb]);
    },
    [Array.from(a), Array.from(b)],
  );

  await expect(page.locator('#clip-list li')).toHaveCount(2);

  await page.click('#stitch');

  await page.waitForFunction(
    () => document.querySelector<HTMLVideoElement>('#out')?.dataset.ready === '1',
    null,
    { timeout: 60_000 },
  );

  const size = await page.evaluate(
    () => Number(document.querySelector<HTMLVideoElement>('#out')?.dataset.size ?? 0),
  );
  expect(size).toBeGreaterThan(2048);

  await page.evaluate(
    () => new Promise<void>((resolve, reject) => {
      const v = document.querySelector<HTMLVideoElement>('#out')!;
      if (v.readyState >= 1) return resolve();
      v.addEventListener('loadedmetadata', () => resolve(), { once: true });
      v.addEventListener('error', () => reject(new Error('video error')), { once: true });
    }),
  );

  const duration = await page.evaluate(
    () => document.querySelector<HTMLVideoElement>('#out')!.duration,
  );
  // Two 1-second clips; slack covers first-keyframe alignment.
  expect(duration).toBeGreaterThan(1.5);
  expect(duration).toBeLessThan(3.0);
});
