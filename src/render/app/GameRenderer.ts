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
  SpotLight,
  Vector3,
  WebGLRenderer,
  MathUtils,
} from "three";
import type { GameState } from "../../game/simulation/types";
import { createLights } from "../lights/createLights";
import type { LightingRig } from "../lights/createLights";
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
  maxTireMarks: 24,
  maxDustPuffs: 16,
  maxSmokePuffs: 8,
  tireMarkLifetime: 4.2,
  dustLifetime: 0.85,
  smokeLifetime: 0.65,
  brakeIntensityThreshold: 0.72,
  brakeSpeedThreshold: 9.5,
  offroadDustThreshold: 10.15,
  tireMarkSpawnInterval: 0.14,
  dustSpawnInterval: 0.18,
} as const;
const WEATHER_RENDER_TUNING = {
  maxRainParticles: 120,
  maxSplashParticles: 20,
  maxWaterSprayParticles: 34,
  maxWaterMistParticles: 24,
  rainParticleLifetime: 0.9,
  splashLifetime: 0.42,
  waterSprayLifetime: 0.58,
  waterMistLifetime: 1.08,
  rainIntensity: 1,
  rainLightIntensity: 0.42,
  rainMediumIntensity: 0.72,
  rainHeavyIntensity: 1,
  fogDensityClear: 0,
  fogDensityFog: 0.72,
  fogDensityRain: 0.36,
  wetRoadDarkness: 0.32,
  wetRoadRoughness: 0.34,
  rainGripMultiplier: 0.9,
  rainBrakeMultiplier: 0.86,
  rainSpawnRadiusX: 18,
  rainSpawnAhead: 34,
  rainHeight: 18,
  splashSpawnInterval: 0.08,
  waterSpraySpawnInterval: 0.055,
  waterMistSpawnInterval: 0.12,
  waterSpraySpeedThreshold: 2.4,
  waterMistSpeedThreshold: 7.5,
} as const;
const NIGHT_VISIBILITY_TUNING = {
  nightAmbientIntensity: 0.42,
  moonLightIntensity: 0.46,
  headlightIntensity: 7.8,
  headlightDistance: 170,
  streetLightIntensity: 2.45,
  nightFogDensity: 340,
  nightExposure: 1.2,
} as const;
const HEADLIGHT_VISUAL_TUNING = {
  lowBeamAngle: MathUtils.degToRad(52),
  lowBeamDistance: 136,
  highBeamAngle: MathUtils.degToRad(36),
  highBeamDistance: 245,
  headlightPenumbra: 0.98,
  headlightIntensity: 7.0,
  highBeamIntensity: 10.2,
  headlightDecay: 1.02,
  highBeamDecay: 0.88,
} as const;
const HEADLIGHT_TUNING = {
  parking: {
    emissive: 0.42,
    spotIntensity: 0,
    distance: 10,
    angle: MathUtils.degToRad(48),
    penumbra: 0.9,
    decay: 1.45,
    targetZ: 20,
    targetX: 0.32,
    targetY: 0.82,
  },
  low: {
    emissive: 1.45,
    spotIntensity: HEADLIGHT_VISUAL_TUNING.headlightIntensity,
    distance: HEADLIGHT_VISUAL_TUNING.lowBeamDistance,
    angle: HEADLIGHT_VISUAL_TUNING.lowBeamAngle,
    penumbra: HEADLIGHT_VISUAL_TUNING.headlightPenumbra,
    decay: HEADLIGHT_VISUAL_TUNING.headlightDecay,
    targetZ: 112,
    targetX: 1.48,
    targetY: 0.32,
  },
  high: {
    emissive: 2.05,
    spotIntensity: HEADLIGHT_VISUAL_TUNING.highBeamIntensity,
    distance: HEADLIGHT_VISUAL_TUNING.highBeamDistance,
    angle: HEADLIGHT_VISUAL_TUNING.highBeamAngle,
    penumbra: 0.96,
    decay: HEADLIGHT_VISUAL_TUNING.highBeamDecay,
    targetZ: 220,
    targetX: 0.96,
    targetY: 0.55,
  },
  off: {
    emissive: 0.16,
    spotIntensity: 0,
    distance: 10,
    angle: MathUtils.degToRad(42),
    penumbra: 0.84,
    decay: 1.5,
    targetZ: 18,
    targetX: 0.32,
    targetY: 0.82,
  },
} as const;
const HEADLIGHT_BEAM_MOUNTS = [
  { x: -0.74, y: 0.89, z: 4.58 },
  { x: 0.74, y: 0.89, z: 4.58 },
] as const;
const DAY_NIGHT_KEYFRAMES = [
  {
    hour: 0,
    background: "#223854",
    fog: "#263a50",
    fogNear: 78,
    fogFar: NIGHT_VISIBILITY_TUNING.nightFogDensity,
    sun: "#9fb8e5",
    sunIntensity: NIGHT_VISIBILITY_TUNING.moonLightIntensity,
    ambient: "#526b91",
    ambientIntensity: NIGHT_VISIBILITY_TUNING.nightAmbientIntensity,
    hemiSky: "#5279aa",
    hemiGround: "#3f4d5d",
    hemiIntensity: 0.96,
    elevation: MathUtils.degToRad(-12),
    azimuth: MathUtils.degToRad(230),
    lampIntensity: 1,
  },
  {
    hour: 6,
    background: "#819db1",
    fog: "#91a8b3",
    fogNear: 70,
    fogFar: 285,
    sun: "#ffc478",
    sunIntensity: 1.45,
    ambient: "#ffe0b0",
    ambientIntensity: 0.22,
    hemiSky: "#bad9f0",
    hemiGround: "#7b7350",
    hemiIntensity: 1.08,
    elevation: MathUtils.degToRad(13),
    azimuth: MathUtils.degToRad(112),
    lampIntensity: 0.22,
  },
  {
    hour: 12,
    background: "#bfd3df",
    fog: "#bfd3df",
    fogNear: 82,
    fogFar: 360,
    sun: "#fff2d2",
    sunIntensity: 2.72,
    ambient: "#fff1dc",
    ambientIntensity: 0.2,
    hemiSky: "#cfe8ff",
    hemiGround: "#8a805c",
    hemiIntensity: 1.35,
    elevation: MathUtils.degToRad(58),
    azimuth: MathUtils.degToRad(188),
    lampIntensity: 0.04,
  },
  {
    hour: 18.25,
    background: "#d19a77",
    fog: "#c58e72",
    fogNear: 66,
    fogFar: 300,
    sun: "#ff9c52",
    sunIntensity: 1.55,
    ambient: "#d6a174",
    ambientIntensity: 0.2,
    hemiSky: "#dfb28d",
    hemiGround: "#675840",
    hemiIntensity: 0.92,
    elevation: MathUtils.degToRad(10),
    azimuth: MathUtils.degToRad(258),
    lampIntensity: 0.36,
  },
  {
    hour: 21,
    background: "#2b4461",
    fog: "#2c4057",
    fogNear: 74,
    fogFar: NIGHT_VISIBILITY_TUNING.nightFogDensity,
    sun: "#9db8e1",
    sunIntensity: NIGHT_VISIBILITY_TUNING.moonLightIntensity,
    ambient: "#526783",
    ambientIntensity: NIGHT_VISIBILITY_TUNING.nightAmbientIntensity,
    hemiSky: "#557ca9",
    hemiGround: "#3e4d5d",
    hemiIntensity: 0.94,
    elevation: MathUtils.degToRad(-8),
    azimuth: MathUtils.degToRad(288),
    lampIntensity: 1,
  },
] as const;
export type GraphicsQuality = "low" | "medium" | "high";
export type PerformanceStats = {
  activeTireMarks: number;
  activeParticles: number;
  activeLights: number;
};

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
  private readonly lightingRig: LightingRig;
  private readonly headlightBeams = [
    ...HEADLIGHT_BEAM_MOUNTS.map(
      () => new SpotLight("#fff0c2", 0, NIGHT_VISIBILITY_TUNING.headlightDistance, MathUtils.degToRad(32), 0.9, 1.1),
    ),
  ];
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
  private readonly rainStreaks: PooledEffect[] = [];
  private readonly splashPuffs: PooledEffect[] = [];
  private readonly waterSprayPuffs: PooledEffect[] = [];
  private readonly waterMistPuffs: PooledEffect[] = [];
  private readonly dynamicOffset = new Vector3();
  private readonly dynamicTargetOffset = new Vector3();
  private readonly rotatedOffset = new Vector3();
  private readonly desiredCameraPosition = new Vector3();
  private readonly blendedCameraPosition = new Vector3();
  private readonly shake = new Vector3();
  private readonly trailerLookTarget = new Vector3();
  private readonly orbitTarget = new Vector3();
  private readonly desiredFreeCameraPosition = new Vector3();
  private readonly effectForward = new Vector3();
  private readonly effectRight = new Vector3();
  private readonly effectRearCenter = new Vector3();
  private readonly effectPosition = new Vector3();
  private readonly colorA = new Color();
  private readonly colorB = new Color();
  private readonly colorMixed = new Color();
  private nextTireMarkIndex = 0;
  private nextDustPuffIndex = 0;
  private nextSmokePuffIndex = 0;
  private nextSplashIndex = 0;
  private nextWaterSprayIndex = 0;
  private nextWaterMistIndex = 0;
  private tireMarkSpawnTimer = 0;
  private dustSpawnTimer = 0;
  private splashSpawnTimer = 0;
  private waterSpraySpawnTimer = 0;
  private waterMistSpawnTimer = 0;
  private rainVisualIntensity = 0;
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
    this.lightingRig = createLights();
    this.setupHeadlightBeams();
    this.scene.add(this.lightingRig, this.worldView, this.truckView, this.trailerView, this.effectsRoot);
    this.handleResize();

    window.addEventListener("resize", this.handleResize);
  }

  public setAnimationLoop(callback: () => void): void {
    this.renderer.setAnimationLoop(callback);
  }

  public render(gameState: GameState, deltaSeconds: number): void {
    const { truck } = gameState;
    this.elapsedTime += deltaSeconds;
    this.updateDayNightLighting(gameState);

    this.truckView.position.copy(truck.position);
    this.truckView.position.y += this.getIdleVibration(gameState);
    this.truckView.rotation.y = truck.heading;
    this.updateTruckWheels(gameState, deltaSeconds);
    this.updateTruckSuspension(gameState, deltaSeconds);
    this.updateTruckBodyAnimation(gameState, deltaSeconds);
    this.updateTireEffects(gameState, deltaSeconds);
    this.updateWeatherEffects(gameState, deltaSeconds);
    this.updateBrakeLights(gameState, deltaSeconds);
    this.updateHeadlights(gameState, deltaSeconds);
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

    const dynamicOffset = this.dynamicOffset.copy(mode.offset);
    const dynamicTargetOffset = this.dynamicTargetOffset.copy(mode.targetOffset);
    const speed01 = Math.min(Math.abs(truck.speed) / 30, 1);
    const reverse01 = MathUtils.clamp((-truck.speed - 0.15) / 3.5, 0, 1);

    dynamicOffset.z -= speed01 * speedCameraPullback;
    dynamicTargetOffset.y += this.visualBodyLift * SUSPENSION_TUNING.cameraBodyFollow;

    if (reverse01 > 0) {
      dynamicOffset.y += reverse01 * (gameState.trailer.attached ? 1.45 : 0.9);
      dynamicOffset.z -= reverse01 * (gameState.trailer.attached ? reverseTrailerCameraPullback : 2.5);
      dynamicTargetOffset.z -= reverse01 * (gameState.trailer.attached ? 5.2 : 2.2);
    }

    const rotatedOffset = rotateOffsetInto(dynamicOffset, sin, cos, this.rotatedOffset);
    const desiredCameraPosition = this.desiredCameraPosition.copy(truck.position).add(rotatedOffset);
    const hasStartedDriving =
      truck.position.distanceTo(depotStartPosition) > 8 || Math.abs(truck.speed) > 1.2;
    const targetIntroBlend = hasStartedDriving ? 0 : 1;
    this.introBlend += (targetIntroBlend - this.introBlend) * (1 - Math.exp(-1.8 * deltaSeconds));
    const blendedCameraPosition = this.blendedCameraPosition.copy(desiredCameraPosition).lerp(introCameraPosition, this.introBlend);

    const parkingDamp = gameState.mission.parkingAssist.active ? 0.35 : 1;
    const shakeStrength = this.cameraShakeEnabled ? speed01 * 0.018 * parkingDamp : 0;
    const shake = this.shake.set(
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
      .add(rotateOffsetInto(dynamicTargetOffset, sin, cos, this.rotatedOffset));

    if (reverse01 > 0 && gameState.trailer.attached) {
      const trailerLookTarget = this.trailerLookTarget.copy(gameState.trailer.position);
      trailerLookTarget.y = gameState.trailer.position.y + 1.25;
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

  public getPerformanceStats(): PerformanceStats {
    return {
      activeTireMarks: countVisible(this.tireMarks),
      activeParticles:
        countVisible(this.dustPuffs) +
        countVisible(this.smokePuffs) +
        countVisible(this.rainStreaks) +
        countVisible(this.splashPuffs) +
        countVisible(this.waterSprayPuffs) +
        countVisible(this.waterMistPuffs),
      activeLights: countLights(this.scene),
    };
  }

  public getDomElement(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  public clearEffects(): void {
    for (const pool of [
      this.tireMarks,
      this.dustPuffs,
      this.smokePuffs,
      this.rainStreaks,
      this.splashPuffs,
      this.waterSprayPuffs,
      this.waterMistPuffs,
    ]) {
      for (const effect of pool) {
        effect.visible = false;
        effect.material.opacity = 0;
        effect.userData.age = 0;
      }
    }

    this.nextTireMarkIndex = 0;
    this.nextDustPuffIndex = 0;
    this.nextSmokePuffIndex = 0;
    this.nextSplashIndex = 0;
    this.tireMarkSpawnTimer = 0;
    this.dustSpawnTimer = 0;
    this.splashSpawnTimer = 0;
    this.waterSpraySpawnTimer = 0;
    this.waterMistSpawnTimer = 0;
    this.rainVisualIntensity = 0;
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

    const wetRoad = gameState.weather.weatherMode === "rain" || gameState.weather.wetness > 0.25;

    if (!wetRoad && strongBraking && this.tireMarkSpawnTimer <= 0) {
      this.spawnTireMarks(gameState);
      this.tireMarkSpawnTimer = EFFECT_TUNING.tireMarkSpawnInterval;
    }

    if (!wetRoad && gameState.events.hardBrake) {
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

  private updateWeatherEffects(gameState: GameState, deltaSeconds: number): void {
    const isRaining = gameState.weather.weatherMode === "rain";
    const targetRainIntensity = isRaining ? getRainVisualIntensityTarget(this.elapsedTime) * gameState.weather.rainIntensity : 0;
    this.rainVisualIntensity += (targetRainIntensity - this.rainVisualIntensity) * (1 - Math.exp(-1.8 * deltaSeconds));

    this.worldView.userData.setWeatherVisuals?.(gameState.weather.wetness);
    this.updateRainStreaks(gameState, deltaSeconds, isRaining, this.rainVisualIntensity);
    this.updateSplashEffects(gameState, deltaSeconds, isRaining, this.rainVisualIntensity);
    this.updateWaterSprayEffects(gameState, deltaSeconds, isRaining, this.rainVisualIntensity);
  }

  private updateRainStreaks(
    gameState: GameState,
    deltaSeconds: number,
    isRaining: boolean,
    rainIntensity: number,
  ): void {
    const intensity = isRaining ? rainIntensity * WEATHER_RENDER_TUNING.rainIntensity : 0;
    const forward = this.effectForward.set(Math.sin(gameState.truck.heading), 0, Math.cos(gameState.truck.heading));
    const right = this.effectRight.set(Math.cos(gameState.truck.heading), 0, -Math.sin(gameState.truck.heading));

    for (const rain of this.rainStreaks) {
      if (!isRaining || intensity <= 0.02) {
        rain.visible = false;
        rain.material.opacity = 0;
        continue;
      }

      if (!rain.visible || rain.position.y < 0.4 || rain.userData.age >= rain.userData.lifetime) {
        const ahead = 4 + Math.random() * WEATHER_RENDER_TUNING.rainSpawnAhead;
        const side = (Math.random() - 0.5) * WEATHER_RENDER_TUNING.rainSpawnRadiusX * 2;
        rain.position
          .copy(gameState.truck.position)
          .addScaledVector(forward, ahead)
          .addScaledVector(right, side);
        rain.position.y = 4 + Math.random() * WEATHER_RENDER_TUNING.rainHeight;
        rain.rotation.set(MathUtils.degToRad(12), gameState.truck.heading + (Math.random() - 0.5) * 0.45, 0);
        rain.scale.set(0.09, 2.8 + Math.random() * 1.2, 1);
        rain.userData.age = 0;
        rain.userData.lifetime = WEATHER_RENDER_TUNING.rainParticleLifetime * (0.75 + Math.random() * 0.5);
        rain.userData.baseOpacity = 0.18 + intensity * 0.22;
        rain.material.opacity = rain.userData.baseOpacity;
        rain.visible = true;
        continue;
      }

      rain.userData.age += deltaSeconds;
      rain.position.y -= deltaSeconds * (18 + intensity * 12);
      rain.position.addScaledVector(forward, -deltaSeconds * gameState.truck.speed * 0.22);
      const life01 = MathUtils.clamp(rain.userData.age / rain.userData.lifetime, 0, 1);
      rain.material.opacity = rain.userData.baseOpacity * (1 - life01 * 0.35);
    }
  }

  private updateSplashEffects(
    gameState: GameState,
    deltaSeconds: number,
    isRaining: boolean,
    rainIntensity: number,
  ): void {
    this.splashSpawnTimer -= deltaSeconds;

    if (isRaining && Math.abs(gameState.truck.speed) > 1.4 && this.splashSpawnTimer <= 0) {
      const speed01 = MathUtils.clamp(Math.abs(gameState.truck.speed) / 24, 0, 1);
      const splash = this.splashPuffs[this.nextSplashIndex];
      this.nextSplashIndex = (this.nextSplashIndex + 1) % this.splashPuffs.length;
      this.getRearWheelEffectPosition(gameState, Math.floor(this.elapsedTime * 15) % 2, this.effectPosition);
      this.effectPosition.x += (Math.random() - 0.5) * 0.35;
      this.effectPosition.z += (Math.random() - 0.5) * 0.35;
      this.activateEffect(
        splash,
        this.effectPosition,
        Math.random() * Math.PI * 2,
        WEATHER_RENDER_TUNING.splashLifetime,
        0.08 + rainIntensity * speed01 * 0.13,
        0.14,
        0.46 + speed01 * 0.22,
      );
      this.splashSpawnTimer = WEATHER_RENDER_TUNING.splashSpawnInterval;
    }

    this.updateEffectPool(this.splashPuffs, deltaSeconds);
  }

  private updateWaterSprayEffects(
    gameState: GameState,
    deltaSeconds: number,
    isRaining: boolean,
    rainIntensity: number,
  ): void {
    this.waterSpraySpawnTimer -= deltaSeconds;
    this.waterMistSpawnTimer -= deltaSeconds;

    const speed = Math.abs(gameState.truck.speed);
    const speed01 = MathUtils.clamp(speed / 30, 0, 1);

    if (isRaining && speed > WEATHER_RENDER_TUNING.waterSpraySpeedThreshold && this.waterSpraySpawnTimer <= 0) {
      this.spawnTruckWaterSpray(gameState, speed01, rainIntensity);
      if (gameState.trailer.attached) {
        this.spawnTrailerWaterSpray(gameState, speed01, rainIntensity);
      }
      this.waterSpraySpawnTimer = MathUtils.lerp(
        WEATHER_RENDER_TUNING.waterSpraySpawnInterval * 1.7,
        WEATHER_RENDER_TUNING.waterSpraySpawnInterval,
        speed01,
      );
    }

    if (isRaining && speed > WEATHER_RENDER_TUNING.waterMistSpeedThreshold && this.waterMistSpawnTimer <= 0) {
      this.spawnWaterMist(gameState, speed01, rainIntensity);
      this.waterMistSpawnTimer = MathUtils.lerp(
        WEATHER_RENDER_TUNING.waterMistSpawnInterval * 1.45,
        WEATHER_RENDER_TUNING.waterMistSpawnInterval,
        speed01,
      );
    }

    this.updateEffectPool(this.waterSprayPuffs, deltaSeconds);
    this.updateEffectPool(this.waterMistPuffs, deltaSeconds);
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
    this.rainStreaks.push(
      ...this.createEffectPool(WEATHER_RENDER_TUNING.maxRainParticles, "#c8d7df", 0.34, 0.12, 1, 1),
    );
    this.splashPuffs.push(
      ...this.createEffectPool(WEATHER_RENDER_TUNING.maxSplashParticles, "#b8c4c8", 0.22, 0.32, 0.12, 0.75),
    );
    this.waterSprayPuffs.push(
      ...this.createEffectPool(WEATHER_RENDER_TUNING.maxWaterSprayParticles, "#c9d7dc", 0.2, 0.42, 0.12, 1.05),
    );
    this.waterMistPuffs.push(
      ...this.createEffectPool(WEATHER_RENDER_TUNING.maxWaterMistParticles, "#aebdc4", 0.12, 0.72, 0.2, 1.6),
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
    const geometry = new PlaneGeometry(size, size);

    for (let index = 0; index < count; index += 1) {
      const material = new MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: DoubleSide,
      });
      const effect = new Mesh(geometry, material) as PooledEffect;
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
    const dust = this.dustPuffs[this.nextDustPuffIndex];
    this.nextDustPuffIndex = (this.nextDustPuffIndex + 1) % this.dustPuffs.length;
    this.getRearWheelEffectPosition(gameState, Math.floor(this.elapsedTime * 10) % 2, this.effectPosition);
    this.effectPosition.x += (Math.random() - 0.5) * 0.45;
    this.effectPosition.z += (Math.random() - 0.5) * 0.45;
    this.activateEffect(
      dust,
      this.effectPosition,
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
      position.x += (Math.random() - 0.5) * 0.25;
      position.z += (Math.random() - 0.5) * 0.25;
      this.activateEffect(
        smoke,
        position,
        Math.random() * Math.PI * 2,
        EFFECT_TUNING.smokeLifetime,
        0.14,
        0.16,
        0.64,
      );
    }
  }

  private spawnTruckWaterSpray(gameState: GameState, speed01: number, rainIntensity: number): void {
    const heading = gameState.truck.heading;
    const wheelSets = [
      { zOffset: 2.9, side: 1.12, opacity: 0.07, length: 0.82 },
      { zOffset: -2.72, side: 1.32, opacity: 0.12, length: 1.28 },
    ];

    for (const wheelSet of wheelSets) {
      for (const side of [-wheelSet.side, wheelSet.side]) {
        this.getLocalEffectPosition(gameState.truck.position, heading, wheelSet.zOffset, side, this.effectPosition);
        this.effectPosition.x += (Math.random() - 0.5) * 0.18;
        this.effectPosition.z += (Math.random() - 0.5) * 0.18;
        this.activateWaterSpray(
          this.effectPosition,
          heading,
          (wheelSet.opacity + speed01 * 0.13) * rainIntensity,
          0.18 + speed01 * 0.16,
          wheelSet.length + speed01 * 1.1,
          WEATHER_RENDER_TUNING.waterSprayLifetime,
        );
      }
    }
  }

  private spawnTrailerWaterSpray(gameState: GameState, speed01: number, rainIntensity: number): void {
    const heading = gameState.trailer.heading;
    for (const zOffset of [-3.5, -4.85]) {
      for (const side of [-1.25, 1.25]) {
        this.getLocalEffectPosition(gameState.trailer.position, heading, zOffset, side, this.effectPosition);
        this.effectPosition.x += (Math.random() - 0.5) * 0.22;
        this.effectPosition.z += (Math.random() - 0.5) * 0.22;
        this.activateWaterSpray(
          this.effectPosition,
          heading,
          (0.1 + speed01 * 0.14) * rainIntensity,
          0.2 + speed01 * 0.18,
          1.2 + speed01 * 1.45,
          WEATHER_RENDER_TUNING.waterSprayLifetime * 1.08,
        );
      }
    }
  }

  private spawnWaterMist(gameState: GameState, speed01: number, rainIntensity: number): void {
    const baseHeading = gameState.trailer.attached ? gameState.trailer.heading : gameState.truck.heading;
    const basePosition = gameState.trailer.attached ? gameState.trailer.position : gameState.truck.position;
    const rearOffset = gameState.trailer.attached ? -5.7 : -3.1;
    const side = (Math.random() - 0.5) * (1.6 + speed01 * 1.2);
    this.getLocalEffectPosition(basePosition, baseHeading, rearOffset - speed01 * 2.5, side, this.effectPosition);
    this.effectPosition.y = 0.07;
    this.activateEffect(
      this.waterMistPuffs[this.nextWaterMistIndex],
      this.effectPosition,
      baseHeading,
      WEATHER_RENDER_TUNING.waterMistLifetime + speed01 * 0.45,
      (0.045 + speed01 * 0.085) * rainIntensity,
      0.28 + speed01 * 0.18,
      1.2 + speed01 * 2.1,
    );
    this.waterMistPuffs[this.nextWaterMistIndex].userData.aspectX = 1.65 + speed01 * 1.3;
    this.waterMistPuffs[this.nextWaterMistIndex].userData.aspectY = 0.8 + speed01 * 0.9;
    this.nextWaterMistIndex = (this.nextWaterMistIndex + 1) % this.waterMistPuffs.length;
  }

  private activateWaterSpray(
    position: Vector3,
    heading: number,
    opacity: number,
    width: number,
    length: number,
    lifetime: number,
  ): void {
    const spray = this.waterSprayPuffs[this.nextWaterSprayIndex];
    this.nextWaterSprayIndex = (this.nextWaterSprayIndex + 1) % this.waterSprayPuffs.length;
    this.activateEffect(spray, position, heading, lifetime, opacity, 0.12, 0.88);
    spray.userData.aspectX = width;
    spray.userData.aspectY = length;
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
    const forward = this.effectForward.set(Math.sin(heading), 0, Math.cos(heading));
    const right = this.effectRight.set(Math.cos(heading), 0, -Math.sin(heading));
    const rearCenter = this.effectRearCenter.copy(gameState.truck.position).addScaledVector(forward, -2.65);

    return [
      rearCenter.clone().addScaledVector(right, -1.3),
      rearCenter.clone().addScaledVector(right, 1.3),
    ];
  }

  private getRearWheelEffectPosition(gameState: GameState, sideIndex: number, target: Vector3): Vector3 {
    const heading = gameState.truck.heading;
    const forward = this.effectForward.set(Math.sin(heading), 0, Math.cos(heading));
    const right = this.effectRight.set(Math.cos(heading), 0, -Math.sin(heading));
    const side = sideIndex === 0 ? -1.3 : 1.3;
    return target.copy(gameState.truck.position).addScaledVector(forward, -2.65).addScaledVector(right, side);
  }

  private getLocalEffectPosition(
    origin: Vector3,
    heading: number,
    forwardOffset: number,
    sideOffset: number,
    target: Vector3,
  ): Vector3 {
    const forward = this.effectForward.set(Math.sin(heading), 0, Math.cos(heading));
    const right = this.effectRight.set(Math.cos(heading), 0, -Math.sin(heading));
    return target.copy(origin).addScaledVector(forward, forwardOffset).addScaledVector(right, sideOffset);
  }

  private updateBrakeLights(gameState: GameState, deltaSeconds: number): void {
    const markerIntensity = getMarkerLightIntensity(gameState);
    const truckBrakeIntensity = gameState.lights.brakeLights
      ? tailLightIdleIntensity + brakeLightBoostIntensity
      : markerIntensity;
    const trailerBrakeIntensity = gameState.trailer.attached ? truckBrakeIntensity : 0.16;
    const reverseIntensity = gameState.lights.reverseLights ? 1.25 : 0.08;
    const trailerReverseIntensity = gameState.trailer.attached ? reverseIntensity : 0.04;
    const settle = 1 - Math.exp(-16 * deltaSeconds);

    for (const light of this.truckView.userData.brakeLights ?? []) {
      const broken = light.position.x < 0 ? gameState.lights.brokenLights.rearLeft : gameState.lights.brokenLights.rearRight;
      setEmissiveIntensity(light, broken ? 0.02 : truckBrakeIntensity, settle);
    }

    for (const light of this.trailerView.userData.brakeLights ?? []) {
      const broken = light.position.x < 0
        ? gameState.lights.brokenLights.trailerRearLeft
        : gameState.lights.brokenLights.trailerRearRight;
      setEmissiveIntensity(light, broken ? 0.02 : trailerBrakeIntensity, settle);
    }

    for (const light of this.truckView.userData.reverseLights ?? []) {
      const broken = light.position.x < 0 ? gameState.lights.brokenLights.rearLeft : gameState.lights.brokenLights.rearRight;
      setEmissiveIntensity(light, broken ? 0.02 : reverseIntensity, settle);
    }

    for (const light of this.trailerView.userData.reverseLights ?? []) {
      const broken = light.position.x < 0
        ? gameState.lights.brokenLights.trailerRearLeft
        : gameState.lights.brokenLights.trailerRearRight;
      setEmissiveIntensity(light, broken ? 0.02 : trailerReverseIntensity, settle);
    }

    for (const light of this.truckView.userData.markerLights ?? []) {
      setEmissiveIntensity(light, markerIntensity, settle);
    }

    for (const light of this.trailerView.userData.markerLights ?? []) {
      setEmissiveIntensity(light, gameState.trailer.attached ? markerIntensity : 0.16, settle);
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

  private updateHeadlights(gameState: GameState, deltaSeconds: number): void {
    const mode = gameState.lights.resolvedHeadlightMode;
    const tuning = HEADLIGHT_TUNING[mode];
    const settle = 1 - Math.exp(-14 * deltaSeconds);

    for (const light of this.truckView.userData.headlights ?? []) {
      const broken = light.position.x < 0 ? gameState.lights.brokenLights.frontLeft : gameState.lights.brokenLights.frontRight;
      setEmissiveIntensity(light, broken ? 0.03 : tuning.emissive, settle);
    }

    for (let index = 0; index < this.headlightBeams.length; index += 1) {
      const beam = this.headlightBeams[index];
      const mount = HEADLIGHT_BEAM_MOUNTS[index];
      const side = mount.x < 0 ? -1 : 1;

      const broken = mount.x < 0 ? gameState.lights.brokenLights.frontLeft : gameState.lights.brokenLights.frontRight;
      beam.intensity += ((broken ? 0 : tuning.spotIntensity) - beam.intensity) * settle;
      beam.distance += (tuning.distance - beam.distance) * settle;
      beam.angle += (tuning.angle - beam.angle) * settle;
      beam.penumbra += (tuning.penumbra - beam.penumbra) * settle;
      beam.decay += (tuning.decay - beam.decay) * settle;
      beam.target.position.x += (side * tuning.targetX - beam.target.position.x) * settle;
      beam.target.position.y += (tuning.targetY - beam.target.position.y) * settle;
      beam.target.position.z += (tuning.targetZ - beam.target.position.z) * settle;
    }
  }

  private updateDayNightLighting(gameState: GameState): void {
    const { current, next, blend } = getDayNightFrame(gameState.gameTime);
    const rig = this.lightingRig.userData;

    if (this.scene.background instanceof Color) {
      this.scene.background.copy(this.lerpColor(current.background, next.background, blend));
    }
    if (this.scene.fog instanceof Fog) {
      this.scene.fog.color.copy(this.lerpColor(current.fog, next.fog, blend));
      this.scene.fog.near = MathUtils.lerp(current.fogNear, next.fogNear, blend);
      this.scene.fog.far = MathUtils.lerp(current.fogFar, next.fogFar, blend);
      this.applyWeatherFog(gameState, this.scene.fog);
    }

    rig.sun.color.copy(this.lerpColor(current.sun, next.sun, blend));
    rig.sun.intensity = MathUtils.lerp(current.sunIntensity, next.sunIntensity, blend);
    rig.ambient.color.copy(this.lerpColor(current.ambient, next.ambient, blend));
    rig.ambient.intensity = MathUtils.lerp(current.ambientIntensity, next.ambientIntensity, blend);
    rig.hemisphere.color.copy(this.lerpColor(current.hemiSky, next.hemiSky, blend));
    rig.hemisphere.groundColor.copy(this.lerpColor(current.hemiGround, next.hemiGround, blend));
    rig.hemisphere.intensity = MathUtils.lerp(current.hemiIntensity, next.hemiIntensity, blend);

    const elevation = MathUtils.lerp(current.elevation, next.elevation, blend);
    const azimuth = MathUtils.lerp(current.azimuth, next.azimuth, blend);
    const horizontal = Math.cos(elevation);
    const radius = 118;
    rig.sun.position.set(
      Math.sin(azimuth) * horizontal * radius,
      Math.max(8, Math.sin(elevation) * radius),
      Math.cos(azimuth) * horizontal * radius,
    );
    rig.sunDisc.position.copy(rig.sun.position).multiplyScalar(2.1);
    const sunDiscMaterial = rig.sunDisc.material;
    if (sunDiscMaterial instanceof MeshBasicMaterial) {
      sunDiscMaterial.color.copy(this.lerpColor(current.sun, next.sun, blend));
    }

    const lampPower =
      MathUtils.lerp(current.lampIntensity, next.lampIntensity, blend) *
      NIGHT_VISIBILITY_TUNING.streetLightIntensity;
    this.worldView.userData.setNightLights?.(lampPower);
    this.renderer.toneMappingExposure = MathUtils.lerp(
      NIGHT_VISIBILITY_TUNING.nightExposure,
      1.08,
      MathUtils.clamp(rig.sun.intensity / 2.7, 0, 1),
    );
  }

  private lerpColor(from: string, to: string, blend: number): Color {
    this.colorA.set(from);
    this.colorB.set(to);
    return this.colorMixed.lerpColors(this.colorA, this.colorB, blend);
  }

  private applyWeatherFog(gameState: GameState, fog: Fog): void {
    if (gameState.weather.weatherMode === "clear") {
      return;
    }

    const intensity = gameState.weather.fogIntensity;
    const fogColor = gameState.weather.weatherMode === "rain" ? "#52606a" : "#7d8b99";
    const targetNear = gameState.weather.weatherMode === "rain" ? 52 : 42;
    const targetFar = gameState.weather.weatherMode === "rain" ? 220 : 175;
    fog.color.lerp(this.colorA.set(fogColor), intensity * 0.72);
    fog.near = MathUtils.lerp(fog.near, targetNear, intensity);
    fog.far = MathUtils.lerp(fog.far, targetFar, intensity);

    if (this.scene.background instanceof Color) {
      this.scene.background.lerp(this.colorA.set(fogColor), intensity * 0.28);
    }
  }

  private setupHeadlightBeams(): void {
    for (let index = 0; index < this.headlightBeams.length; index += 1) {
      const beam = this.headlightBeams[index];
      const mount = HEADLIGHT_BEAM_MOUNTS[index];
      const side = mount.x < 0 ? -1 : 1;
      beam.position.set(mount.x, mount.y, mount.z);
      beam.target.position.set(side * 0.72, 0.48, 78);
      beam.castShadow = false;
      this.truckView.add(beam, beam.target);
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
    if (!gameState.truck.engineOn && !gameState.truck.engineStarting) {
      return 0;
    }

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
    const orbitTarget = this.orbitTarget.copy(gameState.truck.position);
    orbitTarget.y += 1.6;

    if (gameState.trailer.attached) {
      this.trailerLookTarget.copy(gameState.trailer.position);
      this.trailerLookTarget.y += 1.4;
      orbitTarget.lerp(this.trailerLookTarget, 0.22);
    }

    const horizontalDistance = Math.cos(this.freeCameraPitch) * this.freeCameraDistance;
    const desiredCameraPosition = this.desiredFreeCameraPosition.set(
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

function rotateOffsetInto(offset: Vector3, sin: number, cos: number, target: Vector3): Vector3 {
  return target.set(
    offset.x * cos + offset.z * sin,
    offset.y,
    -offset.x * sin + offset.z * cos,
  );
}

function countVisible(items: PooledEffect[]): number {
  return items.reduce((count, item) => count + Number(item.visible), 0);
}

function countLights(scene: Scene): number {
  let count = 0;
  scene.traverse((object) => {
    if ("isLight" in object && object.isLight === true) {
      count += 1;
    }
  });
  return count;
}

function setEmissiveIntensity(mesh: Mesh, targetIntensity: number, settle: number): void {
  const material = mesh.material;
  if (material instanceof MeshStandardMaterial) {
    material.emissiveIntensity += (targetIntensity - material.emissiveIntensity) * settle;
  }
}

function getMarkerLightIntensity(gameState: GameState): number {
  if (gameState.lights.resolvedHeadlightMode === "off") {
    return tailLightIdleIntensity;
  }

  if (gameState.lights.resolvedHeadlightMode === "parking") {
    return 0.68;
  }

  return 0.84;
}

function getRainVisualIntensityTarget(elapsedTime: number): number {
  const wave = (Math.sin(elapsedTime * 0.085) + Math.sin(elapsedTime * 0.031 + 1.7) * 0.55 + 1.55) / 3.1;

  if (wave < 0.36) {
    return WEATHER_RENDER_TUNING.rainLightIntensity;
  }

  if (wave < 0.76) {
    return WEATHER_RENDER_TUNING.rainMediumIntensity;
  }

  return WEATHER_RENDER_TUNING.rainHeavyIntensity;
}

function getDayNightFrame(hour: number): {
  current: (typeof DAY_NIGHT_KEYFRAMES)[number];
  next: (typeof DAY_NIGHT_KEYFRAMES)[number];
  blend: number;
} {
  const normalizedHour = MathUtils.euclideanModulo(hour, 24);

  for (let index = 0; index < DAY_NIGHT_KEYFRAMES.length; index += 1) {
    const current = DAY_NIGHT_KEYFRAMES[index];
    const next = DAY_NIGHT_KEYFRAMES[(index + 1) % DAY_NIGHT_KEYFRAMES.length];
    const nextHour = next.hour <= current.hour ? next.hour + 24 : next.hour;
    const testHour = normalizedHour < current.hour ? normalizedHour + 24 : normalizedHour;

    if (testHour >= current.hour && testHour <= nextHour) {
      return {
        current,
        next,
        blend: MathUtils.clamp((testHour - current.hour) / (nextHour - current.hour), 0, 1),
      };
    }
  }

  return {
    current: DAY_NIGHT_KEYFRAMES[0],
    next: DAY_NIGHT_KEYFRAMES[1],
    blend: 0,
  };
}
