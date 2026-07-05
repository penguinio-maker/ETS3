import type { GameState } from "../game/simulation/types";
import type { CameraMode } from "../render/app/GameRenderer";

export class Hud {
  private readonly speedValue: HTMLElement;
  private readonly distanceValue: HTMLElement;
  private readonly gearValue: HTMLElement;
  private readonly objectiveValue: HTMLElement;
  private readonly cargoValue: HTMLElement;
  private readonly trailerAngleValue: HTMLElement;
  private readonly cameraValue: HTMLElement;
  private readonly messageValue: HTMLElement;
  private readonly navigatorTruck: HTMLElement;
  private readonly navigatorTrailer: HTMLElement;
  private readonly navigatorTarget: HTMLElement;
  private readonly navigatorProgress: HTMLElement;
  private readonly navigatorStep: HTMLElement;
  private readonly navigatorDistance: HTMLElement;
  private readonly assistPanel: HTMLElement;
  private readonly assistDistanceValue: HTMLElement;
  private readonly assistSpeedValue: HTMLElement;
  private readonly assistAngleValue: HTMLElement;
  private readonly resultOverlay: HTMLElement;
  private readonly resultTimeValue: HTMLElement;
  private readonly resultDistanceValue: HTMLElement;
  private readonly resultRewardValue: HTMLElement;
  private readonly resultBalanceValue: HTMLElement;

  public constructor(root: HTMLElement, onNewDelivery: () => void) {
    const hud = document.createElement("div");
    hud.className = "hud";
    hud.innerHTML = `
      <div class="objective-chip" data-objective>Drive to the logistics yard.</div>
      <div class="status-strip">
        <div class="stat">
          <div class="stat-label">Speed</div>
          <div class="stat-value" data-speed>0</div>
        </div>
        <div class="stat">
          <div class="stat-label">Gear</div>
          <div class="stat-value" data-gear>N</div>
        </div>
        <div class="stat">
          <div class="stat-label">Target</div>
          <div class="stat-value" data-distance>0.0</div>
        </div>
        <div class="stat">
          <div class="stat-label">Trailer</div>
          <div class="stat-value" data-cargo>Free</div>
        </div>
        <div class="stat">
          <div class="stat-label">Angle</div>
          <div class="stat-value" data-trailer-angle>0</div>
        </div>
        <div class="stat">
          <div class="stat-label">Camera</div>
          <div class="stat-value" data-camera>Chase</div>
        </div>
      </div>
      <div class="navigator">
        <div class="navigator-header">
          <span>Navigator</span>
          <strong data-nav-distance>0 m</strong>
        </div>
        <div class="navigator-map">
          <div class="navigator-road"></div>
          <div class="navigator-progress" data-nav-progress></div>
          <div class="navigator-node navigator-node-depot">D</div>
          <div class="navigator-node navigator-node-pickup">P</div>
          <div class="navigator-node navigator-node-delivery">✓</div>
          <div class="navigator-marker navigator-target" data-nav-target></div>
          <div class="navigator-marker navigator-truck" data-nav-truck></div>
          <div class="navigator-marker navigator-trailer" data-nav-trailer></div>
        </div>
        <div class="navigator-step" data-nav-step>Leave depot</div>
      </div>
      <div class="controls-hint" data-message>WASD or arrows. E interacts, R resets.</div>
      <div class="parking-assist" data-assist>
        <div class="assist-title">Parking Assist</div>
        <div class="assist-row"><span>Distance</span><strong data-assist-distance>too far</strong></div>
        <div class="assist-row"><span>Speed</span><strong data-assist-speed>slow down</strong></div>
        <div class="assist-row"><span>Angle</span><strong data-assist-angle>align</strong></div>
        <div class="assist-action">Press E to finish delivery</div>
      </div>
      <div class="result-overlay" data-result hidden>
        <div class="result-panel">
          <div class="result-kicker">Delivery Complete</div>
          <div class="result-grid">
            <div><span>Time</span><strong data-result-time>00:00</strong></div>
            <div><span>Distance</span><strong data-result-distance>0 m</strong></div>
            <div><span>Reward</span><strong data-result-reward>EUR 0</strong></div>
            <div><span>Balance</span><strong data-result-balance>EUR 0</strong></div>
          </div>
          <button class="result-button" type="button" data-new-delivery>New delivery</button>
        </div>
      </div>
    `;

    root.appendChild(hud);

    this.speedValue = requireElement(hud, "[data-speed]");
    this.gearValue = requireElement(hud, "[data-gear]");
    this.distanceValue = requireElement(hud, "[data-distance]");
    this.objectiveValue = requireElement(hud, "[data-objective]");
    this.cargoValue = requireElement(hud, "[data-cargo]");
    this.trailerAngleValue = requireElement(hud, "[data-trailer-angle]");
    this.cameraValue = requireElement(hud, "[data-camera]");
    this.messageValue = requireElement(hud, "[data-message]");
    this.navigatorTruck = requireElement(hud, "[data-nav-truck]");
    this.navigatorTrailer = requireElement(hud, "[data-nav-trailer]");
    this.navigatorTarget = requireElement(hud, "[data-nav-target]");
    this.navigatorProgress = requireElement(hud, "[data-nav-progress]");
    this.navigatorStep = requireElement(hud, "[data-nav-step]");
    this.navigatorDistance = requireElement(hud, "[data-nav-distance]");
    this.assistPanel = requireElement(hud, "[data-assist]");
    this.assistDistanceValue = requireElement(hud, "[data-assist-distance]");
    this.assistSpeedValue = requireElement(hud, "[data-assist-speed]");
    this.assistAngleValue = requireElement(hud, "[data-assist-angle]");
    this.resultOverlay = requireElement(hud, "[data-result]");
    this.resultTimeValue = requireElement(hud, "[data-result-time]");
    this.resultDistanceValue = requireElement(hud, "[data-result-distance]");
    this.resultRewardValue = requireElement(hud, "[data-result-reward]");
    this.resultBalanceValue = requireElement(hud, "[data-result-balance]");
    requireElement(hud, "[data-new-delivery]").addEventListener("click", onNewDelivery);
  }

