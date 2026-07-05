import {
  ACESFilmicToneMapping,
  Color,
  Fog,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
  MathUtils,
} from "three";
import type { GameState } from "../../game/simulation/types";
import { createLights } from "../lights/createLights";
import { createTrailerView } from "../objects/createTrailerView";
import { createTruckView } from "../objects/createTruckView";
import { createWorldView } from "../objects/createWorldView";

const cameraModes = {
  chase: {
    offset: new Vector3(0, 6.9, -15.8),
    targetOffset: new Vector3(0, 1.45, 8.8),
    fov: 58,
    followSpeed: 4.2,
  },
  close: {
    offset: new Vector3(0, 4.2, -8.8),
    targetOffset: new Vector3(0, 1.65, 10.5),
    fov: 64,
    followSpeed: 5.4,
  },
  parking: {
    offset: new Vector3(0, 10.5, -10.2),
    targetOffset: new Vector3(0, 0.9, 2.2),
    fov: 52,
    followSpeed: 6.2,
  },
} as const;
export type CameraMode = keyof typeof cameraModes;
const cameraModeOrder: CameraMode[] = ["chase", "close", "parking"];
const introCameraPosition = new Vector3(20, 13.5, -32);
const introCameraTarget = new Vector3(-10, 3.8, 9);
const depotStartPosition = new Vector3(-10, 0, -12);
const maxWheelSteerAngle = MathUtils.degToRad(28);
const speedCameraPullback = 4.2;
const reverseTrailerCameraPullback = 5.5;
export type GraphicsQuality = "low" | "medium" | "high";

export class GameRenderer {
  private readonly renderer = new WebGLRenderer({ antialias: true });
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(58, 1, 0.1, 650);
  private readonly truckView = createTruckView();
  private readonly trailerView = createTrailerView();
  private readonly worldView = createWorldView();
  private readonly cameraTarget = new Vector3();
  private introBlend = 1;
  private elapsedTime = 0;
  private graphicsQuality: GraphicsQuality = "high";
  private cameraShakeEnabled = true;
  private cameraMode: CameraMode = "chase";

  public constructor(root: HTMLElement) {
    this.scene.background = new Color("#a8bdc9");
    this.scene.fog = new Fog("#a8bdc9", 70, 320);

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    root.appendChild(this.renderer.domElement);

    this.scene.add(createLights(), this.worldView, this.truckView, this.trailerView);
    this.handleResize();

    window.addEventListener("resize", this.handleResize);
  }

  public setAnimationLoop(callback: () => void): void {
    this.renderer.setAnimationLoop(callback);
  }

  public render(gameState: GameState, deltaSeconds: number): void {
    const { truck } = gameState;
    this.elapsedTime += deltaSeconds;

    this.truckView.position.copy(truck.position);
    this.truckView.rotation.y = truck.heading;
    this.updateTruckWheels(gameState);
    this.trailerView.position.copy(gameState.trailer.position);
    this.trailerView.rotation.y = gameState.trailer.heading;
    this.worldView.userData.updateParkingAssist?.(gameState.mission.parkingAssist);

    const sin = Math.sin(truck.heading);
    const cos = Math.cos(truck.heading);
    const mode = cameraModes[this.cameraMode];
    this.camera.fov += (mode.fov - this.camera.fov) * (1 - Math.exp(-4 * deltaSeconds));
    this.camera.updateProjectionMatrix();

    const dynamicOffset = mode.offset.clone();
    const dynamicTargetOffset = mode.targetOffset.clone();
    const speed01 = Math.min(Math.abs(truck.speed) / 30, 1);

    dynamicOffset.z -= speed01 * speedCameraPullback;

    if (truck.speed < -0.35) {
      dynamicOffset.y += 1.8;
      dynamicOffset.z -= gameState.trailer.attached ? reverseTrailerCameraPullback : 2.5;
      dynamicTargetOffset.z -= gameState.trailer.attached ? 4.6 : 2.2;
    }

    const rotatedOffset = rotateOffset(dynamicOffset, sin, cos);
    const desiredCameraPosition = truck.position.clone().add(rotatedOffset);
    const hasStartedDriving =
      truck.position.distanceTo(depotStartPosition) > 8 || Math.abs(truck.speed) > 1.2;
    const targetIntroBlend = hasStartedDriving ? 0 : 1;
    this.introBlend += (targetIntroBlend - this.introBlend) * (1 - Math.exp(-1.8 * deltaSeconds));
    const blendedCameraPosition = desiredCameraPosition.clone().lerp(introCameraPosition, this.introBlend);

    const parkingDamp = gameState.mission.parkingAssist.active ? 0.35 : 1;
    const shakeStrength = this.cameraShakeEnabled ? speed01 * 0.035 * parkingDamp : 0;
    const shake = new Vector3(
      Math.sin(this.elapsedTime * 19.7) * shakeStrength,
      Math.sin(this.elapsedTime * 27.3) * shakeStrength * 0.55,
      Math.cos(this.elapsedTime * 17.1) * shakeStrength,
    );

    this.camera.position.lerp(blendedCameraPosition.add(shake), 1 - Math.exp(-mode.followSpeed * deltaSeconds));
    this.cameraTarget
      .copy(truck.position)
      .add(rotateOffset(dynamicTargetOffset, sin, cos));
    this.cameraTarget.lerp(introCameraTarget, this.introBlend);
    this.camera.lookAt(this.cameraTarget);

    this.renderer.render(this.scene, this.camera);
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.graphicsQuality = quality;
    this.renderer.shadowMap.enabled = quality !== "low";
    this.applyPixelRatio();
  }

  public setCameraShakeEnabled(enabled: boolean): void {
    this.cameraShakeEnabled = enabled;
  }

  public getCameraMode(): CameraMode {
    return this.cameraMode;
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
  }

  public cycleCameraMode(): CameraMode {
    const currentIndex = cameraModeOrder.indexOf(this.cameraMode);
    this.cameraMode = cameraModeOrder[(currentIndex + 1) % cameraModeOrder.length];
    return this.cameraMode;
  }

  private updateTruckWheels(gameState: GameState): void {
    const speedFade = MathUtils.clamp(1 - Math.abs(gameState.truck.speed) / 34, 0.35, 1);
    const steerAngle = gameState.truck.steering * maxWheelSteerAngle * speedFade;

    for (const wheel of this.truckView.userData.steerableWheels ?? []) {
      wheel.rotation.y += (steerAngle - wheel.rotation.y) * 0.35;
    }
  }

  private readonly handleResize = (): void => {
    const width = window.innerWidth;
    const height = window.innerHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.applyPixelRatio();
  };

  private applyPixelRatio(): void {
    const maxRatio = this.graphicsQuality === "high" ? 2 : this.graphicsQuality === "medium" ? 1.5 : 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxRatio));
  }
}

function rotateOffset(offset: Vector3, sin: number, cos: number): Vector3 {
  return new Vector3(
    offset.x * cos + offset.z * sin,
    offset.y,
    -offset.x * sin + offset.z * cos,
  );
}
