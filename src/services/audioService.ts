
class AudioService {
  private enabled: boolean = true;
  private audioCtx: AudioContext | null = null;
  private droneOscillator: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;

  constructor() {}

  private getCtx() {
    if (!this.audioCtx) {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          this.audioCtx = new AudioContextClass();
        }
      } catch (e) {
        console.warn('Web Audio API not supported', e);
      }
    }
    return this.audioCtx;
  }

  play(name: string) {
    if (!this.enabled) return;
    const ctx = this.getCtx();
    if (!ctx) return;
    
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (name === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, t);
      osc.frequency.exponentialRampToValueAtTime(1200, t + 0.05);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.05);
      osc.start(t);
      osc.stop(t + 0.05);
    } else if (name === 'pickup') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(400, t);
      osc.frequency.exponentialRampToValueAtTime(800, t + 0.1);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.1, t + 0.05);
      gain.gain.linearRampToValueAtTime(0, t + 0.15);
      osc.start(t);
      osc.stop(t + 0.15);
    } else if (name === 'success') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, t); // C5
      osc.frequency.setValueAtTime(659.25, t + 0.1); // E5
      osc.frequency.setValueAtTime(783.99, t + 0.2); // G5
      osc.frequency.setValueAtTime(1046.50, t + 0.3); // C6
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.1, t + 0.05);
      gain.gain.setValueAtTime(0.1, t + 0.4);
      gain.gain.linearRampToValueAtTime(0, t + 0.6);
      osc.start(t);
      osc.stop(t + 0.6);
    } else if (name === 'error') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(100, t + 0.3);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.linearRampToValueAtTime(0, t + 0.3);
      osc.start(t);
      osc.stop(t + 0.3);
    } else if (name === 'door' || name === 'drop') {
      const bufferSize = ctx.sampleRate * 0.2; 
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'lowpass';
      noiseFilter.frequency.value = name === 'door' ? 400 : 1000;
      noise.connect(noiseFilter);
      noiseFilter.connect(gain);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
      noise.start(t);
    }
  }

  startMusic() {
    if (this.enabled === false) return;
    
    // Synth drone for escape room ambience
    const ctx = this.getCtx();
    if (!ctx) return;

    if (!this.droneOscillator) {
      try {
        this.droneGain = ctx.createGain();
        this.droneGain.gain.value = 0.05; // Low volume
        this.droneGain.connect(this.audioCtx.destination);

        this.droneOscillator = this.audioCtx.createOscillator();
        this.droneOscillator.type = 'sine'; // deeply smooth tone
        this.droneOscillator.frequency.value = 65; // Low hum (around C2)
        
        // Add a lowpass filter
        const filter = this.audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 150;
        
        this.droneOscillator.connect(filter);
        filter.connect(this.droneGain);
        
        this.droneOscillator.start();
      } catch (e) {
        console.warn('Error starting drone', e);
      }
    } else {
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
    }
  }

  stopMusic() {
    if (this.audioCtx?.state === 'running') {
      this.audioCtx.suspend();
    }
  }

  setMuted(muted: boolean) {
    this.enabled = !muted;
    if (muted) {
      this.stopMusic();
    } else {
      this.startMusic();
    }
  }

  toggle(state?: boolean) {
    this.enabled = state !== undefined ? state : !this.enabled;
    if (!this.enabled) {
      this.stopMusic();
    } else {
      this.startMusic();
    }
  }
}

export const audioService = new AudioService();
