import { DELIVERY_JOBS } from "../game/simulation/TruckSimulation";
import { formatKeyCode, InputManager, type InputAction } from "../game/input/InputManager";
import type { DeliveryJob, GameState, WeatherMode } from "../game/simulation/types";
import type { CameraMode, GraphicsQuality, PerformanceStats } from "../render/app/GameRenderer";

export type UiScale = "small" | "normal" | "large";

export type GameSettings = {
  graphicsQuality: GraphicsQuality;
  cameraShake: boolean;
  soundVolume: number;
  engineSound: boolean;
  showFps: boolean;
  uiScale: UiScale;
  cameraMode: CameraMode;
  cameraSensitivity: number;
  cameraSmoothing: number;
  steeringSensitivity: number;
  transmissionMode: "automatic" | "manual";
  timeSpeed: number;
  timeOfDay: number;
  autoHeadlights: boolean;
  weatherMode: WeatherMode;
};

type MenuMode = "main" | "jobs" | "pause" | "settings" | "controls" | "hidden";

type MenuCallbacks = {
  onStart: (job: DeliveryJob) => void;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onSettingsChange: (settings: GameSettings) => void;
  onModeChange: (mode: MenuMode) => void;
};

const settingsKey = "ets3.settings.v1";
const hasStartedKey = "ets3.hasStarted";

const defaultSettings: GameSettings = {
  graphicsQuality: "high",
  cameraShake: true,
  soundVolume: 70,
  engineSound: true,
  showFps: false,
  uiScale: "normal",
  cameraMode: "chase",
  cameraSensitivity: 1,
  cameraSmoothing: 1,
  steeringSensitivity: 1,
  transmissionMode: "automatic",
  timeSpeed: 8,
  timeOfDay: 8.25,
  autoHeadlights: true,
  weatherMode: "clear",
};

const rebindableActions: InputAction[] = [
  "leftIndicator",
  "rightIndicator",
  "hazardLights",
  "lightToggle",
  "weatherToggle",
  "camera",
  "reset",
  "interact",
  "engineToggle",
  "parkingBrake",
  "repair",
  "pause",
];

const actionLabels: Record<InputAction, string> = {
  accelerate: "Accelerate",
  brake: "Brake / Reverse",
  steerLeft: "Steer Left",
  steerRight: "Steer Right",
  interact: "Interaction",
  reset: "Reset Vehicle",
  camera: "Camera Switch",
  leftIndicator: "Left Indicator",
  rightIndicator: "Right Indicator",
  hazardLights: "Hazard Lights",
  lightToggle: "Light Mode",
  weatherToggle: "Weather Toggle",
  engineToggle: "Engine Start/Stop",
  parkingBrake: "Parking Brake",
  repair: "Repair Vehicle",
  pause: "Pause",
};

export class GameMenu {
  private readonly root: HTMLElement;
  private readonly panel: HTMLElement;
  private readonly titleValue: HTMLElement;
  private readonly body: HTMLElement;
  private readonly deliveryText: HTMLElement;
  private readonly fpsCounter: HTMLElement;
  private readonly inputManager: InputManager;
  private readonly callbacks: MenuCallbacks;
  private settings: GameSettings;
  private mode: MenuMode = "main";
  private lastModeBeforeSettings: MenuMode = "main";
  private listeningForAction: InputAction | null = null;
  private frameCount = 0;
  private fpsElapsed = 0;
  private hasStarted = localStorage.getItem(hasStartedKey) === "true";

  public constructor(root: HTMLElement, inputManager: InputManager, callbacks: MenuCallbacks) {
    this.root = document.createElement("div");
    this.root.className = "game-menu";
    this.root.innerHTML = `
      <div class="menu-shell">
        <div class="menu-brand">
          <div class="menu-eyebrow">Industrial Logistics MVP</div>
          <h1 data-menu-title>Euro Haul</h1>
          <p data-delivery-text>Pickup a trailer and deliver it through the logistics zone.</p>
        </div>
        <div class="menu-panel" data-menu-panel></div>
      </div>
      <div class="fps-counter" data-fps hidden>FPS 0</div>
    `;
    root.appendChild(this.root);

    this.inputManager = inputManager;
    this.callbacks = callbacks;
    this.titleValue = requireElement(this.root, "[data-menu-title]");
    this.deliveryText = requireElement(this.root, "[data-delivery-text]");
    this.panel = requireElement(this.root, "[data-menu-panel]");
    this.body = this.panel;
    this.fpsCounter = requireElement(this.root, "[data-fps]");
    this.settings = loadSettings();
    this.connectKeyboard();
    this.showMain();
  }

