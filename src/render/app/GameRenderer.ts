import {
  ACESFilmicToneMapping,
  Color,
  DoubleSide,
  Fog,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  SRGBColorSpace,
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
    offset: new Vector3(0, 11.4, -11.4),
    targetOffset: new Vector3(0, 0.85, 1.4),
    fov: 52,
    followSpeed: 4.8,
  },
  free: {
    offset: new Vector3(0, 7.2, -18),
    targetOffset: new Vector3(0, 1.5, 0),
    fov: 60,
    followSpeed: 7,
  },
} as const;
export type CameraMode = keyof typeof cameraModes;
const cameraModeOrder: CameraMode[] = ["chase", "close", "parking", "free"];
const introCameraPosition = new Vector3(20, 13.5, -32);
const introCameraTarget = new Vector3(-10, 3.8, 9);
const depotStartPosition = new Vector3(-10, 0, -12);
const speedCameraPullback = 4.2;
const reverseTrailerCameraPullback = 5.5;
const wheelRadius = 0.48;
const trailerWheelRadius = 0.46;
const maxVisualRoll = MathUtils.degToRad(2.4);
const maxVisualPitch = MathUtils.degToRad(1.45);
const idleVibrationHeight = 0.006;
const tailLightIdleIntensity = 0.24;
const brakeLightBoostIntensity = 1.55;
const freeCameraSensitivity = 0.004;
const freeCameraMinPitch = MathUtils.degToRad(-8);
const freeCameraMaxPitch = MathUtils.degToRad(58);
const SUSPENSION_TUNING = {
  frontTravel: 0.055,
  rearTravel: 0.045,
  trailerWheelTravel: 0.035,
  cabPitch: MathUtils.degToRad(0.82),
  cabRoll: MathUtils.degToRad(0.9),
  cabBob: 0.008,
  trailerPitch: MathUtils.degToRad(0.45),
  trailerRoll: MathUtils.degToRad(0.72),
  trailerBob: 0.01,
  weightTransfer: 0.72,
  damping: 7.4,
  cameraBodyFollow: 0.1,
} as const;
const EFFECT_TUNING = {
  maxTireMarks: 36,
  maxDustPuffs: 28,
  maxSmokePuffs: 16,
  tireMarkLifetime: 5.5,
  dustLifetime: 0.85,
  smokeLifetime: 0.65,
  brakeIntensityThreshold: 0.72,
  brakeSpeedThreshold: 9.5,
  offroadDustThreshold: 10.15,
  tireMarkSpawnInterval: 0.09,
  dustSpawnInterval: 0.12,
} as const;
export type GraphicsQuality = "low" | "medium" | "high";