  public update(gameState: GameState, cameraMode: CameraMode): void {
    const { truck, mission } = gameState;

    this.speedValue.textContent = Math.round(Math.abs(truck.speed) * 3.6).toString();
    this.gearValue.textContent = truck.speed > 0.4 ? "D" : truck.speed < -0.4 ? "R" : "N";
    this.distanceValue.textContent =
      mission.phase === "delivered" ? "Done" : `${Math.round(mission.distanceToTarget)} m`;
    this.objectiveValue.textContent = mission.objective;
    this.cargoValue.textContent = gameState.trailer.attached ? "Attached" : "Trailer free";
    this.trailerAngleValue.textContent = gameState.trailer.attached
      ? `${Math.round(gameState.trailer.angleToTruck)} deg`
      : "--";
    this.cameraValue.textContent = formatCameraMode(cameraMode);
    this.messageValue.textContent = mission.canInteract
      ? `${mission.message} E`
      : `${mission.message} WASD drive, S brake, R reset.`;
    this.assistPanel.toggleAttribute("hidden", !mission.parkingAssist.active || mission.phase === "delivered");
    this.assistDistanceValue.textContent =
      mission.parkingAssist.distance === "ok" ? "OK" : mission.parkingAssist.distance === "warning" ? "close" : "too far";
    this.assistSpeedValue.textContent = mission.parkingAssist.speed === "ok" ? "OK" : "slow down";
    this.assistAngleValue.textContent = mission.parkingAssist.angle === "ok" ? "OK" : "align";
    this.assistPanel.dataset.ready = String(mission.parkingAssist.ready);
    this.updateNavigator(gameState);
    this.updateResult(gameState);
  }

  public setUiScale(scale: "small" | "normal" | "large"): void {
    document.documentElement.dataset.uiScale = scale;
  }

  private updateResult(gameState: GameState): void {
    const result = gameState.mission.result;
    this.resultOverlay.toggleAttribute("hidden", !result);

    if (!result) {
      return;
    }

    this.resultTimeValue.textContent = formatTime(result.elapsedSeconds);
    this.resultDistanceValue.textContent = `${Math.round(result.distanceMeters)} m`;
    this.resultRewardValue.textContent = formatCurrency(result.reward);
    this.resultBalanceValue.textContent = formatCurrency(result.balance);
  }

  private updateNavigator(gameState: GameState): void {
    const truckProgress = worldZToRoutePercent(gameState.truck.position.z);
    const trailerProgress = worldZToRoutePercent(gameState.trailer.position.z);
    const targetZ = gameState.mission.phase === "pickup" ? gameState.trailer.position.z : deliveryZ;
    const targetProgress = worldZToRoutePercent(targetZ);
    const completedProgress = gameState.mission.phase === "delivered"
      ? 100
      : Math.min(truckProgress, targetProgress);

    this.navigatorTruck.style.top = `${100 - truckProgress}%`;
    this.navigatorTrailer.style.top = `${100 - trailerProgress}%`;
    this.navigatorTrailer.toggleAttribute("hidden", !gameState.trailer.attached);
    this.navigatorTarget.style.top = `${100 - targetProgress}%`;
    this.navigatorProgress.style.height = `${completedProgress}%`;
    this.navigatorStep.textContent = getNavigatorStep(gameState);
    this.navigatorDistance.textContent =
      gameState.mission.phase === "delivered" ? "Done" : `${Math.round(gameState.mission.distanceToTarget)} m`;
  }
}

const routeStartZ = -12;
const deliveryZ = 330;

function worldZToRoutePercent(z: number): number {
  return Math.max(0, Math.min(100, ((z - routeStartZ) / (deliveryZ - routeStartZ)) * 100));
}

function getNavigatorStep(gameState: GameState): string {
  if (gameState.mission.phase === "pickup") {
    return gameState.mission.canInteract ? "Stop and attach trailer" : "Continue to pickup";
  }

  if (gameState.mission.phase === "hauling") {
    return gameState.mission.parkingAssist.ready ? "Finish delivery" : "Continue to delivery";
  }

  return "Delivery complete";
}

function formatCameraMode(mode: CameraMode): string {
  return mode === "close" ? "Close" : mode === "parking" ? "Parking" : "Chase";
}

function requireElement(root: HTMLElement, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);

  if (!element) {
    throw new Error(`HUD element ${selector} was not found.`);
  }

  return element;
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes.toString().padStart(2, "0")}:${remainingSeconds.toString().padStart(2, "0")}`;
}

function formatCurrency(value: number): string {
  return `EUR ${value.toLocaleString("en-US")}`;
}
