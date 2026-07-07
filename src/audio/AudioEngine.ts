import type { GameState } from "../game/simulation/types";

export const AUDIO_TUNING = {
  idleVolume: 0.025,
  loadVolume: 0.05,
  windVolume: 0.036,
  idlePitch: 42,
  minLoadPitch: 54,
  maxLoadPitch: 116,
  pitchThrottleBoost: 18,
  idleSmoothing: 0.18,
  loadSmoothing: 0.11,
  windSmoothing: 0.22,
  masterRamp: 0.08,
  brakeHissVolume: 0.028,
} as const;

export class AudioEngine {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private idleGain: GainNode | null = null;
  private loadGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private idleOscillator: OscillatorNode | null = null;
  private idlePulseOscillator: OscillatorNode | null = null;
  private loadOscillator: OscillatorNode | null = null;
  private loadSubOscillator: OscillatorNode | null = null;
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
    const context = this.context;
    const idleGainNode = this.idleGain;
    const loadGainNode = this.loadGain;
    const windGainNode = this.windGain;
    const idleOscillator = this.idleOscillator;
    const idlePulseOscillator = this.idlePulseOscillator;
    const loadOscillator = this.loadOscillator;
    const loadSubOscillator = this.loadSubOscillator;

    if (
      !context ||
      !this.unlocked ||
      !idleGainNode ||
      !loadGainNode ||
      !windGainNode ||
      !idleOscillator ||
      !idlePulseOscillator ||
      !loadOscillator ||
      !loadSubOscillator
    ) {
      return;
    }

    const now = context.currentTime;
    const speed01 = Math.min(Math.abs(gameState.truck.speed) / 26, 1);
    const rpm01 = Math.min(Math.max((gameState.truck.rpm - 650) / (2150 - 650), 0), 1);
    const throttle = gameState.truck.throttle;
    const braking = gameState.truck.braking;
    const attachedLoad = gameState.trailer.attached ? 0.12 : 0;
    const throttleLoad = Math.max(throttle - braking * 0.35, 0);
    const coasting = throttle < 0.08 && Math.abs(gameState.truck.speed) > 2;
    const engineAudible = this.engineEnabled && gameState.truck.engineOn;
    const pitch =
      AUDIO_TUNING.minLoadPitch +
      rpm01 * (AUDIO_TUNING.maxLoadPitch - AUDIO_TUNING.minLoadPitch) +
      throttleLoad * AUDIO_TUNING.pitchThrottleBoost -
      attachedLoad * 18;
    const idleGain = engineAudible
      ? AUDIO_TUNING.idleVolume * (0.75 + (1 - speed01) * 0.25) * (1 - throttleLoad * 0.45)
      : 0;
    const loadGain = engineAudible
      ? AUDIO_TUNING.loadVolume * (throttleLoad * 0.95 + speed01 * 0.2 + attachedLoad) * (coasting ? 0.45 : 1)
      : 0;
    const windGain = engineAudible
      ? AUDIO_TUNING.windVolume * Math.pow(speed01, 1.7) * (braking > 0.25 ? 0.72 : 1)
      : 0;

    idleOscillator.frequency.setTargetAtTime(
      AUDIO_TUNING.idlePitch + throttleLoad * 4 + Math.sin(now * 4.1) * 0.8,
      now,
      AUDIO_TUNING.idleSmoothing,
    );
    idlePulseOscillator.frequency.setTargetAtTime(AUDIO_TUNING.idlePitch * 0.5 + speed01 * 5, now, 0.2);
    loadOscillator.frequency.setTargetAtTime(pitch, now, AUDIO_TUNING.loadSmoothing);
    loadSubOscillator.frequency.setTargetAtTime(pitch * 0.5, now, AUDIO_TUNING.loadSmoothing);
    idleGainNode.gain.setTargetAtTime(idleGain, now, AUDIO_TUNING.idleSmoothing);
    loadGainNode.gain.setTargetAtTime(loadGain, now, AUDIO_TUNING.loadSmoothing);
    windGainNode.gain.setTargetAtTime(windGain, now, AUDIO_TUNING.windSmoothing);

    if (gameState.events.hardBrake) {
      this.playBrake();
    }

    if (gameState.events.trailerAttached) {
      this.playClunk();
    }

    if (gameState.events.deliveryCompleted) {
      this.playSuccess();
    }

    if (gameState.events.trailerImpact || gameState.events.collisionImpact) {
      this.playImpact();
    }

    if (gameState.events.engineStarted) {
      this.playEngineStart();
    }

    if (gameState.events.engineStopped) {
      this.playEngineStop();
    }

