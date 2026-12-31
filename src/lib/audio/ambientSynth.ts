/**
 * Gentle Web Audio API romantic ambient synthesizer fallback.
 * Active ONLY after explicit user interaction and ONLY when no custom audio file
 * is placed at `public/audio/our-universe-theme.mp3`.
 */
export class RomanticAmbientSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private intervalId: number | null = null;
  private activeNodes: AudioNode[] = [];
  private isPlaying = false;
  private chordIndex = 0;

  // Warm romantic progression: Fmaj7 -> Cmaj7 -> Dm9 -> Bbmaj7
  private readonly chords = [
    [174.61, 220.0, 261.63, 329.63],
    [130.81, 196.0, 246.94, 329.63],
    [146.83, 220.0, 261.63, 329.63],
    [116.54, 174.61, 220.0, 293.66],
  ];

  start(volume = 0.35): void {
    if (this.isPlaying || typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }

    const master = this.ctx.createGain();
    master.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(
      Math.max(0.02, volume * 0.22),
      this.ctx.currentTime + 1.4
    );

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 950;
    filter.Q.value = 0.7;

    filter.connect(master);
    master.connect(this.ctx.destination);
    this.masterGain = master;
    this.isPlaying = true;

    const playChord = () => {
      if (!this.ctx || !this.isPlaying) return;
      const now = this.ctx.currentTime;
      const freqs = this.chords[this.chordIndex % this.chords.length];
      this.chordIndex += 1;

      freqs.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();
        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now);

        const stagger = idx * 0.14;
        noteGain.gain.setValueAtTime(0.0001, now + stagger);
        noteGain.gain.exponentialRampToValueAtTime(0.14, now + stagger + 1.2);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + stagger + 4.6);

        osc.connect(noteGain);
        noteGain.connect(filter);
        osc.start(now + stagger);
        osc.stop(now + stagger + 4.8);
        this.activeNodes.push(osc);
      });
    };

    playChord();
    this.intervalId = window.setInterval(playChord, 4200);
  }

  stop(): void {
    this.isPlaying = false;
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      try {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
      } catch {
        // Ignore ramp edge cases
      }
    }
    this.activeNodes = [];
  }

  dispose(): void {
    this.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
