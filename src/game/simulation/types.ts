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
};

export type TrailerState = {
  position: Vector3;
  heading: number;
  attached: boolean;
  angleToTruck: number;
  signedAngleToTruck: number;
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
};

export type LightsState = {
  leftIndicator: boolean;
  rightIndicator: boolean;
  hazardLights: boolean;
  indicatorTimer: number;
  indicatorBlinkOn: boolean;
  brakeLights: boolean;
};

export type GameState = {
  truck: TruckState;
  trailer: TrailerState;
  mission: MissionState;
  events: GameEvents;
  lights: LightsState;
};