  public getSettings(): GameSettings {
    return this.settings;
  }

  public setCameraMode(cameraMode: CameraMode): void {
    this.settings = { ...this.settings, cameraMode };
    saveSettings(this.settings);
  }

  public isBlockingGameplay(): boolean {
    return this.mode !== "hidden";
  }

  public showMain(): void {
    this.setMode("main");
    this.titleValue.textContent = "Euro Haul";
    this.body.innerHTML = `
      <div class="menu-actions">
        ${this.hasStarted ? `<button type="button" data-action="continue">Continue</button>` : ""}
        <button type="button" data-action="jobs">Start Game</button>
        <button type="button" data-action="settings">Settings</button>
        <button type="button" data-action="controls">Controls</button>
      </div>
    `;
    this.bindButtons();
  }

  public showPause(): void {
    this.setMode("pause");
    this.titleValue.textContent = "Paused";
    this.body.innerHTML = `
      <div class="menu-actions">
        <button type="button" data-action="resume">Resume</button>
        <button type="button" data-action="restart">Restart Delivery</button>
        <button type="button" data-action="settings">Settings</button>
        <button type="button" data-action="main-menu">Main Menu</button>
      </div>
    `;
    this.bindButtons();
  }

  public update(gameState: GameState, deltaSeconds: number, performanceStats: PerformanceStats): void {
    this.deliveryText.textContent = getDeliveryDescription(gameState);
    this.updateFps(deltaSeconds, performanceStats);
  }

  private showJobs(): void {
    this.setMode("jobs");
    this.titleValue.textContent = "Job Market";
    this.body.innerHTML = `
      <div class="job-list">
        ${DELIVERY_JOBS.map((job) => jobCard(job)).join("")}
      </div>
      <div class="menu-actions compact">
        <button type="button" data-action="back">Back</button>
      </div>
    `;
    this.bindButtons();
  }

  private showSettings(): void {
    this.lastModeBeforeSettings = this.mode === "settings" || this.mode === "controls" ? this.lastModeBeforeSettings : this.mode;
    this.setMode("settings");
    this.titleValue.textContent = "Settings";
    this.body.innerHTML = `
      <div class="settings-list">
        ${selectControl("graphicsQuality", "Graphics Quality", this.settings.graphicsQuality, ["low", "medium", "high"])}
        ${toggleControl("cameraShake", "Camera Shake", this.settings.cameraShake)}
        ${rangeControl("soundVolume", "Sound Volume", this.settings.soundVolume)}
        ${toggleControl("engineSound", "Engine Sound", this.settings.engineSound)}
        ${toggleControl("showFps", "Show FPS", this.settings.showFps)}
        ${selectControl("uiScale", "UI Scale", this.settings.uiScale, ["small", "normal", "large"])}
        <div class="settings-section-title">Gameplay</div>
        ${rangeControl("cameraSensitivity", "Camera Sensitivity", Math.round(this.settings.cameraSensitivity * 100), 50, 150)}
        ${rangeControl("cameraSmoothing", "Camera Smoothing", Math.round(this.settings.cameraSmoothing * 100), 50, 150)}
        ${rangeControl("steeringSensitivity", "Steering Sensitivity", Math.round(this.settings.steeringSensitivity * 100), 50, 150)}
        ${selectControl("transmissionMode", "Transmission Mode", this.settings.transmissionMode, ["automatic", "manual"])}
        ${rangeControl("timeSpeed", "Time Speed", this.settings.timeSpeed, 0, 30)}
        ${rangeControl("timeOfDay", "Set Time", Math.round(this.settings.timeOfDay * 4), 0, 95)}
        ${toggleControl("autoHeadlights", "Auto Headlights", this.settings.autoHeadlights)}
        ${selectControl("weatherMode", "Weather", this.settings.weatherMode, ["clear", "fog", "rain"])}
        <div class="settings-section-title">Controls</div>
        ${this.keybindRows()}
        ${this.keybindConflictText()}
      </div>
      <div class="menu-actions compact">
        <button type="button" data-action="restore-defaults">Restore Defaults</button>
        <button type="button" data-action="back">Back</button>
      </div>
    `;
    this.bindSettings();
    this.bindKeybinds();
    this.bindButtons();
  }

