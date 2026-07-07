import type { GameState } from "../game/simulation/types";
import type { CameraMode } from "../render/app/GameRenderer";

export class Hud {
  private readonly speedValue: HTMLElement;
  private readonly distanceValue: HTMLElement;
  private readonly gearValue: HTMLElement;
  private readonly rpmValue: HTMLElement;
  private readonly fuelValue: HTMLElement;
  private readonly engineStatusValue: HTMLElement;
  private readonly parkingBrakeValue: HTMLElement;
  private readonly timeValue: HTMLElement;
  private readonly lightsValue: HTMLElement;
  private readonly weatherValue: HTMLElement;
  private readonly objectiveValue: HTMLElement;
  private readonly cargoValue: HTMLElement;
  private readonly trailerAngleValue: HTMLElement;
  private readonly cameraValue: HTMLElement;
  private readonly messageValue: HTMLElement;
  private readonly feedbackValue: HTMLElement;
  private readonly damageEngineValue: HTMLElement;
  private readonly damageSteeringValue: HTMLElement;
  private readonly damageLightsValue: HTMLElement;
  private readonly damageTrailerValue: HTMLElement;
  private readonly leftIndicatorValue: HTMLElement;
  private readonly hazardIndicatorValue: HTMLElement;
  private readonly rightIndicatorValue: HTMLElement;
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
          <div class="stat-label">RPM</div>
          <div class="stat-value" data-rpm>650</div>
        </div>
        <div class="stat">
          <div class="stat-label">Damage</div>
          <div class="stat-value" data-fuel>100%</div>
        </div>
        <div class="stat">
          <div class="stat-label">Engine</div>
          <div class="stat-value" data-engine-status>OFF</div>
        </div>
        <div class="stat">
          <div class="stat-label">Brake</div>
          <div class="stat-value" data-parking-brake>ON</div>
        </div>
        <div class="stat">
          <div class="stat-label">Time</div>
          <div class="stat-value" data-time>08:15</div>
        </div>
        <div class="stat">
          <div class="stat-label">Lights</div>
          <div class="stat-value" data-lights>Auto</div>
        </div>
        <div class="stat">
          <div class="stat-label">Weather</div>
          <div class="stat-value" data-weather>Clear</div>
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
      <div class="light-indicators">
        <span data-light-left>&lt;</span>
        <span data-light-parking>P</span>
        <span data-light-low>Low</span>
        <span data-light-high>High</span>
        <span data-light-auto>Auto</span>
        <span data-light-hazard>hazard</span>
        <span data-light-right>&gt;</span>
      </div>
      <div class="feedback-chip" data-feedback hidden>Ready</div>
      <div class="damage-panel">
        <div class="damage-title">Truck</div>
        <div class="damage-row"><span>Engine</span><strong data-damage-engine>100%</strong></div>
        <div class="damage-row"><span>Steering</span><strong data-damage-steering>100%</strong></div>
        <div class="damage-row"><span>Lights</span><strong data-damage-lights>OK</strong></div>
        <div class="damage-row"><span>Trailer</span><strong data-damage-trailer>100%</strong></div>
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
          <div class="navigator-node navigator-node-delivery">OK</div>
          <div class="navigator-marker navigator-target" data-nav-target></div>
          <div class="navigator-marker navigator-truck" data-nav-truck></div>
          <div class="navigator-marker navigator-trailer" data-nav-trailer></div>
        </div>
        <div class="navigator-step" data-nav-step>Leave depot</div>
      </div>
      <div class="controls-hint" data-message>WASD or arrows. E interacts, R resets. Z left, X hazard, V right.</div>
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
    this.rpmValue = requireElement(hud, "[data-rpm]");
    this.fuelValue = requireElement(hud, "[data-fuel]");
    this.engineStatusValue = requireElement(hud, "[data-engine-status]");
    this.parkingBrakeValue = requireElement(hud, "[data-parking-brake]");
    this.timeValue = requireElement(hud, "[data-time]");
    this.lightsValue = requireElement(hud, "[data-lights]");
    this.weatherValue = requireElement(hud, "[data-weather]");
    this.distanceValue = requireElement(hud, "[data-distance]");
    this.objectiveValue = requireElement(hud, "[data-objective]");
    this.cargoValue = requireElement(hud, "[data-cargo]");
    this.trailerAngleValue = requireElement(hud, "[data-trailer-angle]");
    this.cameraValue = requireElement(hud, "[data-camera]");
    this.messageValue = requireElement(hud, "[data-message]");
    this.feedbackValue = requireElement(hud, "[data-feedback]");
    this.damageEngineValue = requireElement(hud, "[data-damage-engine]");
    this.damageSteeringValue = requireElement(hud, "[data-damage-steering]");
    this.damageLightsValue = requireElement(hud, "[data-damage-lights]");
    this.damageTrailerValue = requireElement(hud, "[data-damage-trailer]");
    this.leftIndicatorValue = requireElement(hud, "[data-light-left]");
    this.hazardIndicatorValue = requireElement(hud, "[data-light-hazard]");
    this.rightIndicatorValue = requireElement(hud, "[data-light-right]");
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
    this.gearValue.textContent = formatGear(truck.gear, truck.shifting);
    this.rpmValue.textContent = Math.round(truck.rpm).toString();
    this.fuelValue.textContent = `${Math.round(Math.max(0, 100 - truck.damage))}%`;
    this.engineStatusValue.textContent = formatEngineStatus(truck.engineOn, truck.engineStarting);
    this.parkingBrakeValue.textContent = truck.parkingBrakeOn ? "ON" : "OFF";
    this.timeValue.textContent = formatGameClock(gameState.gameTime);
    this.lightsValue.textContent = formatLights(gameState);
    this.weatherValue.textContent = formatWeather(gameState.weather.weatherMode);
    this.distanceValue.textContent =
      mission.phase === "delivered" ? "Done" : `${Math.round(mission.distanceToTarget)} m`;
    this.objectiveValue.textContent = mission.objective;
    this.cargoValue.textContent = gameState.trailer.attached ? "Attached" : "Trailer free";
    this.trailerAngleValue.textContent = gameState.trailer.attached
      ? `${Math.round(gameState.trailer.angleToTruck)} deg`
      : "--";
    this.cameraValue.textContent = formatCameraMode(cameraMode);
    this.messageValue.textContent = mission.canInteract
      ? mission.message
      : `${mission.message} I engine, Space parking brake, WASD drive, R reset.`;
    this.updateLightIndicators(gameState);
    this.updateDamagePanel(gameState);
    this.updateFeedback(gameState);
    this.assistPanel.toggleAttribute("hidden", !mission.parkingAssist.active || mission.phase === "delivered");
    this.assistDistanceValue.textContent =
      mission.parkingAssist.distance === "ok" ? "OK" : mission.parkingAssist.distance === "warning" ? "almost" : "too far";
    this.assistSpeedValue.textContent =
      mission.parkingAssist.speed === "ok" ? "OK" : mission.parkingAssist.speed === "warning" ? "creep" : "slow down";
    this.assistAngleValue.textContent =
      mission.parkingAssist.angle === "ok" ? "OK" : mission.parkingAssist.angle === "warning" ? "fine tune" : "align";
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

