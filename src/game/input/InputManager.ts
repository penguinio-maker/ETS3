export const inputActions = [
  "accelerate",
  "brake",
  "steerLeft",
  "steerRight",
  "interact",
  "reset",
  "camera",
  "leftIndicator",
  "rightIndicator",
  "hazardLights",
  "pause",
] as const;

export type InputAction = (typeof inputActions)[number];

export type KeyBindings = Record<InputAction, string>;

export const defaultKeyBindings: KeyBindings = {
  accelerate: "KeyW",
  brake: "KeyS",
  steerLeft: "KeyA",
  steerRight: "KeyD",
  interact: "KeyE",
  reset: "KeyR",
  camera: "KeyC",
  leftIndicator: "KeyZ",
  rightIndicator: "KeyV",
  hazardLights: "KeyX",
  pause: "Escape",
};

const bindingsKey = "ets3.keybindings.v1";

export class InputManager {
  private bindings: KeyBindings = loadBindings();

  public getBindings(): KeyBindings {
    return { ...this.bindings };
  }

  public getBinding(action: InputAction): string {
    return this.bindings[action];
  }

  public setBinding(action: InputAction, code: string): void {
    this.bindings = { ...this.bindings, [action]: code };
    saveBindings(this.bindings);
  }

  public restoreDefaults(): void {
    this.bindings = { ...defaultKeyBindings };
    saveBindings(this.bindings);
  }

  public isPressed(action: InputAction, activeKeys: ReadonlySet<string>): boolean {
    return activeKeys.has(this.bindings[action]);
  }

  public isActionEvent(action: InputAction, event: KeyboardEvent): boolean {
    return event.code === this.bindings[action];
  }

  public isManagedKey(code: string): boolean {
    return Object.values(this.bindings).includes(code);
  }

  public getConflicts(): Partial<Record<InputAction, InputAction[]>> {
    const conflicts: Partial<Record<InputAction, InputAction[]>> = {};

    for (const action of inputActions) {
      const duplicateActions = inputActions.filter(
        (candidate) => candidate !== action && this.bindings[candidate] === this.bindings[action],
      );

      if (duplicateActions.length > 0) {
        conflicts[action] = duplicateActions;
      }
    }

    return conflicts;
  }

  public hasConflicts(): boolean {
    return Object.keys(this.getConflicts()).length > 0;
  }
}

export function formatKeyCode(code: string): string {
  if (code === "Escape") {
    return "Esc";
  }

  if (code.startsWith("Key")) {
    return code.slice(3);
  }

  if (code.startsWith("Digit")) {
    return code.slice(5);
  }

  if (code.startsWith("Arrow")) {
    return code.replace("Arrow", "");
  }

  return code.replace("Left", " Left").replace("Right", " Right");
}

function loadBindings(): KeyBindings {
  const raw = localStorage.getItem(bindingsKey);

  if (!raw) {
    return { ...defaultKeyBindings };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<KeyBindings>;
    return normalizeBindings(parsed);
  } catch {
    return { ...defaultKeyBindings };
  }
}

function normalizeBindings(value: Partial<KeyBindings>): KeyBindings {
  return inputActions.reduce((bindings, action) => {
    bindings[action] = typeof value[action] === "string" && value[action]
      ? value[action]
      : defaultKeyBindings[action];
    return bindings;
  }, {} as KeyBindings);
}

function saveBindings(bindings: KeyBindings): void {
  localStorage.setItem(bindingsKey, JSON.stringify(bindings));
}
