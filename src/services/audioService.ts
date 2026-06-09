class AudioService {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;

  constructor() {
    // Check if muted preference is stored
    if (typeof window !== 'undefined') {
      this.isMuted = localStorage.getItem('app_audio_muted') === 'true';
    }
  }

  private initCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
      }
    }
  }

  toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (typeof window !== 'undefined') {
      localStorage.setItem('app_audio_muted', this.isMuted ? 'true' : 'false');
    }
    return this.isMuted;
  }

  getMuted(): boolean {
    return this.isMuted;
  }

  // Soft/Subtle pop sound suitable for flipping flashcards and general button clicks
  playFlip() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      // Nice downward pitch sweep for organic wood-pop feel
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.08);

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.09);
    } catch (e) {
      console.warn('Audio check / support error:', e);
    }
  }

  // Crisp button click sound
  playClick() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(500, now);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.04);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.04);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.05);
    } catch (e) {
      console.warn('Audio click error:', e);
    }
  }

  // Correct answer / positive chime
  playSuccess() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }

      const now = this.ctx.currentTime;
      const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5 arpeggio
      const noteDelay = 0.06;

      notes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * noteDelay);

        gain.gain.setValueAtTime(0, now + idx * noteDelay);
        gain.gain.linearRampToValueAtTime(0.1, now + idx * noteDelay + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * noteDelay + 0.25);

        osc.connect(gain);
        gain.connect(this.ctx!.destination);

        osc.start(now + idx * noteDelay);
        osc.stop(now + idx * noteDelay + 0.3);
      });
    } catch (e) {
      console.warn('Audio success error:', e);
    }
  }

  // Incorrect answer / warning buzzer
  playFailure() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.linearRampToValueAtTime(110, now + 0.25);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      // Lowpass filter to screen out high buzzy frequencies
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(400, now);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.26);
    } catch (e) {
      console.warn('Audio failure error:', e);
    }
  }

  // Multi-chord sparkle chime sound for completing game modes or high achievements
  playCompleteGame() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }

      const now = this.ctx.currentTime;
      // Beautiful major arpeggio / chord sequence
      const rootNotes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      const baseDelay = 0.08;

      rootNotes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const subOsc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();

        // High crystal tone
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * baseDelay);

        // Low warm sub-harmony
        subOsc.type = 'triangle';
        subOsc.frequency.setValueAtTime(freq / 2, now + idx * baseDelay);

        gain.gain.setValueAtTime(0, now + idx * baseDelay);
        gain.gain.linearRampToValueAtTime(0.08, now + idx * baseDelay + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * baseDelay + 0.6);

        osc.connect(gain);
        subOsc.connect(gain);
        gain.connect(this.ctx!.destination);

        osc.start(now + idx * baseDelay);
        subOsc.start(now + idx * baseDelay);

        osc.stop(now + idx * baseDelay + 0.7);
        subOsc.stop(now + idx * baseDelay + 0.7);
      });
    } catch (e) {
      console.warn('Audio complete game error:', e);
    }
  }
}

export const audio = new AudioService();
export default audio;