  private updateDamagePanel(gameState: GameState): void {
    const { damageState } = gameState.truck;
    const brokenLights = Object.values(gameState.lights.brokenLights).filter(Boolean).length;

    this.damageEngineValue.textContent = `${Math.round(100 - damageState.engineDamage)}%`;
    this.damageSteeringValue.textContent = `${Math.round(100 - damageState.steeringDamage)}%`;
    this.damageLightsValue.textContent = brokenLights > 0
      ? `${brokenLights} broken`
      : damageState.lightingDamage > 1
        ? `${Math.round(100 - damageState.lightingDamage)}%`
        : "OK";
    this.damageTrailerValue.textContent = `${Math.round(100 - gameState.trailer.damageState.trailerDamage)}%`;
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

  private updateFeedback(gameState: GameState): void {
    const feedback = getFeedbackText(gameState);
    this.feedbackValue.toggleAttribute("hidden", !feedback);

    if (feedback) {
      this.feedbackValue.textContent = feedback;
      this.feedbackValue.dataset.tone = getFeedbackTone(gameState);
    }
  }

  private updateLightIndicators(gameState: GameState): void {
    const blinkOn = gameState.lights.indicatorBlinkOn;
    const leftActive = gameState.lights.leftIndicator || gameState.lights.hazardLights;
    const rightActive = gameState.lights.rightIndicator || gameState.lights.hazardLights;

    this.leftIndicatorValue.dataset.active = String(leftActive && blinkOn);
    this.rightIndicatorValue.dataset.active = String(rightActive && blinkOn);
    this.hazardIndicatorValue.dataset.active = String(gameState.lights.hazardLights && blinkOn);
    setLightIndicator(this.leftIndicatorValue.parentElement, "parking", gameState.lights.resolvedHeadlightMode === "parking");
    setLightIndicator(this.leftIndicatorValue.parentElement, "low", gameState.lights.resolvedHeadlightMode === "low");
    setLightIndicator(this.leftIndicatorValue.parentElement, "high", gameState.lights.resolvedHeadlightMode === "high");
    setLightIndicator(this.leftIndicatorValue.parentElement, "auto", gameState.lights.autoHeadlights);
  }
}

const routeStartZ = -12;
const deliveryZ = 330;

function worldZToRoutePercent(z: number): number {
  return Math.max(0, Math.min(100, ((z - routeStartZ) / (deliveryZ - routeStartZ)) * 100));
}

function getNavigatorStep(gameState: GameState): string {
  if (gameState.mission.phase === "pickup") {
    if (gameState.mission.couplingAssist.inProgress) {
      return "Coupling trailer";
    }

    return gameState.mission.canInteract ? "Couple trailer" : "Continue to pickup";
  }

  if (gameState.mission.phase === "hauling") {
    return gameState.mission.parkingAssist.ready ? "Finish delivery" : "Continue to delivery";
  }

  return "Delivery complete";
}

function formatCameraMode(mode: CameraMode): string {
  if (mode === "close") {
    return "Close";
  }

  if (mode === "parking") {
    return "Parking";
  }

  return mode === "free" ? "Free" : "Chase";
}

function formatGameClock(hour: number): string {
  const totalMinutes = Math.round(hour * 60) % (24 * 60);
  const hours = Math.floor(totalMinutes / 60).toString().padStart(2, "0");
  const minutes = (totalMinutes % 60).toString().padStart(2, "0");
  return `${hours}:${minutes}`;
}

function formatLights(gameState: GameState): string {
  const mode = gameState.lights.resolvedHeadlightMode;
  const label = mode === "off" ? "Off" : mode === "parking" ? "Park" : mode === "low" ? "Low" : "High";
  return gameState.lights.autoHeadlights ? `Auto ${label}` : label;
}

function formatWeather(mode: GameState["weather"]["weatherMode"]): string {
  return mode.charAt(0).toUpperCase() + mode.slice(1);
}

function setLightIndicator(parent: HTMLElement | null, name: string, active: boolean): void {
  const element = parent?.querySelector<HTMLElement>(`[data-light-${name}]`);
  if (element) {
    element.dataset.active = String(active);
  }
}

function formatGear(gear: number, shifting: boolean): string {
  if (gear < 0) {
    return "R";
  }

  if (gear === 0) {
    return "N";
  }

  return shifting ? `D${gear}...` : `D${gear}`;
}

function formatEngineStatus(engineOn: boolean, engineStarting: boolean): string {
  if (engineStarting) {
    return "Starting";
  }

  return engineOn ? "ON" : "OFF";
}

function getFeedbackText(gameState: GameState): string {
  if (gameState.truck.engineStarting) {
    return "Starting engine...";
  }

  if (gameState.truck.driveBlockReason === "engine") {
    return "Engine is off";
  }

  if (gameState.truck.driveBlockReason === "parkingBrake") {
    return "Parking brake is on";
  }

  if (!gameState.truck.engineOn && gameState.truck.parkingBrakeOn) {
    return "Start engine and release parking brake";
  }

  if (gameState.events.parkingBrakeToggled) {
    return gameState.truck.parkingBrakeOn ? "Parking brake set" : "Parking brake released";
  }

  if (gameState.events.repaired) {
    return "Vehicle repaired";
  }

  if (gameState.mission.canInteract) {
    return gameState.mission.phase === "pickup" ? "Ready to couple" : "Ready to finish";
  }

  if (gameState.events.trailerImpact || gameState.events.collisionImpact) {
    return "Impact";
  }

  if (gameState.mission.couplingAssist.inProgress) {
    return "Coupling trailer";
  }

  if (gameState.mission.couplingAssist.active) {
    if (gameState.mission.couplingAssist.distance === "ok" && Math.abs(gameState.truck.speed) > 0.55) {
      return "Stop to couple";
    }

    if (gameState.mission.couplingAssist.distance === "bad") {
      return "Move closer";
    }

    if (gameState.mission.couplingAssist.angle !== "ok") {
      return "Align hitch";
    }
  }

  if (gameState.truck.shifting) {
    return "Shifting";
  }

  if (gameState.truck.braking > 0.45 && Math.abs(gameState.truck.speed) > 1) {
    return "Braking";
  }

  if (
    gameState.mission.parkingAssist.active &&
    gameState.truck.speed < -0.2 &&
    gameState.trailer.attached
  ) {
    return gameState.trailer.angleToTruck > 34 ? "Straighten trailer" : "Small reverse inputs";
  }

  if (gameState.mission.parkingAssist.active && gameState.mission.parkingAssist.angle !== "ok") {
    return gameState.mission.parkingAssist.angle === "warning" ? "Fine tune parking angle" : "Wrong parking angle";
  }

  if (gameState.mission.parkingAssist.active && gameState.mission.parkingAssist.distance !== "ok") {
    return gameState.mission.parkingAssist.distance === "warning" ? "Almost in bay" : "Move into bay";
  }

  return "";
}

function getFeedbackTone(gameState: GameState): string {
  if (gameState.truck.engineStarting || gameState.events.parkingBrakeToggled) {
    return "warning";
  }

  if (gameState.events.repaired) {
    return "good";
  }

  if (!gameState.truck.engineOn || gameState.truck.parkingBrakeOn) {
    return "warning";
  }

  if (gameState.mission.canInteract) {
    return "good";
  }

  if (gameState.events.trailerImpact || gameState.events.collisionImpact) {
    return "warning";
  }

  if (gameState.mission.couplingAssist.active && gameState.mission.couplingAssist.distance !== "bad") {
    return gameState.mission.couplingAssist.angle === "ok" ? "good" : "warning";
  }

  if (gameState.mission.parkingAssist.active && gameState.mission.parkingAssist.angle === "bad") {
    return "warning";
  }

  if (
    gameState.mission.parkingAssist.active &&
    gameState.truck.speed < -0.2 &&
    gameState.trailer.attached &&
    gameState.trailer.angleToTruck > 34
  ) {
    return "warning";
  }

  return "neutral";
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
