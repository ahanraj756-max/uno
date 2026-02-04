
class SoundService {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private unoBuffer: AudioBuffer | null = null;
  private music: HTMLAudioElement | null = null;
  private musicMuted: boolean = false;
  private musicVolume: number = 0.4;

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  // --- Background Music ---
  
  initMusic() {
    if (!this.music) {
      this.music = new Audio('music.mp3');
      this.music.loop = true;
      this.music.volume = this.musicVolume;
    }
  }

  playMusic() {
    this.initMusic();
    if (this.music && !this.musicMuted) {
      this.music.play().catch(() => {
        console.warn("Music autoplay blocked. User interaction required.");
      });
    }
  }

  pauseMusic() {
    this.music?.pause();
  }

  toggleMusic() {
    this.musicMuted = !this.musicMuted;
    if (this.musicMuted) {
      this.pauseMusic();
    } else {
      this.playMusic();
    }
    return this.musicMuted;
  }

  isMusicMuted() {
    return this.musicMuted;
  }

  setMusicVolume(volume: number) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.music) {
      this.music.volume = this.musicVolume;
    }
  }

  // --- Sound Effects ---

  async playUno() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    if (!this.unoBuffer) {
      try {
        const response = await fetch('audio.mp3');
        if (!response.ok) throw new Error('Audio file not found');
        const arrayBuffer = await response.arrayBuffer();
        this.unoBuffer = await this.ctx.decodeAudioData(arrayBuffer);
      } catch (e) {
        console.warn("Failed to load UNO audio, using fallback oscillator", e);
        this.play('special');
        return;
      }
    }

    const source = this.ctx.createBufferSource();
    source.buffer = this.unoBuffer;
    source.connect(this.ctx.destination);
    source.start(0);
  }

  play(type: 'play' | 'draw' | 'win' | 'alert' | 'special') {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    const now = this.ctx.currentTime;

    switch (type) {
      case 'play':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.1);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        break;

      case 'draw':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.linearRampToValueAtTime(100, now + 0.1);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        break;

      case 'special':
        osc.type = 'square';
        osc.frequency.setValueAtTime(523.25, now); // C5
        osc.frequency.setValueAtTime(659.25, now + 0.05); // E5
        gain.gain.setValueAtTime(0.03, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
        break;

      case 'win':
        [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
          const o = this.ctx!.createOscillator();
          const g = this.ctx!.createGain();
          o.type = 'triangle';
          o.frequency.setValueAtTime(freq, now + i * 0.1);
          g.gain.setValueAtTime(0.1, now + i * 0.1);
          g.gain.exponentialRampToValueAtTime(0.01, now + i * 0.1 + 0.3);
          o.connect(g);
          g.connect(this.ctx!.destination);
          o.start(now + i * 0.1);
          o.stop(now + i * 0.1 + 0.3);
        });
        break;

      case 'alert':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, now);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
        break;
    }
  }
}

export const sounds = new SoundService();
