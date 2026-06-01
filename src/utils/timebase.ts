export class TimebaseStitcher {
  private fps: number;
  private framePeriodUs: number;
  private frameIdx: number = 0;
  private offsetUs: number = 0;

  constructor(fps: number) {
    if (!Number.isFinite(fps) || fps <= 0) {
      throw new Error(`TimebaseStitcher: invalid fps ${fps}`);
    }
    this.fps = fps;
    // floor keeps PTS strictly monotonic across frame periods
    this.framePeriodUs = Math.floor(1_000_000 / fps);
  }

  /** PTS in microseconds for the next output frame. */
  next(): number {
    const pts = this.offsetUs + this.frameIdx * this.framePeriodUs;
    this.frameIdx += 1;
    return pts;
  }

  /** Call between clips so the next clip resumes at the current offset. */
  advanceToNextClip(): void {
    this.offsetUs += this.frameIdx * this.framePeriodUs;
    this.frameIdx = 0;
  }

  totalSec(): number {
    const totalUs = this.offsetUs + this.frameIdx * this.framePeriodUs;
    return totalUs / 1_000_000;
  }

  totalFrames(): number {
    return Math.round((this.offsetUs / this.framePeriodUs) + this.frameIdx);
  }
}