  private showControls(): void {
    this.lastModeBeforeSettings = this.mode === "settings" || this.mode === "controls" ? this.lastModeBeforeSettings : this.mode;
    this.setMode("controls");
    this.titleValue.textContent = "Controls";
    this.body.innerHTML = `
      <div class="controls-list">
        ${controlHelpRow("accelerate", "Gas", this.inputManager)}
        ${controlHelpRow("brake", "Brake / reverse", this.inputManager)}
        ${controlHelpRow("steerLeft", "Steer left", this.inputManager)}
        ${controlHelpRow("steerRight", "Steer right", this.inputManager)}
        ${controlHelpRow("interact", "Action", this.inputManager)}
        ${controlHelpRow("reset", "Reset", this.inputManager)}
        ${controlHelpRow("camera", "Camera", this.inputManager)}
        ${controlHelpRow("engineToggle", "Engine start / stop", this.inputManager)}
        ${controlHelpRow("parkingBrake", "Parking brake", this.inputManager)}
        ${controlHelpRow("leftIndicator", "Left indicator", this.inputManager)}
        ${controlHelpRow("hazardLights", "Hazard", this.inputManager)}
        ${controlHelpRow("rightIndicator", "Right indicator", this.inputManager)}
        ${controlHelpRow("lightToggle", "Lights", this.inputManager)}
        ${controlHelpRow("weatherToggle", "Weather", this.inputManager)}
        ${controlHelpRow("pause", "Pause", this.inputManager)}
      </div>
      <div class="menu-actions compact">
        <button type="button" data-action="back">Back</button>
      </div>
    `;
    this.bindButtons();
  }

  private hide(): void {
    this.setMode("hidden");
    this.root.hidden = true;
  }

  private startGame(job: DeliveryJob): void {
    this.hasStarted = true;
    localStorage.setItem(hasStartedKey, "true");
    this.hide();
    this.callbacks.onStart(job);
  }

  private bindButtons(): void {
    this.body.querySelectorAll<HTMLButtonElement>("button[data-action]").forEach((button) => {
      button.addEventListener("click", () => {
        const action = button.dataset.action;

        if (action === "continue") {
          this.hide();
          this.callbacks.onResume();
        } else if (action === "jobs") {
          this.showJobs();
        } else if (action === "start") {
          const job = DELIVERY_JOBS.find((candidate) => candidate.id === button.dataset.jobId) ?? DELIVERY_JOBS[0];
          this.startGame(job);
        } else if (action === "resume") {
          this.hide();
          this.callbacks.onResume();
        } else if (action === "restart") {
          this.hide();
          this.callbacks.onRestart();
        } else if (action === "settings") {
          this.showSettings();
        } else if (action === "controls") {
          this.showControls();
        } else if (action === "main-menu") {
          this.callbacks.onMainMenu();
          this.showMain();
        } else if (action === "restore-defaults") {
          this.settings = { ...defaultSettings };
          saveSettings(this.settings);
          this.inputManager.restoreDefaults();
          this.callbacks.onSettingsChange(this.settings);
          this.showSettings();
        } else if (action === "back") {
          this.lastModeBeforeSettings === "pause" ? this.showPause() : this.showMain();
        }
      });
    });
  }

