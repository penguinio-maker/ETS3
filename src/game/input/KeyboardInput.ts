import type { InputState } from "../simulation/types";
import { InputManager } from "./InputManager";

const activeKeys = new Set<string>();

export class KeyboardInput {
  private interactQueued = false;
  private resetQueued = false;
  private cameraQueued = false;
  private leftIndicatorQueued = false;
  private rightIndicatorQueued = false;
  private hazardLightsQueued = false;
  private enabled = true;
  private steeringSensitivity = 1;

  public constructor(private readonly inputManager: InputManager) {}

  public connect(): void {
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleBlur);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
  }

  public getState(): InputState {
    if (!this.enabled) {
      this.interactQueued = false;
      this.resetQueued = false;
      this.cameraQueued = false;
      this.leftIndicatorQueued = false;
      this.rightIndicatorQueued = false;
      this.hazardLightsQueued = false;
      return {
        throttle: 0,
        brake: 0,
        steering: 0,
        interact: false,
        reset: false,
        camera: false,
        leftIndicator: false,
        rightIndicator: false,
        hazardLights: false,
      };
    }

    const throttlePressed = this.isPressed("accelerate");
    const brakePressed = this.isPressed("brake");

    return {
      throttle: throttlePressed && !brakePressed ? 1 : 0,
      brake: brakePressed ? 1 : 0,
      steering:
        (Number(this.isPressed("steerLeft")) -
          Number(this.isPressed("steerRight"))) * this.steeringSensitivity,
      interact: this.consumeInteract(),
      reset: this.consumeReset(),
      camera: this.consumeCamera(),
      leftIndicator: this.consumeLeftIndicator(),
      rightIndicator: this.consumeRightIndicator(),
      hazardLights: this.consumeHazardLights(),
    };
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;

    if (!enabled) {
      activeKeys.clear();
      this.interactQueued = false;
      this.resetQueued = false;
      this.cameraQueued = false;
      this.leftIndicatorQueued = false;
      this.rightIndicatorQueued = false;
      this.hazardLightsQueued = false;
    }
  }

  public setSteeringSensitivity(value: number): void {
    this.steeringSensitivity = Math.min(Math.max(value, 0.5), 1.5);
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (this.inputManager.isManagedKey(event.code)) {
      event.preventDefault();
    }

    if (!this.enabled) {
      return;
    }

    if (!event.repeat && this.inputManager.isActionEvent("interact", event)) {
      this.interactQueued = true;
    }

    if (!event.repeat && this.inputManager.isActionEvent("reset", event)) {
      this.resetQueued = true;
    }

    if (!event.repeat && this.inputManager.isActionEvent("camera", event)) {
      this.cameraQueued = true;
    }

    if (!event.repeat && this.inputManager.isActionEvent("leftIndicator", event)) {
      this.leftIndicatorQueued = true;
    }

    if (!event.repeat && this.inputManager.isActionEvent("rightIndicator", event)) {
      this.rightIndicatorQueued = true;
    }

    if (!event.repeat && this.inputManager.isActionEvent("hazardLights", event)) {
      this.hazardLightsQueued = true;
    }

    activeKeys.add(event.code);
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    activeKeys.delete(event.code);
  };

  private readonly handleBlur = (): void => {
    activeKeys.clear();
  };

  private readonly handleVisibilityChange = (): void => {
    if (document.hidden) {
      activeKeys.clear();
    }
  };

  private isPressed(action: Parameters<InputManager["isPressed"]>[0]): boolean {
    return this.inputManager.isPressed(action, activeKeys);
  }

  private consumeInteract(): boolean {
    const wasQueued = this.interactQueued;
    this.interactQueued = false;
    return wasQueued;
  }

  private consumeReset(): boolean {
    const wasQueued = this.resetQueued;
    this.resetQueued = false;
    return wasQueued;
  }

  private consumeCamera(): boolean {
    const wasQueued = this.cameraQueued;
    this.cameraQueued = false;
    return wasQueued;
  }

  private consumeLeftIndicator(): boolean {
    const wasQueued = this.leftIndicatorQueued;
    this.leftIndicatorQueued = false;
    return wasQueued;
  }

  private consumeRightIndicator(): boolean {
    const wasQueued = this.rightIndicatorQueued;
    this.rightIndicatorQueued = false;
    return wasQueued;
  }

  private consumeHazardLights(): boolean {
    const wasQueued = this.hazardLightsQueued;
    this.hazardLightsQueued = false;
    return wasQueued;
  }
}
