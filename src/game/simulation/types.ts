import type { Vector3 } from "three";

export type InputState = {
  throttle: number;
  brake: number;
  steering: number;
  interact: boolean;
  reset: boolean;
  camera: boolean;
};

export type TruckState = {
  position: Vector3;
  heading: number;
  speed: number;
  throttle: number;
  braking: number;
  steering: number;
};

export type TrailerState = {
  position: Vector3;
  heading: number;
  attached: boolean;
  angleToTruck: number;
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

export type DeliveryResult = {
  elapsedSeconds: number;
  distanceMeters: number;
  reward: number;
  balance: number;
};

export type MissionState = {
  phase: MissionPhase;
  objective: string;
  cargoAttached: boolean;
  distanceToTarget: number;
  canInteract: boolean;
  message: string;
  parkingAssist: ParkingAssistState;
  result: DeliveryResult | null;
};

export type GameEvents = {
  trailerAttached: boolean;
  deliveryCompleted: boolean;
  hardBrake: boolean;
};

export type GameState = {
  truck: TruckState;
  trailer: TrailerState;
  mission: MissionState;
  events: GameEvents;
};