  private bindSettings(): void {
    this.body.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[data-setting]").forEach((input) => {
      input.addEventListener("input", () => {
        const key = input.dataset.setting as keyof GameSettings;
        let value: string | number | boolean = input instanceof HTMLInputElement && input.type === "checkbox"
          ? input.checked
          : input instanceof HTMLInputElement && input.type === "range"
            ? Number(input.value)
            : input.value;
        if (key === "cameraSensitivity" || key === "cameraSmoothing" || key === "steeringSensitivity") {
          value = Number(value) / 100;
        }
        if (key === "timeOfDay") {
          value = Number(value) / 4;
        }

        this.settings = { ...this.settings, [key]: value };
        saveSettings(this.settings);
        this.callbacks.onSettingsChange(this.settings);
      });
    });
  }

  private bindKeybinds(): void {
    this.body.querySelectorAll<HTMLButtonElement>("button[data-keybind-action]").forEach((button) => {
      button.addEventListener("click", () => {
        this.listeningForAction = button.dataset.keybindAction as InputAction;
        button.textContent = "Press key...";
      });
    });
  }

  private keybindRows(): string {
    const bindings = this.inputManager.getBindings();
    const conflicts = this.inputManager.getConflicts();

    return rebindableActions.map((action) => `
      <div class="keybind-row" data-conflict="${Boolean(conflicts[action])}">
        <span>${actionLabels[action]}</span>
        <button type="button" data-keybind-action="${action}">
          ${formatKeyCode(bindings[action])}
        </button>
      </div>
    `).join("");
  }

  private keybindConflictText(): string {
    if (!this.inputManager.hasConflicts()) {
      return "";
    }

    return `<div class="settings-warning">Key conflict detected. Rebind one of the highlighted actions.</div>`;
  }

  private connectKeyboard(): void {
    window.addEventListener("keydown", (event) => {
      if (this.listeningForAction) {
        event.preventDefault();
        this.inputManager.setBinding(this.listeningForAction, event.code);
        this.listeningForAction = null;
        this.showSettings();
        return;
      }

      if (!this.inputManager.isActionEvent("pause", event)) {
        return;
      }

      event.preventDefault();

      if (this.mode === "hidden") {
        this.root.hidden = false;
        this.showPause();
      } else if (this.mode === "pause") {
        this.hide();
        this.callbacks.onResume();
      } else if (this.mode === "settings" || this.mode === "controls") {
        this.lastModeBeforeSettings === "pause" ? this.showPause() : this.showMain();
      }
    });
  }

  private setMode(mode: MenuMode): void {
    this.mode = mode;
    this.root.hidden = mode === "hidden";
    this.root.dataset.mode = mode;
    this.callbacks.onModeChange(mode);
  }

  private updateFps(deltaSeconds: number, performanceStats: PerformanceStats): void {
    this.fpsCounter.toggleAttribute("hidden", !this.settings.showFps);

    if (!this.settings.showFps) {
      return;
    }

    this.frameCount += 1;
    this.fpsElapsed += deltaSeconds;

    if (this.fpsElapsed >= 0.5) {
      this.fpsCounter.textContent =
        `FPS ${Math.round(this.frameCount / this.fpsElapsed)} | marks ${performanceStats.activeTireMarks} | particles ${performanceStats.activeParticles} | lights ${performanceStats.activeLights}`;
      this.frameCount = 0;
      this.fpsElapsed = 0;
    }
  }
}

function loadSettings(): GameSettings {
  const raw = localStorage.getItem(settingsKey);

  if (!raw) {
    return defaultSettings;
  }

  try {
    return normalizeSettings(JSON.parse(raw) as Partial<GameSettings>);
  } catch {
    return defaultSettings;
  }
}

