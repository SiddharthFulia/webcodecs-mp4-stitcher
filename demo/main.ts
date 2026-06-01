import { stitch, featureDetect } from '../src/index.js';
import type { ClipSpec } from '../src/index.js';

const drop = document.getElementById('drop') as HTMLDivElement;
const picker = document.getElementById('picker') as HTMLInputElement;
const list = document.getElementById('clip-list') as HTMLUListElement;
const stitchBtn = document.getElementById('stitch') as HTMLButtonElement;
const cancelBtn = document.getElementById('cancel') as HTMLButtonElement;
const progressEl = document.getElementById('progress') as HTMLProgressElement;
const outVideo = document.getElementById('out') as HTMLVideoElement;
const status = document.getElementById('status') as HTMLParagraphElement;
const fpsInput = document.getElementById('fps') as HTMLInputElement;
const wInput = document.getElementById('w') as HTMLInputElement;
const hInput = document.getElementById('h') as HTMLInputElement;

const clips: File[] = [];
let controller: AbortController | null = null;

function render(): void {
  list.innerHTML = '';
  for (const f of clips) {
    const li = document.createElement('li');
    li.textContent = `${f.name}  (${(f.size / 1024).toFixed(1)} KB)`;
    list.appendChild(li);
  }
  stitchBtn.disabled = clips.length < 1;
}

function addFiles(files: FileList | File[]): void {
  for (const f of files) {
    if (f.type === 'video/mp4' || /\.mp4$/i.test(f.name)) clips.push(f);
  }
  render();
}

drop.addEventListener('click', () => picker.click());
drop.addEventListener('dragover', (e) => {
  e.preventDefault();
  drop.classList.add('hover');
});
drop.addEventListener('dragleave', () => drop.classList.remove('hover'));
drop.addEventListener('drop', (e) => {
  e.preventDefault();
  drop.classList.remove('hover');
  if (e.dataTransfer?.files) addFiles(e.dataTransfer.files);
});
picker.addEventListener('change', () => {
  if (picker.files) addFiles(picker.files);
});

// Playwright hook — bypasses the OS file picker.
(window as any).__addClips = (files: File[]) => addFiles(files);

stitchBtn.addEventListener('click', async () => {
  if (!clips.length) return;
  const features = featureDetect();
  if (!features.ok) {
    status.textContent = 'WebCodecs is not available in this browser.';
    return;
  }

  controller = new AbortController();
  stitchBtn.disabled = true;
  cancelBtn.disabled = false;
  status.textContent = 'Stitching...';
  progressEl.value = 0;

  try {
    const blob = await stitch(clips as ClipSpec[], {
      width: Number(wInput.value),
      height: Number(hInput.value),
      fps: Number(fpsInput.value),
      signal: controller.signal,
      onProgress: (p) => {
        progressEl.value = p;
      },
    });
    outVideo.src = URL.createObjectURL(blob);
    outVideo.dataset.size = String(blob.size);
    outVideo.dataset.ready = '1';
    status.textContent = `Done. ${(blob.size / 1024).toFixed(1)} KB`;
  } catch (e) {
    status.textContent = `Failed: ${(e as Error).message}`;
  } finally {
    stitchBtn.disabled = false;
    cancelBtn.disabled = true;
    controller = null;
  }
});

cancelBtn.addEventListener('click', () => {
  controller?.abort(new Error('user cancelled'));
});

status.textContent = featureDetect().ok
  ? 'WebCodecs available. Drop clips to begin.'
  : 'WebCodecs is NOT available in this browser.';
