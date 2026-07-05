import type { GameState } from "../game/simulation/types";
import type { CameraMode, GraphicsQuality } from "../render/app/GameRenderer";

export type UiScale = "small" | "normal" | "large";

export type GameSettings = {
  graphicsQuality: GraphicsQuality;
  cameraShake: boolean;
  soundVolume: number;
  engineSound: boolean;
  showFps: boolean;
  uiScale: UiScale;
  cameraMode: CameraMode;
};

type MenuMode = "main" | "pause" | "settings" | "controls" | "hidden";

type MenuCallbacks = {
  onStart: () => void;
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
};

export class GameMenu {
  private readonly root: HTMLElement;
  private readonly panel: HTMLElement;
  private readonly titleValue: HTMLElement;
  private readonly body: HTMLElement;
  private readonly deliveryText: HTMLElement;
  private readonly fpsCounter: HTMLElement;
  private readonly callbacks: MenuCallbacks;
  private settings: GameSettings;
  private mode: MenuMode = "main";
  private lastModeBeforeSettings: MenuMode = "main";
  private frameCount = 0;
  private fpsElapsed = 0;
  private hasStarted = localStorage.getItem(hasStartedKey) === "true";

  public constructor(root: HTMLElement, callbacks: MenuCallbacks) {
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
        <button type="button" data-action="start">Start Game</button>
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

  public update(gameState: GameState, deltaSeconds: number): void {
    this.deliveryText.textContent = getDeliveryDescription(gameState);
    this.updateFps(deltaSeconds);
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
      </div>
      <div class="menu-actions compact">
        <button type="button" data-action="back">Back</button>
      </div>
    `;
    this.bindSettings();
    this.bindButtons();
  }

  private showControls(): void {
    this.lastModeBeforeSettings = this.mode === "settings" || this.mode === "controls" ? this.lastModeBeforeSettings : this.mode;
    this.setMode("controls");
    this.titleValue.textContent = "Controls";
    this.body.innerHTML = `
      <div class="controls-list">
        <div><span>W / S</span><strong>Gas / reverse</strong></div>
        <div><span>A / D</span><strong>Steer</strong></div>
        <div><span>E</span><strong>Action</strong></div>
        <div><span>R</span><strong>Reset</strong></div>
        <div><span>C</span><strong>Camera</strong></div>
        <div><span>Esc</span><strong>Pause</strong></div>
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

  private startGame(): void {
    this.hasStarted = true;
    localStorage.setItem(hasStartedKey, "true");
    this.hide();
    this.callbacks.onStart();
  }

  private bindButtons(): void {
    this.body.querySelectorAll<HTMLButtonElement>("button[data-action]").forEach((button) => {
      button.addEventListener("click", () => {
        const action = button.dataset.action;

        if (action === "start" || action === "continue") {
          this.startGame();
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
        const value = input instanceof HTMLInputElement && input.type === "checkbox"
          ? input.checked
          : input instanceof HTMLInputElement && input.type === "range"
            ? Number(input.value)
            : input.value;

        this.settings = { ...this.settings, [key]: value };
        saveSettings(this.settings);
        this.callbacks.onSettingsChange(this.settings);
      });
    });
  }

  private connectKeyboard(): void {
    window.addEventListener("keydown", (event) => {
      if (event.code !== "Escape") {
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

  private updateFps(deltaSeconds: number): void {
    this.fpsCounter.toggleAttribute("hidden", !this.settings.showFps);

    if (!this.settings.showFps) {
      return;
    }

    this.frameCount += 1;
    this.fpsElapsed += deltaSeconds;

    if (this.fpsElapsed >= 0.5) {
      this.fpsCounter.textContent = `FPS ${Math.round(this.frameCount / this.fpsElapsed)}`;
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
  };
}

function isGraphicsQuality(value: unknown): value is GameSettings["graphicsQuality"] {
  return value === "low" || value === "medium" || value === "high";
}

function isUiScale(value: unknown): value is UiScale {
  return value === "small" || value === "normal" || value === "large";
}

function isCameraMode(value: unknown): value is CameraMode {
  return value === "chase" || value === "close" || value === "parking";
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
        ${options.map((option) => `<option value="${option}" ${option === value ? "selected" : ""}>${capitalize(option)}</option>`).join("")}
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

function rangeControl(key: keyof GameSettings, label: string, value: number): string {
  return `
    <label class="setting-row">
      <span>${label}</span>
      <input type="range" min="0" max="100" step="1" value="${value}" data-setting="${key}" />
    </label>
  `;
}

function getDeliveryDescription(gameState: GameState): string {
  if (gameState.mission.phase === "pickup") {
    return "Current job: leave the depot, reach trailer pickup, attach the cargo trailer.";
  }

  if (gameState.mission.phase === "hauling") {
    return "Current job: haul the trailer to the delivery bay and align with the parking frame.";
  }

  return "Delivery complete. Start a new job or review your result.";
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function requireElement(root: HTMLElement, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);

  if (!element) {
    throw new Error(`Menu element ${selector} was not found.`);
  }

  return element;
}
