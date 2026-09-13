// ============================================================
// VirtualLab-HIL — Web Audio API Sound Engine for Speakers
// ============================================================

interface SpeakerAudioNode {
  oscillator: OscillatorNode;
  gainNode: GainNode;
  targetFrequency: number;
  targetAmplitude: number;
}

class AudioService {
  private ctx: AudioContext | null = null;
  private masterCompressor: DynamicsCompressorNode | null = null;
  private speakers: Map<string, SpeakerAudioNode> = new Map();
  private isMuted: boolean = false;

  /**
   * Call this on any user interaction to ensure the AudioContext is unlocked.
   * Browsers require a gesture before audio can play.
   */
  public unlockContext() {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext
        || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterCompressor = this.ctx.createDynamicsCompressor();
        this.masterCompressor.threshold.setValueAtTime(-18, this.ctx.currentTime);
        this.masterCompressor.knee.setValueAtTime(12, this.ctx.currentTime);
        this.masterCompressor.ratio.setValueAtTime(12, this.ctx.currentTime);
        this.masterCompressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
        this.masterCompressor.release.setValueAtTime(0.15, this.ctx.currentTime);
        this.masterCompressor.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  /**
   * Play a tone through a speaker component.
   * @param speakerId - The component ID
   * @param frequency - Frequency in Hz (from the connected AC source params)
   * @param amplitude - Peak voltage amplitude (V peak, e.g. from AC source amplitude param)
   * @param volumePercent - Volume 0–100%
   * @param isMuted - Mute flag
   */
  public playTone(
    speakerId: string,
    frequency: number,
    amplitude: number,
    volumePercent: number = 50,
    isMuted: boolean = false
  ) {
    if (isMuted || this.isMuted) {
      this.silenceSpeaker(speakerId);
      return;
    }

    // Clamp frequency to audible range
    if (frequency < 20 || frequency > 20000 || !isFinite(frequency)) {
      this.silenceSpeaker(speakerId);
      return;
    }

    if (amplitude < 0.01) {
      this.silenceSpeaker(speakerId);
      return;
    }

    this.initContext();
    if (!this.ctx || !this.masterCompressor) return;

    let node = this.speakers.get(speakerId);
    if (!node) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, this.ctx.currentTime);
      gain.gain.setValueAtTime(0, this.ctx.currentTime);
      osc.connect(gain);
      gain.connect(this.masterCompressor);
      osc.start();
      node = { oscillator: osc, gainNode: gain, targetFrequency: frequency, targetAmplitude: amplitude };
      this.speakers.set(speakerId, node);
    }

    const now = this.ctx.currentTime;

    // Smooth frequency change
    if (Math.abs(frequency - node.targetFrequency) > 0.5) {
      node.oscillator.frequency.setTargetAtTime(frequency, now, 0.05);
      node.targetFrequency = frequency;
    }

    // Volume: scale amplitude (V) to gain. 5V peak → full volume.
    // volumePercent controls the master level (0–100%).
    const normalizedAmp = Math.min(amplitude / 5.0, 1.0);
    const masterVol = Math.min(Math.max(volumePercent / 100, 0), 1);
    const targetGain = normalizedAmp * masterVol * 0.3; // max 0.3 for ear safety
    node.gainNode.gain.setTargetAtTime(targetGain, now, 0.02);
    node.targetAmplitude = amplitude;
  }

  public silenceSpeaker(speakerId: string) {
    const node = this.speakers.get(speakerId);
    if (node && this.ctx) {
      node.gainNode.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
    }
  }

  public removeSpeaker(speakerId: string) {
    const node = this.speakers.get(speakerId);
    if (node) {
      try {
        node.oscillator.stop();
        node.oscillator.disconnect();
        node.gainNode.disconnect();
      } catch {}
      this.speakers.delete(speakerId);
    }
  }

  public stopAll() {
    this.speakers.forEach((node) => {
      try {
        node.gainNode.gain.setValueAtTime(0, this.ctx?.currentTime ?? 0);
        node.oscillator.stop();
        node.oscillator.disconnect();
        node.gainNode.disconnect();
      } catch {}
    });
    this.speakers.clear();
  }

  public setGlobalMute(muted: boolean) {
    this.isMuted = muted;
    if (muted) {
      this.speakers.forEach((node) => {
        if (this.ctx) node.gainNode.gain.setTargetAtTime(0, this.ctx.currentTime, 0.01);
      });
    }
  }
}

export const audioService = new AudioService();