    if (gameState.events.parkingBrakeToggled) {
      this.playSwitchClick();
    }
  }

  public setSettings(volume: number, engineEnabled: boolean): void {
    this.volume = volume;
    this.engineEnabled = engineEnabled;

    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.masterGain.context.currentTime, AUDIO_TUNING.masterRamp);
    }

    if (!engineEnabled && this.context && this.idleGain && this.loadGain && this.windGain) {
      const now = this.context.currentTime;
      this.idleGain.gain.setTargetAtTime(0, now, AUDIO_TUNING.masterRamp);
      this.loadGain.gain.setTargetAtTime(0, now, AUDIO_TUNING.masterRamp);
      this.windGain.gain.setTargetAtTime(0, now, AUDIO_TUNING.masterRamp);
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

    this.createEngineLayers();

    this.unlocked = true;
  }

  private createEngineLayers(): void {
    const context = this.context;
    const master = this.masterGain;

    if (!context || !master) {
      return;
    }

    this.idleGain = context.createGain();
    this.loadGain = context.createGain();
    this.windGain = context.createGain();
    this.idleGain.gain.value = 0;
    this.loadGain.gain.value = 0;
    this.windGain.gain.value = 0;

    const idleFilter = context.createBiquadFilter();
    idleFilter.type = "lowpass";
    idleFilter.frequency.value = 420;
    idleFilter.Q.value = 0.45;

    const loadFilter = context.createBiquadFilter();
    loadFilter.type = "lowpass";
    loadFilter.frequency.value = 760;
    loadFilter.Q.value = 0.7;

    const windFilter = context.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 980;
    windFilter.Q.value = 0.55;

    this.idleOscillator = context.createOscillator();
    this.idleOscillator.type = "triangle";
    this.idleOscillator.frequency.value = AUDIO_TUNING.idlePitch;
    this.idlePulseOscillator = context.createOscillator();
    this.idlePulseOscillator.type = "sine";
    this.idlePulseOscillator.frequency.value = AUDIO_TUNING.idlePitch * 0.5;

    this.loadOscillator = context.createOscillator();
    this.loadOscillator.type = "sawtooth";
    this.loadOscillator.frequency.value = AUDIO_TUNING.minLoadPitch;
    this.loadSubOscillator = context.createOscillator();
    this.loadSubOscillator.type = "triangle";
    this.loadSubOscillator.frequency.value = AUDIO_TUNING.minLoadPitch * 0.5;

    const windSource = context.createBufferSource();
    windSource.buffer = createNoiseBuffer(context, 1.4, false);
    windSource.loop = true;

    this.idleOscillator.connect(idleFilter);
    this.idlePulseOscillator.connect(idleFilter);
    idleFilter.connect(this.idleGain);
    this.idleGain.connect(master);

    this.loadOscillator.connect(loadFilter);
    this.loadSubOscillator.connect(loadFilter);
    loadFilter.connect(this.loadGain);
    this.loadGain.connect(master);

    windSource.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(master);

    this.idleOscillator.start();
    this.idlePulseOscillator.start();
    this.loadOscillator.start();
    this.loadSubOscillator.start();
    windSource.start();
  }

  private playBrake(): void {
    const context = this.context;
    const master = this.masterGain;

    if (!context || !master) {
      return;
    }

    const now = context.currentTime;
    const noise = createNoiseBuffer(context, 0.22, true);
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();

    source.buffer = noise;
    filter.type = "bandpass";
    filter.frequency.value = 1150;
    filter.Q.value = 0.7;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(AUDIO_TUNING.brakeHissVolume, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
    source.stop(now + 0.23);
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
      gain.gain.setValueAtTime(0.052, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.11);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(now + offset);
      oscillator.stop(now + offset + 0.12);
    }
  }

  private playImpact(): void {
    const context = this.context;
    const master = this.masterGain;

    if (!context || !master) {
      return;
    }

    const now = context.currentTime;
    const noise = createNoiseBuffer(context, 0.16, true);
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    const thump = context.createOscillator();
    const thumpGain = context.createGain();

    source.buffer = noise;
    filter.type = "lowpass";
    filter.frequency.value = 380;
    filter.Q.value = 0.8;
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);

    thump.type = "triangle";
    thump.frequency.value = 68;
    thumpGain.gain.setValueAtTime(0.04, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    thump.connect(thumpGain);
    thumpGain.connect(master);

    source.start(now);
    source.stop(now + 0.17);
    thump.start(now);
    thump.stop(now + 0.13);
  }

  private playEngineStart(): void {
    const context = this.context;
    const master = this.masterGain;

    if (!context || !master) {
      return;
    }

    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sawtooth";
    oscillator.frequency.setValueAtTime(46, now);
    oscillator.frequency.exponentialRampToValueAtTime(88, now + 0.28);
    oscillator.frequency.exponentialRampToValueAtTime(62, now + 0.52);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(now);
    oscillator.stop(now + 0.58);
  }

  private playEngineStop(): void {
    const context = this.context;
    const master = this.masterGain;

    if (!context || !master) {
      return;
    }

    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(70, now);
    oscillator.frequency.exponentialRampToValueAtTime(34, now + 0.22);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(now);
    oscillator.stop(now + 0.25);
  }

  private playSwitchClick(): void {
    const context = this.context;
    const master = this.masterGain;

    if (!context || !master) {
      return;
    }

    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "square";
    oscillator.frequency.value = 620;
    gain.gain.setValueAtTime(0.028, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(now);
    oscillator.stop(now + 0.05);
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

function createNoiseBuffer(context: AudioContext, durationSeconds: number, fadeOut: boolean): AudioBuffer {
  const sampleCount = Math.floor(context.sampleRate * durationSeconds);
  const buffer = context.createBuffer(1, sampleCount, context.sampleRate);
  const data = buffer.getChannelData(0);

  for (let index = 0; index < sampleCount; index += 1) {
    const fade = fadeOut ? 1 - index / sampleCount : 1;
    data[index] = (Math.random() * 2 - 1) * fade;
  }

  return buffer;
}
