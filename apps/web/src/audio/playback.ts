import type * as ToneLib from 'tone';
import type { Gain } from 'tone';

/** The fade of a sound that is cut (seconds): too short to be heard as a tail, long enough not to click. */
const CUT_FADE = 0.02;

/**
 * One thing being played (a sound, or a key tapped), from the call to its last echo. It owns
 * everything it needs: its own output, its notes (the scheduled ones too) and its timers. So
 * cutting it silences all of it at once and touches nothing of the next one, and whoever was
 * waiting for a file or for its end is told it was cut.
 */
export class Playback {
  private isCut = false;
  private output: Gain | undefined;
  private readonly nodes: { dispose: () => unknown }[] = [];
  private readonly timers = new Set<number>();
  private readonly waiting = new Set<(ended: boolean) => void>();
  private fadeOut: (() => void) | undefined;

  constructor(private readonly onOver: (playback: Playback) => void) {}

  /** Stopped before its end: whatever still runs for it must give up. */
  get cut(): boolean {
    return this.isCut;
  }

  /** Where its notes go: an output of its own, never the shared one. */
  outputOf(Tone: typeof ToneLib): Gain {
    if (!this.output) {
      const output = new Tone.Gain(1).toDestination();
      this.output = output;
      // `immediate`: `now` is a little ahead, and the fade would start late
      this.fadeOut = () => output.gain.linearRampTo(0, CUT_FADE, Tone.immediate());
    }
    return this.output;
  }

  /** A node to let go of with the playback. */
  own<T extends { dispose: () => unknown }>(node: T): T {
    this.nodes.push(node);
    return node;
  }

  /** Runs later, unless it is cut before. */
  later(ms: number, run: () => void): void {
    const timer = window.setTimeout(() => {
      this.timers.delete(timer);
      run();
    }, ms);
    this.timers.add(timer);
  }

  /** Waits; false as soon as it is cut. */
  wait(ms: number): Promise<boolean> {
    if (this.isCut) return Promise.resolve(false);
    return new Promise((resolve) => {
      this.waiting.add(resolve);
      this.later(ms, () => {
        this.waiting.delete(resolve);
        resolve(true);
      });
    });
  }

  /** Silence at once, with its scheduled notes; its lights and its waits go on (the sound turned off). */
  mute(): void {
    const { output, fadeOut } = this;
    if (!output) return;
    this.output = undefined;
    fadeOut?.();
    const nodes = [...this.nodes.splice(0), output];
    window.setTimeout(() => nodes.forEach((node) => node.dispose()), CUT_FADE * 1000 + 50);
  }

  /** Stops everything of it: sound, scheduled notes, timers and waits. */
  stop(): void {
    if (this.isCut) return;
    this.isCut = true;
    this.mute();
    for (const timer of this.timers) window.clearTimeout(timer);
    this.timers.clear();
    for (const resolve of this.waiting) resolve(false);
    this.waiting.clear();
    this.onOver(this);
  }
}