function normalizeSettings(value: Partial<GameSettings>): GameSettings {
  return {
    graphicsQuality: isGraphicsQuality(value.graphicsQuality) ? value.graphicsQuality : defaultSettings.graphicsQuality,
    cameraShake: typeof value.cameraShake === "boolean" ? value.cameraShake : defaultSettings.cameraShake,
    soundVolume: clampNumber(value.soundVolume, 0, 100, defaultSettings.soundVolume),
    engineSound: typeof value.engineSound === "boolean" ? value.engineSound : defaultSettings.engineSound,
    showFps: typeof value.showFps === "boolean" ? value.showFps : defaultSettings.showFps,
    uiScale: isUiScale(value.uiScale) ? value.uiScale : defaultSettings.uiScale,
    cameraMode: isCameraMode(value.cameraMode) ? value.cameraMode : defaultSettings.cameraMode,
    cameraSensitivity: clampNumber(value.cameraSensitivity, 0.5, 1.5, defaultSettings.cameraSensitivity),
    cameraSmoothing: clampNumber(value.cameraSmoothing, 0.5, 1.5, defaultSettings.cameraSmoothing),
    steeringSensitivity: clampNumber(value.steeringSensitivity, 0.5, 1.5, defaultSettings.steeringSensitivity),
    transmissionMode: value.transmissionMode === "manual" ? "manual" : defaultSettings.transmissionMode,
    timeSpeed: clampNumber(value.timeSpeed, 0, 30, defaultSettings.timeSpeed),
    timeOfDay: clampNumber(value.timeOfDay, 0, 23.75, defaultSettings.timeOfDay),
    autoHeadlights: typeof value.autoHeadlights === "boolean" ? value.autoHeadlights : defaultSettings.autoHeadlights,
    weatherMode: isWeatherMode(value.weatherMode) ? value.weatherMode : defaultSettings.weatherMode,
  };
}

function isGraphicsQuality(value: unknown): value is GameSettings["graphicsQuality"] {
  return value === "low" || value === "medium" || value === "high";
}

function isUiScale(value: unknown): value is UiScale {
  return value === "small" || value === "normal" || value === "large";
}

function isCameraMode(value: unknown): value is CameraMode {
  return value === "chase" || value === "close" || value === "parking" || value === "free";
}

function isWeatherMode(value: unknown): value is WeatherMode {
  return value === "clear" || value === "fog" || value === "rain";
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(Math.max(value, min), max)
    : fallback;
}

function saveSettings(settings: GameSettings): void {
  localStorage.setItem(settingsKey, JSON.stringify(settings));
}

function selectControl(key: keyof GameSettings, label: string, value: string, options: string[]): string {
  return `
    <label class="setting-row">
      <span>${label}</span>
      <select data-setting="${key}">
        ${options.map((option) => `<option value="${option}" ${option === value ? "selected" : ""}>${formatOption(option)}</option>`).join("")}
      </select>
    </label>
  `;
}

function toggleControl(key: keyof GameSettings, label: string, value: boolean): string {
  return `
    <label class="setting-row">
      <span>${label}</span>
      <input type="checkbox" data-setting="${key}" ${value ? "checked" : ""} />
    </label>
  `;
}

function rangeControl(key: keyof GameSettings, label: string, value: number, min = 0, max = 100): string {
  return `
    <label class="setting-row">
      <span>${label}</span>
      <input type="range" min="${min}" max="${max}" step="1" value="${value}" data-setting="${key}" />
    </label>
  `;
}

function controlHelpRow(action: InputAction, label: string, inputManager: InputManager): string {
  return `<div><span>${formatKeyCode(inputManager.getBinding(action))}</span><strong>${label}</strong></div>`;
}

function getDeliveryDescription(gameState: GameState): string {
  const job = gameState.mission.job;

  if (gameState.mission.phase === "pickup") {
    return `Current job: ${job.title}. Pickup ${job.cargo}. Pays EUR ${job.reward}.`;
  }

  if (gameState.mission.phase === "hauling") {
    return `Hauling ${job.cargo}. Align with the delivery bay to earn EUR ${job.reward}.`;
  }

  return `${job.title} complete. Start a new job or review your result.`;
}

function jobCard(job: DeliveryJob): string {
  return `
    <button class="job-card" type="button" data-action="start" data-job-id="${job.id}">
      <span>
        <strong>${job.title}</strong>
        <small>${job.cargo}</small>
      </span>
      <span>
        <em>${job.distanceMeters} m</em>
        <b>EUR ${job.reward}</b>
      </span>
      <i>${job.difficulty}</i>
    </button>
  `;
}

function formatOption(value: string): string {
  if (value === "manual") {
    return "Manual (Coming Soon)";
  }

  if (value === "automatic") {
    return "Automatic";
  }

  return value.charAt(0).toUpperCase() + value.slice(1);
}

function requireElement(root: HTMLElement, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);

  if (!element) {
    throw new Error(`Menu element ${selector} was not found.`);
  }

  return element;
}
