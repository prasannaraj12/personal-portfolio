/**
 * Original procedural "twilight" ambience generated with the Web Audio API:
 * a slow, filtered minor-9th pad over a soft ocean-noise wash. No audio files,
 * no licensing, ~0 KB download. Created lazily on the first user gesture.
 */

const PAD_NOTES_HZ = [73.42, 110.0, 174.61, 261.63, 329.63]; // D2 A2 F3 C4 E4 → Dm9 colour
const MASTER_LEVEL = 0.16;

export class AmbientEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sources: AudioScheduledSourceNode[] = [];

  private build() {
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) throw new Error("Web Audio is not supported in this browser.");

    const ctx = new Ctor();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // --- Pad: detuned saw pairs → slowly breathing low-pass filter
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = "lowpass";
    padFilter.frequency.value = 820;
    padFilter.Q.value = 0.7;
    const padGain = ctx.createGain();
    padGain.gain.value = 0.5;
    padFilter.connect(padGain).connect(master);

    const filterLfo = ctx.createOscillator();
    filterLfo.frequency.value = 0.045;
    const filterLfoDepth = ctx.createGain();
    filterLfoDepth.gain.value = 380;
    filterLfo.connect(filterLfoDepth).connect(padFilter.frequency);
    this.sources.push(filterLfo);

    PAD_NOTES_HZ.forEach((freq, i) => {
      [-6, 6].forEach((cents) => {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? "triangle" : "sawtooth";
        osc.frequency.value = freq;
        osc.detune.value = cents;
        const voice = ctx.createGain();
        voice.gain.value = (i === 0 ? 0.22 : 0.075) / 2;
        osc.connect(voice).connect(padFilter);
        this.sources.push(osc);
      });
    });

    // --- Ocean: looping noise → low-pass, amplitude swells like slow waves
    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      // Brownian noise: softer and deeper than white noise.
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.2;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "lowpass";
    noiseFilter.frequency.value = 520;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.18;
    noise.connect(noiseFilter).connect(noiseGain).connect(master);
    this.sources.push(noise);

    const waveLfo = ctx.createOscillator();
    waveLfo.frequency.value = 0.09;
    const waveDepth = ctx.createGain();
    waveDepth.gain.value = 0.12;
    waveLfo.connect(waveDepth).connect(noiseGain.gain);
    this.sources.push(waveLfo);

    this.sources.forEach((s) => s.start());
    this.ctx = ctx;
    this.master = master;
  }

  async play() {
    if (!this.ctx) this.build();
    const ctx = this.ctx!;
    const gain = this.master!.gain;
    await ctx.resume();
    gain.cancelScheduledValues(ctx.currentTime);
    gain.setValueAtTime(gain.value, ctx.currentTime);
    gain.linearRampToValueAtTime(MASTER_LEVEL, ctx.currentTime + 2.5);
  }

  async pause() {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const gain = this.master.gain;
    gain.cancelScheduledValues(ctx.currentTime);
    gain.setValueAtTime(gain.value, ctx.currentTime);
    gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
    await new Promise((resolve) => window.setTimeout(resolve, 850));
    if (gain.value < 0.001) await ctx.suspend();
  }

  dispose() {
    this.sources.forEach((s) => {
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
    });
    this.sources = [];
    void this.ctx?.close();
    this.ctx = null;
    this.master = null;
  }
}
