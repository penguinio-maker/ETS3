import { Clock } from "three";
import { InputManager } from "./input/InputManager";
import { KeyboardInput } from "./input/KeyboardInput";
import { TruckSimulation } from "./simulation/TruckSimulation";
import { AudioEngine } from "../audio/AudioEngine";
import { GameRenderer } from "../render/app/GameRenderer";
import type { PerformanceStats } from "../render/app/GameRenderer";
import { DevDebugOverlay } from "../ui/DevDebugOverlay";
import { GameMenu, type GameSettings } from "../ui/GameMenu";
import { Hud } from "../ui/Hud";

const emptyPerformanceStats: PerformanceStats = {
  activeTireMarks: 0,
  activeParticles: 0,
  activeLights: 0,
};

export class Game {
  private readonly clock = new Clock();
  private readonly inputManager = new InputManager();
  private readonly input = new KeyboardInput(this.inputManager);
  private readonly simulation = new TruckSimulation();
  private readonly audio = new AudioEngine();
  private readonly renderer: GameRenderer;
  private readonly hud: Hud;
  private readonly menu: GameMenu;
  private readonly devDebugOverlay: DevDebugOverlay;
  private isGameplayActive = false;
  private lastAppliedTimeOfDay: number | null = null;

  public constructor(root: HTMLElement) {
    this.renderer = new GameRenderer(root);
    this.hud = new Hud(root, () => {
      this.simulation.startNewDelivery();
      this.renderer.clearEffects();
    });
    this.devDebugOverlay = new DevDebugOverlay(root);
    this.menu = new GameMenu(root, this.inputManager, {
      onStart: (job) => {
        this.simulation.startNewDelivery(job);
        this.renderer.clearEffects();
        this.isGameplayActive = true;
        this.input.setEnabled(true);
      },
      onResume: () => {
        this.isGameplayActive = true;
        this.input.setEnabled(true);
      },
      onRestart: () => {
        this.simulation.startNewDelivery();
        this.renderer.clearEffects();
        this.isGameplayActive = true;
        this.input.setEnabled(true);
      },
      onMainMenu: () => {
        this.isGameplayActive = false;
        this.input.setEnabled(false);
      },
      onSettingsChange: (settings) => {
        this.applySettings(settings);
      },
      onModeChange: (mode) => {
        const menuBlocksGameplay = mode !== "hidden";
        this.input.setEnabled(!menuBlocksGameplay && this.isGameplayActive);
      },
    });
    this.applySettings(this.menu.getSettings());
    this.input.setEnabled(false);
    window.addEventListener("keydown", this.handleDebugToggle);
  }

  public start(): void {
    this.input.connect();
    this.audio.connectUnlockEvents();

    this.renderer.setAnimationLoop(() => {
      const deltaSeconds = Math.min(this.clock.getDelta(), 0.05);
      if (this.isGameplayActive && !this.menu.isBlockingGameplay()) {
        const inputState = this.input.getState();

        if (inputState.camera) {
          this.menu.setCameraMode(this.renderer.cycleCameraMode());
        }

        if (inputState.reset) {
          this.renderer.clearEffects();
        }

        this.simulation.update(deltaSeconds, inputState);
      }

      const gameState = this.simulation.getState();
      const performanceStats = this.menu.getSettings().showFps || this.devDebugOverlay.isVisible()
        ? this.renderer.getPerformanceStats()
        : emptyPerformanceStats;

      this.renderer.render(gameState, deltaSeconds);
      this.hud.update(gameState, this.renderer.getCameraMode());
      this.menu.update(gameState, deltaSeconds, performanceStats);
      this.devDebugOverlay.update(gameState, performanceStats, deltaSeconds);

      if (this.isGameplayActive && !this.menu.isBlockingGameplay()) {
        this.audio.update(gameState);
      }
    });
  }

  private applySettings(settings: GameSettings): void {
    this.renderer.setGraphicsQuality(settings.graphicsQuality);
    this.renderer.setCameraShakeEnabled(settings.cameraShake);
    this.renderer.setCameraTuning(settings.cameraSensitivity, settings.cameraSmoothing);
    this.renderer.setCameraMode(settings.cameraMode);
    this.audio.setSettings(settings.soundVolume / 100, settings.engineSound);
    this.hud.setUiScale(settings.uiScale);
    this.input.setSteeringSensitivity(settings.steeringSensitivity);
    this.simulation.setTimeSpeed(settings.timeSpeed);
    this.simulation.setAutoHeadlightsEnabled(settings.autoHeadlights);
    this.simulation.setWeatherMode(settings.weatherMode);

    if (this.lastAppliedTimeOfDay !== settings.timeOfDay) {
      this.simulation.setGameTime(settings.timeOfDay);
      this.lastAppliedTimeOfDay = settings.timeOfDay;
    }
  }

  private readonly handleDebugToggle = (event: KeyboardEvent): void => {
    if (event.code !== "F3") {
      return;
    }

    event.preventDefault();
    this.devDebugOverlay.toggle();
  };
}
