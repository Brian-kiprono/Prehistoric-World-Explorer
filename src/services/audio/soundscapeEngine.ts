import type { EnvironmentBiomeId } from '@/types/environments';

/**
 * 100% procedural Web Audio API soundscape generator.
 * Produces subtle environmental atmosphere (wind, ocean currents, forest rustle,
 * museum hall resonance) and gentle UI clicks without external audio files or 404s.
 * Never autoplays without explicit user enablement.
 */
class SoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeTimer: number | null = null;
  private isEnabled = false;
  private volume = 0.35;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isEnabled ? this.volume * 0.25 : 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public setEnabled(enabled: boolean, biome?: EnvironmentBiomeId | 'museum'): void {
    this.isEnabled = enabled;
    if (!enabled) {
      this.stopAmbience();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.masterGain.gain.setTargetAtTime(this.volume * 0.22, ctx.currentTime, 0.2);
    if (biome) {
      this.startAmbience(biome);
    }
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.masterGain && this.isEnabled) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.22, this.ctx.currentTime, 0.1);
    }
  }

  public startAmbience(mode: EnvironmentBiomeId | 'museum'): void {
    this.stopAmbience();
    if (!this.isEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    // Create filtered brown/pink noise buffer for natural wind / water / museum hall air
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.8;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = mode === 'ancient-ocean' ? 'lowpass' : 'bandpass';
    filter.frequency.value =
      mode === 'ancient-ocean'
        ? 210
        : mode === 'ancient-desert'
          ? 520
          : mode === 'museum'
            ? 160
            : 340;
    filter.Q.value = mode === 'ancient-desert' ? 1.8 : 0.8;

    const gain = ctx.createGain();
    gain.gain.value = mode === 'museum' ? 0.16 : 0.42;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start();

    // Subtle slow LFO modulating wind/wave swell
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = mode === 'ancient-ocean' ? 0.14 : 0.09;
    lfoGain.gain.value = mode === 'ancient-ocean' ? 85 : 130;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    this.activeNodes.push(noise, filter, gain, lfo, lfoGain);
  }

  public stopAmbience(): void {
    if (this.activeTimer !== null) {
      window.clearInterval(this.activeTimer);
      this.activeTimer = null;
    }
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as AudioBufferSourceNode).stop === 'function') {
          (node as AudioBufferSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Already stopped
      }
    }
    this.activeNodes = [];
  }

  public playInteractionTone(kind: 'select' | 'discover' = 'select'): void {
    if (!this.isEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(kind === 'discover' ? 520 : 390, now);
    osc.frequency.exponentialRampToValueAtTime(kind === 'discover' ? 780 : 440, now + 0.12);
    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }
}

export const soundscapeEngine = new SoundscapeEngine();
