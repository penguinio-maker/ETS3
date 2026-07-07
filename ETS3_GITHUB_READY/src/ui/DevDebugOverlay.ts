import type { GameState } from "../game/simulation/types";
import type { PerformanceStats } from "../render/app/GameRenderer";

export class DevDebugOverlay {
  private readonly root: HTMLElement;
  private visible = false;
  private frameCount = 0;
  private fpsElapsed = 0;
  private fps = 0;

  public constructor(parent: HTMLElement) {
    this.root = document.createElement("div");
    this.root.className = "dev-debug-overlay";
    this.root.hidden = true;
    parent.appendChild(this.root);
  }

  public toggle(): void {
    this.setVisible(!this.visible);
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public update(gameState: GameState, stats: PerformanceStats, deltaSeconds: number): void {
    if (!this.visible) {
      return;
    }

    this.frameCount += 1;
    this.fpsElapsed += deltaSeconds;

    if (this.fpsElapsed < 0.25) {
      return;
    }

    this.fps = Math.round(this.frameCount / this.fpsElapsed);
    this.frameCount = 0;
    this.fpsElapsed = 0;

    const speedKmh = Math.round(Math.abs(gameState.truck.speed) * 3.6);
    const trailerAngle = gameState.trailer.attached
      ? `${Math.round(gameState.trailer.angleToTruck)} deg`
      : "--";

    this.root.innerHTML = `
      <span>FPS</span><strong>${this.fps}</strong>
      <span>Particles</span><strong>${stats.activeParticles}</strong>
      <span>Tire marks</span><strong>${stats.activeTireMarks}</strong>
      <span>Lights</span><strong>${stats.activeLights}</strong>
      <span>Speed</span><strong>${speedKmh} km/h</strong>
      <span>Game time</span><strong>${formatGameClock(gameState.gameTime)}</strong>
      <span>Weather</span><strong>${gameState.weather.weatherMode.toUpperCase()}</strong>
      <span>Wetness</span><strong>${Math.round(gameState.weather.wetness * 100)}%</strong>
      <span>Trailer angle</span><strong>${trailerAngle}</strong>
      <span>Engine</span><strong>${formatEngineState(gameState)}</strong>
      <span>Parking brake</span><strong>${gameState.truck.parkingBrakeOn ? "ON" : "OFF"}</strong>
    `;
  }

  private setVisible(visible: boolean): void {
    this.visible = visible;
    this.root.hidden = !visible;
    this.frameCount = 0;
    this.fpsElapsed = 0;
  }
}

function formatEngineState(gameState: GameState): string {
  if (gameState.truck.engineStarting) {
    return "STARTING";
  }

  return gameState.truck.engineOn ? "ON" : "OFF";
}

function formatGameClock(hour: number): string {
  const totalMinutes = Math.round(hour * 60) % (24 * 60);
  const hours = Math.floor(totalMinutes / 60).toString().padStart(2, "0");
  const minutes = (totalMinutes % 60).toString().padStart(2, "0");
  return `${hours}:${minutes}`;
}