type PooledEffect = Mesh<PlaneGeometry, MeshBasicMaterial> & {
  userData: {
    age: number;
    lifetime: number;
    baseOpacity: number;
    startScale: number;
    endScale: number;
    aspectX: number;
    aspectY: number;
  };
};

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
  private cameraSensitivityScale = 1;
  private cameraSmoothingScale = 1;
  private freeCameraYaw = Math.PI;
  private freeCameraPitch = MathUtils.degToRad(24);
  private freeCameraDistance = 18;
  private readonly effectsRoot = new Group();
  private readonly tireMarks: PooledEffect[] = [];
  private readonly dustPuffs: PooledEffect[] = [];
  private readonly smokePuffs: PooledEffect[] = [];
  private nextTireMarkIndex = 0;
  private nextDustPuffIndex = 0;
  private nextSmokePuffIndex = 0;
  private tireMarkSpawnTimer = 0;
  private dustSpawnTimer = 0;
  private visualBodyLift = 0;

  public constructor(root: HTMLElement) {
    this.scene.background = new Color("#bfd3df");
    this.scene.fog = new Fog("#bfd3df", 82, 360);

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    root.appendChild(this.renderer.domElement);
    this.renderer.domElement.addEventListener("pointermove", this.handlePointerMove);
    this.renderer.domElement.addEventListener("wheel", this.handleWheel, { passive: false });

    this.createEffectPools();
    this.scene.add(createLights(), this.worldView, this.truckView, this.trailerView, this.effectsRoot);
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
    this.truckView.position.y += this.getIdleVibration(gameState);
    this.truckView.rotation.y = truck.heading;
    this.updateTruckWheels(gameState, deltaSeconds);
    this.updateTruckSuspension(gameState, deltaSeconds);
    this.updateTruckBodyAnimation(gameState, deltaSeconds);
    this.updateTireEffects(gameState, deltaSeconds);
    this.updateBrakeLights(gameState, deltaSeconds);
    this.updateIndicatorLights(gameState, deltaSeconds);
    this.trailerView.position.copy(gameState.trailer.position);
    this.trailerView.position.y += this.getTrailerSway(gameState) + this.getCouplingDrop(gameState);
    this.trailerView.rotation.y = gameState.trailer.heading;
    this.updateTrailerAnimation(gameState, deltaSeconds);
    this.updateHitchMarker(gameState, deltaSeconds);
    this.worldView.userData.updateParkingAssist?.(gameState.mission.parkingAssist);

    const sin = Math.sin(truck.heading);
    const cos = Math.cos(truck.heading);
    const mode = cameraModes[this.cameraMode];
    this.camera.fov += (mode.fov - this.camera.fov) * (1 - Math.exp(-4 * deltaSeconds));
    this.camera.updateProjectionMatrix();

    if (this.cameraMode === "free") {
      this.updateFreeCamera(gameState, deltaSeconds);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const dynamicOffset = mode.offset.clone();
    const dynamicTargetOffset = mode.targetOffset.clone();
    const speed01 = Math.min(Math.abs(truck.speed) / 30, 1);
    const reverse01 = MathUtils.clamp((-truck.speed - 0.15) / 3.5, 0, 1);

    dynamicOffset.z -= speed01 * speedCameraPullback;
    dynamicTargetOffset.y += this.visualBodyLift * SUSPENSION_TUNING.cameraBodyFollow;

    if (reverse01 > 0) {
      dynamicOffset.y += reverse01 * (gameState.trailer.attached ? 1.45 : 0.9);
      dynamicOffset.z -= reverse01 * (gameState.trailer.attached ? reverseTrailerCameraPullback : 2.5);
      dynamicTargetOffset.z -= reverse01 * (gameState.trailer.attached ? 5.2 : 2.2);
    }

    const rotatedOffset = rotateOffset(dynamicOffset, sin, cos);
    const desiredCameraPosition = truck.position.clone().add(rotatedOffset);
    const hasStartedDriving =
      truck.position.distanceTo(depotStartPosition) > 8 || Math.abs(truck.speed) > 1.2;
    const targetIntroBlend = hasStartedDriving ? 0 : 1;
    this.introBlend += (targetIntroBlend - this.introBlend) * (1 - Math.exp(-1.8 * deltaSeconds));
    const blendedCameraPosition = desiredCameraPosition.clone().lerp(introCameraPosition, this.introBlend);

    const parkingDamp = gameState.mission.parkingAssist.active ? 0.35 : 1;
    const shakeStrength = this.cameraShakeEnabled ? speed01 * 0.018 * parkingDamp : 0;
    const shake = new Vector3(
      Math.sin(this.elapsedTime * 19.7) * shakeStrength,
      Math.sin(this.elapsedTime * 27.3) * shakeStrength * 0.55,
      Math.cos(this.elapsedTime * 17.1) * shakeStrength,
    );

    this.camera.position.lerp(
      blendedCameraPosition.add(shake),
      1 - Math.exp(-mode.followSpeed * this.cameraSmoothingScale * deltaSeconds),
    );
    this.cameraTarget
      .copy(truck.position)
      .add(rotateOffset(dynamicTargetOffset, sin, cos));

    if (reverse01 > 0 && gameState.trailer.attached) {
      const trailerLookTarget = gameState.trailer.position.clone();
      trailerLookTarget.y += 1.25;
      this.cameraTarget.lerp(
        trailerLookTarget,
        reverse01 * (gameState.mission.parkingAssist.active ? 0.42 : 0.28),
      );
    }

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

  public setCameraTuning(sensitivity: number, smoothing: number): void {
    this.cameraSensitivityScale = MathUtils.clamp(sensitivity, 0.5, 1.5);
    this.cameraSmoothingScale = MathUtils.clamp(smoothing, 0.5, 1.5);
  }

  public getCameraMode(): CameraMode {
    return this.cameraMode;
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    this.renderer.domElement.style.cursor = mode === "free" ? "grab" : "";
  }

  public cycleCameraMode(): CameraMode {
    const currentIndex = cameraModeOrder.indexOf(this.cameraMode);
    this.cameraMode = cameraModeOrder[(currentIndex + 1) % cameraModeOrder.length];
    this.renderer.domElement.style.cursor = this.cameraMode === "free" ? "grab" : "";
    return this.cameraMode;
  }

  private updateTruckWheels(gameState: GameState, deltaSeconds: number): void {
    const steerAngle = gameState.truck.steerAngle;
    const spinDelta = -(gameState.truck.speed / wheelRadius) * deltaSeconds;

    for (const wheel of this.truckView.userData.steerableWheels ?? []) {
      wheel.rotation.y += (steerAngle - wheel.rotation.y) * 0.22;
    }

    for (const wheel of this.truckView.userData.spinningWheels ?? []) {
      wheel.rotation.x += spinDelta;
    }
  }

  private updateTruckSuspension(gameState: GameState, deltaSeconds: number): void {
    const { truck } = gameState;
    const speed01 = MathUtils.clamp(Math.abs(truck.speed) / 26, 0, 1);
    const brakeLoad = truck.braking * MathUtils.clamp(Math.abs(truck.speed) / 14, 0, 1);
    const throttleLoad = truck.throttle * MathUtils.clamp(Math.abs(truck.speed) / 10, 0.25, 1);
    const roadWave = Math.sin(this.elapsedTime * 5.8 + truck.position.z * 0.18) * SUSPENSION_TUNING.cabBob * speed01;
    const frontCompression = brakeLoad * SUSPENSION_TUNING.frontTravel * SUSPENSION_TUNING.weightTransfer - throttleLoad * 0.025 + roadWave;
    const rearCompression = throttleLoad * SUSPENSION_TUNING.rearTravel * SUSPENSION_TUNING.weightTransfer - brakeLoad * 0.018 - roadWave * 0.45;
    const damping = 1 - Math.exp(-SUSPENSION_TUNING.damping * deltaSeconds);

    for (const wheel of this.truckView.userData.frontSuspensionWheels ?? []) {
      wheel.userData.baseY ??= wheel.position.y;
      wheel.position.y += (wheel.userData.baseY - frontCompression - wheel.position.y) * damping;
    }

    for (const wheel of this.truckView.userData.rearSuspensionWheels ?? []) {
      wheel.userData.baseY ??= wheel.position.y;
      wheel.position.y += (wheel.userData.baseY - rearCompression - wheel.position.y) * damping;
    }

    const cab = this.truckView.userData.cabGroup;
    if (cab) {
      cab.userData.baseY ??= cab.position.y;
      const targetPitch = brakeLoad * SUSPENSION_TUNING.cabPitch - throttleLoad * SUSPENSION_TUNING.cabPitch * 0.55;
      const targetRoll = -truck.steering * speed01 * SUSPENSION_TUNING.cabRoll;
      const targetY = cab.userData.baseY + roadWave + rearCompression * 0.3 - frontCompression * 0.2;
      cab.position.y += (targetY - cab.position.y) * damping;
      cab.rotation.x += (targetPitch - cab.rotation.x) * damping;
      cab.rotation.z += (targetRoll - cab.rotation.z) * damping;
      this.visualBodyLift += (targetY - this.visualBodyLift) * damping;
    }
  }

  private updateTruckBodyAnimation(gameState: GameState, deltaSeconds: number): void {
    const { truck } = gameState;
    const speed01 = MathUtils.clamp(Math.abs(truck.speed) / 30, 0, 1);
    const brakePitch = truck.braking * MathUtils.clamp(Math.abs(truck.speed) / 16, 0, 1) * maxVisualPitch;
    const throttleLift = truck.throttle * 0.32 * maxVisualPitch;
    const targetPitch = brakePitch - throttleLift;
    const targetRoll = -truck.steering * speed01 * maxVisualRoll;
    const settle = 1 - Math.exp(-7.5 * deltaSeconds);

    this.truckView.rotation.x += (targetPitch - this.truckView.rotation.x) * settle;
    this.truckView.rotation.z += (targetRoll - this.truckView.rotation.z) * settle;
  }

  private updateTireEffects(gameState: GameState, deltaSeconds: number): void {
    this.tireMarkSpawnTimer -= deltaSeconds;
    this.dustSpawnTimer -= deltaSeconds;

    const speed = Math.abs(gameState.truck.speed);
    const strongBraking =
      gameState.truck.braking >= EFFECT_TUNING.brakeIntensityThreshold &&
      speed >= EFFECT_TUNING.brakeSpeedThreshold;

    if (strongBraking && this.tireMarkSpawnTimer <= 0) {
      this.spawnTireMarks(gameState);
      this.tireMarkSpawnTimer = EFFECT_TUNING.tireMarkSpawnInterval;
    }

    if (gameState.events.hardBrake) {
      this.spawnSmokeBurst(gameState);
    }

    const offroadAmount = Math.abs(gameState.truck.position.x) - EFFECT_TUNING.offroadDustThreshold;
    if (offroadAmount > 0 && speed > 2.2 && this.dustSpawnTimer <= 0) {
      this.spawnDustPuff(gameState, MathUtils.clamp(offroadAmount / 4, 0.25, 1));
      this.dustSpawnTimer = EFFECT_TUNING.dustSpawnInterval;
    }

    this.updateEffectPool(this.tireMarks, deltaSeconds);
    this.updateEffectPool(this.dustPuffs, deltaSeconds);
    this.updateEffectPool(this.smokePuffs, deltaSeconds);
  }

  private createEffectPools(): void {
    this.tireMarks.push(
      ...this.createEffectPool(EFFECT_TUNING.maxTireMarks, "#151515", 0.22, 0.34, 0.1, 0.1),
    );
    this.dustPuffs.push(
      ...this.createEffectPool(EFFECT_TUNING.maxDustPuffs, "#c9b789", 0.2, 0.5, 0.16, 0.75),
    );
    this.smokePuffs.push(
      ...this.createEffectPool(EFFECT_TUNING.maxSmokePuffs, "#9a9a8f", 0.22, 0.58, 0.2, 0.9),
    );
  }

  private createEffectPool(
    count: number,
    color: string,
    opacity: number,
    size: number,
    startScale: number,
    endScale: number,
  ): PooledEffect[] {
    const pool: PooledEffect[] = [];

    for (let index = 0; index < count; index += 1) {
      const material = new MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: DoubleSide,
      });
      const effect = new Mesh(new PlaneGeometry(size, size), material) as PooledEffect;
      effect.rotation.x = -Math.PI / 2;
      effect.visible = false;
      effect.userData.age = 0;
      effect.userData.lifetime = 1;
      effect.userData.baseOpacity = opacity;
      effect.userData.startScale = startScale;
      effect.userData.endScale = endScale;
      effect.userData.aspectX = 1;
      effect.userData.aspectY = 1;
      this.effectsRoot.add(effect);
      pool.push(effect);
    }

    return pool;
  }

  private spawnTireMarks(gameState: GameState): void {
    for (const position of this.getRearWheelEffectPositions(gameState)) {
      const mark = this.tireMarks[this.nextTireMarkIndex];
      this.nextTireMarkIndex = (this.nextTireMarkIndex + 1) % this.tireMarks.length;
      this.activateEffect(mark, position, gameState.truck.heading, EFFECT_TUNING.tireMarkLifetime, 0.22, 0.2, 0.11);
      mark.userData.aspectX = 0.28;
      mark.userData.aspectY = 1.35;
    }
  }

  private spawnDustPuff(gameState: GameState, intensity: number): void {
    const positions = this.getRearWheelEffectPositions(gameState);
    const position = positions[Math.floor(this.elapsedTime * 10) % positions.length];
    const dust = this.dustPuffs[this.nextDustPuffIndex];
    this.nextDustPuffIndex = (this.nextDustPuffIndex + 1) % this.dustPuffs.length;
    this.activateEffect(
      dust,
      position.add(new Vector3((Math.random() - 0.5) * 0.45, 0, (Math.random() - 0.5) * 0.45)),
      Math.random() * Math.PI * 2,
      EFFECT_TUNING.dustLifetime,
      0.11 * intensity,
      0.14,
      0.78,
    );
  }

  private spawnSmokeBurst(gameState: GameState): void {
    for (const position of this.getRearWheelEffectPositions(gameState)) {
      const smoke = this.smokePuffs[this.nextSmokePuffIndex];
      this.nextSmokePuffIndex = (this.nextSmokePuffIndex + 1) % this.smokePuffs.length;
      this.activateEffect(
        smoke,
        position.add(new Vector3((Math.random() - 0.5) * 0.25, 0, (Math.random() - 0.5) * 0.25)),
        Math.random() * Math.PI * 2,
        EFFECT_TUNING.smokeLifetime,
        0.14,
        0.16,
        0.64,
      );
    }
  }

  private activateEffect(
    effect: PooledEffect,
    position: Vector3,
    heading: number,
    lifetime: number,
    opacity: number,
    startScale: number,
    endScale: number,
  ): void {
    effect.visible = true;
    effect.position.copy(position);
    effect.position.y = 0.035;
    effect.rotation.z = -heading;
    effect.material.opacity = opacity;
    effect.userData.age = 0;
    effect.userData.lifetime = lifetime;
    effect.userData.baseOpacity = opacity;
    effect.userData.startScale = startScale;
    effect.userData.endScale = endScale;
    effect.userData.aspectX = 1;
    effect.userData.aspectY = 1;
    effect.scale.setScalar(startScale);
  }

  private updateEffectPool(pool: PooledEffect[], deltaSeconds: number): void {
    for (const effect of pool) {
      if (!effect.visible) {
        continue;
      }

      effect.userData.age += deltaSeconds;
      const life01 = MathUtils.clamp(effect.userData.age / effect.userData.lifetime, 0, 1);

      if (life01 >= 1) {
        effect.visible = false;
        effect.material.opacity = 0;
        continue;
      }

      const scale = MathUtils.lerp(effect.userData.startScale, effect.userData.endScale, life01);
      effect.scale.set(scale * effect.userData.aspectX, scale * effect.userData.aspectY, 1);
      effect.material.opacity = effect.userData.baseOpacity * (1 - life01);
      effect.position.y += deltaSeconds * 0.025 * life01;
    }
  }

  private getRearWheelEffectPositions(gameState: GameState): Vector3[] {
    const heading = gameState.truck.heading;
    const forward = new Vector3(Math.sin(heading), 0, Math.cos(heading));
    const right = new Vector3(Math.cos(heading), 0, -Math.sin(heading));
    const rearCenter = gameState.truck.position.clone().addScaledVector(forward, -2.65);

    return [
      rearCenter.clone().addScaledVector(right, -1.3),
      rearCenter.clone().addScaledVector(right, 1.3),
    ];
  }

  private updateBrakeLights(gameState: GameState, deltaSeconds: number): void {
    const truckBrakeIntensity = gameState.lights.brakeLights
      ? tailLightIdleIntensity + brakeLightBoostIntensity
      : tailLightIdleIntensity;
    const trailerBrakeIntensity = gameState.trailer.attached ? truckBrakeIntensity : tailLightIdleIntensity;
    const settle = 1 - Math.exp(-16 * deltaSeconds);

    for (const light of this.truckView.userData.brakeLights ?? []) {
      setEmissiveIntensity(light, truckBrakeIntensity, settle);
    }

    for (const light of this.trailerView.userData.brakeLights ?? []) {
      setEmissiveIntensity(light, trailerBrakeIntensity, settle);
    }
  }

  private updateIndicatorLights(gameState: GameState, deltaSeconds: number): void {
    const leftActive = gameState.lights.hazardLights || gameState.lights.leftIndicator;
    const rightActive = gameState.lights.hazardLights || gameState.lights.rightIndicator;
    const leftIntensity = leftActive && gameState.lights.indicatorBlinkOn ? 1.45 : 0.14;
    const rightIntensity = rightActive && gameState.lights.indicatorBlinkOn ? 1.45 : 0.14;
    const trailerLeftIntensity = gameState.trailer.attached ? leftIntensity : 0.18;
    const trailerRightIntensity = gameState.trailer.attached ? rightIntensity : 0.18;
    const settle = 1 - Math.exp(-22 * deltaSeconds);

    for (const light of this.truckView.userData.leftIndicatorLights ?? []) {
      setEmissiveIntensity(light, leftIntensity, settle);
    }

    for (const light of this.trailerView.userData.leftIndicatorLights ?? []) {
      setEmissiveIntensity(light, trailerLeftIntensity, settle);
    }

    for (const light of this.truckView.userData.rightIndicatorLights ?? []) {
      setEmissiveIntensity(light, rightIntensity, settle);
    }

    for (const light of this.trailerView.userData.rightIndicatorLights ?? []) {
      setEmissiveIntensity(light, trailerRightIntensity, settle);
    }
  }

  private updateHitchMarker(gameState: GameState, deltaSeconds: number): void {
    const marker = this.trailerView.userData.hitchMarker;

    if (!marker) {
      return;
    }

    const assist = gameState.mission.couplingAssist;
    marker.visible = assist.active && !gameState.trailer.attached;

    if (!marker.visible) {
      return;
    }

    const targetIntensity = assist.inProgress ? 1.6 : assist.ready ? 1.35 : assist.distance === "warning" ? 0.72 : 0.22;
    setEmissiveIntensity(marker, targetIntensity, 1 - Math.exp(-12 * deltaSeconds));
  }

  private updateTrailerAnimation(gameState: GameState, deltaSeconds: number): void {
    const spinDelta = gameState.trailer.attached ? -(gameState.truck.speed / trailerWheelRadius) * deltaSeconds : 0;
    for (const wheel of this.trailerView.userData.spinningWheels ?? []) {
      wheel.rotation.x += spinDelta;
    }

    const trailerSpeed01 = MathUtils.clamp(Math.abs(gameState.truck.speed) / 26, 0, 1);
    const brakeLoad = gameState.truck.braking * trailerSpeed01;
    const throttleLoad = gameState.truck.throttle * trailerSpeed01;
    const roadWave = Math.sin(this.elapsedTime * 4.7 + gameState.trailer.position.z * 0.16) * SUSPENSION_TUNING.trailerBob * trailerSpeed01;
    const targetRoll =
      (-MathUtils.clamp(gameState.trailer.signedAngleToTruck, -8, 8) / 8) *
      SUSPENSION_TUNING.trailerRoll *
      trailerSpeed01;
    const targetPitch = brakeLoad * SUSPENSION_TUNING.trailerPitch - throttleLoad * SUSPENSION_TUNING.trailerPitch * 0.35;
    const wheelCompression = brakeLoad * 0.018 + throttleLoad * 0.012 + Math.abs(roadWave) * SUSPENSION_TUNING.trailerWheelTravel;
    const settle = 1 - Math.exp(-SUSPENSION_TUNING.damping * 0.7 * deltaSeconds);

    for (const wheel of this.trailerView.userData.suspensionWheels ?? []) {
      wheel.userData.baseY ??= wheel.position.y;
      wheel.position.y += (wheel.userData.baseY - wheelCompression - wheel.position.y) * settle;
    }

    this.trailerView.position.y += roadWave;
    this.trailerView.rotation.x += (targetPitch - this.trailerView.rotation.x) * settle;
    this.trailerView.rotation.z += (targetRoll - this.trailerView.rotation.z) * settle;
  }

  private getIdleVibration(gameState: GameState): number {
    const idle01 = 1 - MathUtils.clamp(Math.abs(gameState.truck.speed) / 2.2, 0, 1);
    const enginePulse = Math.sin(this.elapsedTime * 14) * 0.7 + Math.sin(this.elapsedTime * 21) * 0.3;
    return enginePulse * idleVibrationHeight * idle01;
  }

  private getTrailerSway(gameState: GameState): number {
    if (!gameState.trailer.attached) {
      return 0;
    }

    const speed01 = MathUtils.clamp(Math.abs(gameState.truck.speed) / 28, 0, 1);
    return Math.sin(this.elapsedTime * 8.5) * 0.025 * speed01;
  }

  private getCouplingDrop(gameState: GameState): number {
    const assist = gameState.mission.couplingAssist;

    if (!assist.inProgress) {
      return 0;
    }

    const settle = Math.sin(assist.progress * Math.PI) * -0.12;
    const bounce = Math.sin(assist.progress * Math.PI * 3) * 0.025 * (1 - assist.progress);
    return settle + bounce;
  }

  private updateFreeCamera(gameState: GameState, deltaSeconds: number): void {
    const orbitTarget = gameState.truck.position.clone();
    orbitTarget.y += 1.6;

    if (gameState.trailer.attached) {
      orbitTarget.lerp(gameState.trailer.position.clone().add(new Vector3(0, 1.4, 0)), 0.22);
    }

    const horizontalDistance = Math.cos(this.freeCameraPitch) * this.freeCameraDistance;
    const desiredCameraPosition = new Vector3(
      orbitTarget.x + Math.sin(this.freeCameraYaw) * horizontalDistance,
      orbitTarget.y + Math.sin(this.freeCameraPitch) * this.freeCameraDistance,
      orbitTarget.z + Math.cos(this.freeCameraYaw) * horizontalDistance,
    );

    this.camera.position.lerp(
      desiredCameraPosition,
      1 - Math.exp(cameraModes.free.followSpeed * -this.cameraSmoothingScale * deltaSeconds),
    );
    this.cameraTarget.lerp(orbitTarget, 1 - Math.exp(-10 * this.cameraSmoothingScale * deltaSeconds));
    this.camera.lookAt(this.cameraTarget);
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (this.cameraMode !== "free") {
      return;
    }

    this.freeCameraYaw -= event.movementX * freeCameraSensitivity * this.cameraSensitivityScale;
    this.freeCameraPitch = MathUtils.clamp(
      this.freeCameraPitch - event.movementY * freeCameraSensitivity * this.cameraSensitivityScale,
      freeCameraMinPitch,
      freeCameraMaxPitch,
    );
  };

  private readonly handleWheel = (event: WheelEvent): void => {
    if (this.cameraMode !== "free") {
      return;
    }

    event.preventDefault();
    this.freeCameraDistance = MathUtils.clamp(this.freeCameraDistance + event.deltaY * 0.012, 7, 34);
  };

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

function setEmissiveIntensity(mesh: Mesh, targetIntensity: number, settle: number): void {
  const material = mesh.material;
  if (material instanceof MeshStandardMaterial) {
    material.emissiveIntensity += (targetIntensity - material.emissiveIntensity) * settle;
  }
}
