/**
 * Zero-dependency Web Audio synthesizer for gentle ambient/focus tracks
 * and timer chimes, ensuring the Music player works immediately offline
 * without bundling heavy MP3 files.
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private oscNodes: OscillatorNode[] = [];
  private noiseSource: AudioBufferSourceNode | null = null;
  private activePreset: string | null = null;

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  startPreset(preset: 'subuh' | 'hujan' | 'dzikir' | 'malam', volume = 0.35) {
    this.stop();
    const ctx = this.ensureContext();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(Math.max(0.01, volume * 0.25), ctx.currentTime + 0.8);
    master.connect(ctx.destination);
    this.gainNode = master;
    this.activePreset = preset;

    if (preset === 'hujan') {
      // Soft filtered brown/pink-ish noise
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 2.8;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 650;

      noise.connect(filter);
      filter.connect(master);
      noise.start();
      this.noiseSource = noise;
      return;
    }

    const chords: Record<string, number[]> = {
      subuh: [174.61, 220.0, 261.63, 329.63], // Fmaj7 warm dawn
      dzikir: [196.0, 246.94, 293.66], // G calm serene drone
      malam: [146.83, 220.0, 261.63], // Dmin7 peaceful night
    };

    const freqs = chords[preset] || chords.subuh;
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      oscGain.gain.value = idx === 0 ? 0.35 : 0.16;

      // Subtle low-pass for velvet tone
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;

      osc.connect(filter);
      filter.connect(oscGain);
      oscGain.connect(master);
      osc.start();
      this.oscNodes.push(osc);
    });
  }

  setVolume(volume: number) {
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(Math.max(0.001, volume * 0.25), this.ctx.currentTime, 0.08);
    }
  }

  stop() {
    this.oscNodes.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore
      }
    });
    this.oscNodes = [];

    if (this.noiseSource) {
      try {
        this.noiseSource.stop();
        this.noiseSource.disconnect();
      } catch {
        // ignore
      }
      this.noiseSource = null;
    }

    if (this.gainNode) {
      try {
        this.gainNode.disconnect();
      } catch {
        // ignore
      }
      this.gainNode = null;
    }
    this.activePreset = null;
  }

  isRunning(preset?: string) {
    if (!preset) return this.activePreset !== null;
    return this.activePreset === preset;
  }

  playChime() {
    try {
      const ctx = this.ensureContext();
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t = ctx.currentTime + i * 0.14;
        g.gain.setValueAtTime(0.001, t);
        g.gain.exponentialRampToValueAtTime(0.18, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.6);
      });
    } catch {
      // ignore
    }
  }
}

export const ambientEngine = new AmbientAudioEngine();
