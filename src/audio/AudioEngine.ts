import type { GameState } from "../game/simulation/types";

const engineVolume = 0.055;

export class AudioEngine {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOscillator: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private unlocked = false;
  private volume = 0.7;
  private engineEnabled = true;

  public connectUnlockEvents(): void {
    const unlock = (): void => {
      void this.unlock();
    };

    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
  }

  public update(gameState: GameState): void {
    if (!this.context || !this.engineGain || !this.engineOscillator || !this.unlocked) {
      return;
    }

    const now = this.context.currentTime;
    const speed01 = Math.min(Math.abs(gameState.truck.speed) / 30, 1);
    const throttle = gameState.truck.throttle;
    const load = gameState.trailer.attached ? 0.9 : 0;
    const frequency = 46 + speed01 * 44 + throttle * 22 - load * 6;
    const gain = this.engineEnabled ? engineVolume * (0.35 + speed01 * 0.45 + throttle * 0.55) : 0;

    this.engineOscillator.frequency.setTargetAtTime(frequency, now, 0.08);
    this.engineGain.gain.setTargetAtTime(gain, now, 0.12);

    if (gameState.events.hardBrake) {
      this.playBrake();
    }

    if (gameState.events.trailerAttached) {
      this.playClunk();
    }

    if (gameState.events.deliveryCompleted) {
      this.playSuccess();
    }
  }

  public setSettings(volume: number, engineEnabled: boolean): void {
    this.volume = volume;
    this.engineEnabled = engineEnabled;

    if (this.masterGain) {
      this.masterGain.gain.value = this.volume;
    }

    if (!engineEnabled && this.engineGain && this.context) {
      this.engineGain.gain.setTargetAtTime(0, this.context.currentTime, 0.08);
    }
  }

  private async unlock(): Promise<void> {
    if (this.unlocked) {
      return;
    }

    this.context = new AudioContext();
    await this.context.resume();
    this.masterGain = this.context.createGain();
    this.masterGain.gain.value = this.volume;
    this.masterGain.connect(this.context.destination);

    this.engineGain = this.context.createGain();
    this.engineGain.gain.value = 0;
    this.engineGain.connect(this.masterGain);

    this.engineOscillator = this.context.createOscillator();
    this.engineOscillator.type = "sawtooth";
    this.engineOscillator.frequency.value = 44;
    this.engineOscillator.connect(this.engineGain);
    this.engineOscillator.start();

    this.unlocked = true;
  }

  private playBrake(): void {
    const context = this.context;
    const master = this.masterGain;

    if (!context || !master) {
      return;
    }

    const now = context.currentTime;
    const noise = createNoiseBuffer(context, 0.16);
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();

    source.buffer = noise;
    filter.type = "bandpass";
    filter.frequency.value = 950;
    filter.Q.value = 0.9;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
    source.stop(now + 0.17);
  }

  private playClunk(): void {
    const context = this.context;
    const master = this.masterGain;

    if (!context || !master) {
      return;
    }

    const now = context.currentTime;
    for (const [frequency, offset] of [[95, 0], [56, 0.035]] as const) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.08, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.12);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(now + offset);
      oscillator.stop(now + offset + 0.13);
    }
  }

  private playSuccess(): void {
    const context = this.context;
    const master = this.masterGain;

    if (!context || !master) {
      return;
    }

    const now = context.currentTime;
    const notes = [330, 415, 494, 660];

    notes.forEach((frequency, index) => {
      const start = now + index * 0.085;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.075, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(start);
      oscillator.stop(start + 0.24);
    });
  }
}

function createNoiseBuffer(context: AudioContext, durationSeconds: number): AudioBuffer {
  const sampleCount = Math.floor(context.sampleRate * durationSeconds);
  const buffer = context.createBuffer(1, sampleCount, context.sampleRate);
  const data = buffer.getChannelData(0);

  for (let index = 0; index < sampleCount; index += 1) {
    data[index] = (Math.random() * 2 - 1) * (1 - index / sampleCount);
  }

  return buffer;
}
