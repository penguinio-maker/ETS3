import type { Vector3 } from "three";

export type InputState = {
  throttle: number;
  brake: number;
  steering: number;
  interact: boolean;
  reset: boolean;
  camera: boolean;
  leftIndicator: boolean;
  rightIndicator: boolean;
  hazardLights: boolean;
  lightToggle: boolean;
  weatherToggle: boolean;
  engineToggle: boolean;
  parkingBrake: boolean;
  repair: boolean;
};

export type TruckDamageState = {
  chassisDamage: number;
  engineDamage: number;
  steeringDamage: number;
  lightingDamage: number;
};

export type TrailerDamageState = {
  trailerDamage: number;
};

export type BrokenLightsState = {
  frontLeft: boolean;
  frontRight: boolean;
  rearLeft: boolean;
  rearRight: boolean;
  trailerRearLeft: boolean;
  trailerRearRight: boolean;
};

export type TruckState = {
  position: Vector3;
  heading: number;
  speed: number;
  throttle: number;
  braking: number;
  steering: number;
  steerAngle: number;
  gear: number;
  rpm: number;
  shifting: boolean;
  damage: number;
  engineOn: boolean;
  engineStarting: boolean;
  engineStartTimer: number;
  parkingBrakeOn: boolean;
  driveBlockReason: "none" | "engine" | "parkingBrake";
  damageState: TruckDamageState;
};

export type TrailerState = {
  position: Vector3;
  heading: number;
  attached: boolean;
  angleToTruck: number;
  signedAngleToTruck: number;
  damageState: TrailerDamageState;
};

export type MissionPhase = "pickup" | "hauling" | "delivered";

export type ParkingCheck = "ok" | "warning" | "bad";

export type ParkingAssistState = {
  active: boolean;
  distance: ParkingCheck;
  speed: ParkingCheck;
  angle: ParkingCheck;
  ready: boolean;
};

export type CouplingAssistState = {
  active: boolean;
  distance: ParkingCheck;
  angle: ParkingCheck;
  ready: boolean;
  inProgress: boolean;
  progress: number;
  status: "align" | "ready" | "coupling" | "attached";
};

export type DeliveryResult = {
  elapsedSeconds: number;
  distanceMeters: number;
  reward: number;
  balance: number;
};

export type DeliveryJob = {
  id: string;
  title: string;
  cargo: string;
  distanceMeters: number;
  reward: number;
  difficulty: "Easy" | "Normal" | "Hard";
};

export type MissionState = {
  phase: MissionPhase;
  job: DeliveryJob;
  objective: string;
  cargoAttached: boolean;
  distanceToTarget: number;
  canInteract: boolean;
  message: string;
  parkingAssist: ParkingAssistState;
  couplingAssist: CouplingAssistState;
  result: DeliveryResult | null;
};

export type GameEvents = {
  trailerAttached: boolean;
  deliveryCompleted: boolean;
  hardBrake: boolean;
  trailerImpact: boolean;
  engineStarted: boolean;
  engineStopped: boolean;
  parkingBrakeToggled: boolean;
  repaired: boolean;
  collisionImpact: boolean;
};

export type LightsState = {
  leftIndicator: boolean;
  rightIndicator: boolean;
  hazardLights: boolean;
  indicatorTimer: number;
  indicatorBlinkOn: boolean;
  brakeLights: boolean;
  reverseLights: boolean;
  headlights: boolean;
  headlightMode: HeadlightMode;
  resolvedHeadlightMode: ResolvedHeadlightMode;
  autoHeadlights: boolean;
  brokenLights: BrokenLightsState;
};

export type HeadlightMode = "off" | "parking" | "low" | "high";
export type ResolvedHeadlightMode = HeadlightMode;

export type WeatherMode = "clear" | "fog" | "rain";

export type WeatherState = {
  weatherMode: WeatherMode;
  rainIntensity: number;
  fogIntensity: number;
  wetness: number;
};

export type GameState = {
  truck: TruckState;
  trailer: TrailerState;
  mission: MissionState;
  events: GameEvents;
  lights: LightsState;
  weather: WeatherState;
  gameTime: number;
};
