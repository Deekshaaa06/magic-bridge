(function (global) {
  'use strict';

  const MB = (global.MagicBridge = global.MagicBridge || {});

  /**
   * Lightweight zero-dependency Web Audio API synthesizer for fantasy SFX.
   */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    _tone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.14, delay = 0) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playJump() {
      this.init();
      this._tone(260, 520, 0.14, 'triangle', 0.12);
    }

    playCastBridge() {
      this.init();
      this._tone(392, 784, 0.22, 'sine', 0.13, 0);
      this._tone(587.33, 1174.66, 0.26, 'triangle', 0.09, 0.04);
      this._tone(987.77, 1318.5, 0.24, 'sine', 0.06, 0.09);
    }

    playNoEnergy() {
      this.init();
      this._tone(190, 110, 0.16, 'sawtooth', 0.09, 0);
      this._tone(150, 95, 0.18, 'sawtooth', 0.08, 0.08);
    }

    playGem() {
      this.init();
      this._tone(659.25, 987.77, 0.12, 'sine', 0.11, 0);
      this._tone(987.77, 1318.51, 0.16, 'triangle', 0.09, 0.06);
    }

    playLevelComplete() {
      this.init();
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this._tone(n, n * 1.01, 0.24, 'triangle', 0.12, idx * 0.09);
      });
    }

    playVictory() {
      this.init();
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51];
      fanfare.forEach((n, idx) => {
        this._tone(n, n, 0.28, idx === fanfare.length - 1 ? 'sine' : 'triangle', 0.13, idx * 0.1);
      });
    }

    playGameOver() {
      this.init();
      this._tone(311.13, 220, 0.25, 'sawtooth', 0.09, 0);
      this._tone(220, 130.81, 0.38, 'triangle', 0.11, 0.16);
    }
  }

  MB.SoundEngine = SoundEngine;
})(window);
