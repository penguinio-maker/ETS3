import type { InputState } from "../simulation/types";

const activeKeys = new Set<string>();

const keyBindings: Record<string, readonly string[]> = {
  accelerate: ["KeyW", "ArrowUp"],
  brake: ["KeyS", "ArrowDown"],
  steerLeft: ["KeyA", "ArrowLeft"],
  steerRight: ["KeyD", "ArrowRight"],
  interact: ["KeyE"],
  reset: ["KeyR"],
  camera: ["KeyC"],
};

export class KeyboardInput {
  private interactQueued = false;
  private resetQueued = false;
  private cameraQueued = false;
  private enabled = true;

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
      return {
        throttle: 0,
        brake: 0,
        steering: 0,
        interact: false,
        reset: false,
        camera: false,
      };
    }

    return {
      throttle: this.isPressed(keyBindings.accelerate) ? 1 : 0,
      brake: this.isPressed(keyBindings.brake) ? 1 : 0,
      steering:
        Number(this.isPressed(keyBindings.steerLeft)) -
        Number(this.isPressed(keyBindings.steerRight)),
      interact: this.consumeInteract(),
      reset: this.consumeReset(),
      camera: this.consumeCamera(),
    };
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;

    if (!enabled) {
      activeKeys.clear();
      this.interactQueued = false;
      this.resetQueued = false;
      this.cameraQueued = false;
    }
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (isGameKey(event.code)) {
      event.preventDefault();
    }

    if (!this.enabled) {
      return;
    }

    if (!event.repeat && keyBindings.interact.includes(event.code)) {
      this.interactQueued = true;
    }

    if (!event.repeat && keyBindings.reset.includes(event.code)) {
      this.resetQueued = true;
    }

    if (!event.repeat && keyBindings.camera.includes(event.code)) {
      this.cameraQueued = true;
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

  private isPressed(keys: readonly string[]): boolean {
    return keys.some((key) => activeKeys.has(key));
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
}

function isGameKey(code: string): boolean {
  return Object.values(keyBindings).some((keys) => keys.includes(code));
}
