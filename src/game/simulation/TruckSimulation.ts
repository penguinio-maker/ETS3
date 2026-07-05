import { MathUtils, Vector3 } from "three";
import type {
  DeliveryResult,
  GameState,
  InputState,
  MissionState,
  ParkingCheck,
  TrailerState,
  TruckState,
} from "./types";

export const VEHICLE_TUNING = {
  acceleration: 8.2,
  trailerAccelerationPenalty: 0.62,
  reverseAcceleration: 4.6,
  brakeForce: 14.5,
  coastDrag: 1.75,
  rollingDrag: 0.043,
  maxForwardSpeed: 26,
  maxReverseSpeed: -5.2,
  steeringRate: 0.72,
  steeringSpeedFade: 0.032,
  steeringReturnRate: 3.8,
  throttleResponse: 1.7,
  brakeResponse: 2.9,
  trailerForwardFollow: 3.1,
  trailerReverseFollow: 2,
  trailerForwardTurnLag: 2.25,
  trailerReverseTurnLag: 1.35,
  trailerReverseFoldAmount: 0.85,
  maxJackknifeAngle: MathUtils.degToRad(72),
} as const;

const missionConfig = {
  startPosition: new Vector3(-10, 0, -12),
  pickupPosition: new Vector3(-4.2, 0, 46),
  deliveryPosition: new Vector3(4.2, 0, 330),
  attachRadius: 8,
  deliveryReadyRadius: 7,
  deliveryWarningRadius: 12,
  parkingSpeedLimit: 2.2,
  parkingWarningSpeed: 5.5,
  deliveryHeading: 0,
  angleReadyLimit: MathUtils.degToRad(18),
  angleWarningLimit: MathUtils.degToRad(38),
  deliveryReward: 1200,
  trailerFollowDistance: 7.8,
  trailerPickupHeading: 0,
} as const;

export class TruckSimulation {
  private readonly state: TruckState = {
    position: missionConfig.startPosition.clone(),
    heading: 0,
    speed: 0,
    throttle: 0,
    braking: 0,
    steering: 0,
  };
  private readonly trailer: TrailerState = {
    position: missionConfig.pickupPosition.clone(),
    heading: missionConfig.trailerPickupHeading,
    attached: false,
    angleToTruck: 0,
  };
  private readonly mission: MissionState = {
    phase: "pickup",
    objective: "Leave the depot and drive to pickup.",
    cargoAttached: false,
    distanceToTarget: 0,
    canInteract: false,
    message: "Leave the depot and follow the road.",
    parkingAssist: {
      active: false,
      distance: "bad",
      speed: "bad",
      angle: "bad",
      ready: false,
    },
    result: null,
  };
  private elapsedSeconds = 0;
  private drivenDistance = 0;
  private balance = 1200;
  private trailerAttachedEvent = false;
  private deliveryCompletedEvent = false;
  private hardBrakeEvent = false;
  private hardBrakeCooldown = 0;

  public update(deltaSeconds: number, input: InputState): void {
    this.resetFrameEvents(deltaSeconds);

    if (input.reset) {
      this.resetTruck();
    }

    const previousPosition = this.state.position.clone();
    this.updateTruck(deltaSeconds, input);
    this.keepTruckNearRoad();
    this.updateTrailer(deltaSeconds);
    this.elapsedSeconds += deltaSeconds;
    this.drivenDistance += previousPosition.distanceTo(this.state.position);
    this.updateMission(input);
  }

  public getState(): GameState {
    return {
      truck: this.state,
      trailer: this.trailer,
      mission: this.mission,
      events: {
        trailerAttached: this.trailerAttachedEvent,
        deliveryCompleted: this.deliveryCompletedEvent,
        hardBrake: this.hardBrakeEvent,
      },
    };
  }

  private resetFrameEvents(deltaSeconds: number): void {
    this.trailerAttachedEvent = false;
    this.deliveryCompletedEvent = false;
    this.hardBrakeEvent = false;
    this.hardBrakeCooldown = Math.max(0, this.hardBrakeCooldown - deltaSeconds);
  }

  private updateTruck(deltaSeconds: number, input: InputState): void {
    this.state.throttle += (input.throttle - this.state.throttle) * getResponseBlend(VEHICLE_TUNING.throttleResponse, deltaSeconds);
    this.state.braking += (input.brake - this.state.braking) * getResponseBlend(VEHICLE_TUNING.brakeResponse, deltaSeconds);
    const steeringRate = input.steering === 0 ? VEHICLE_TUNING.steeringReturnRate : VEHICLE_TUNING.steeringReturnRate * 0.72;
    this.state.steering += (input.steering - this.state.steering) * getResponseBlend(steeringRate, deltaSeconds);
    this.updateTruckSpeed(deltaSeconds);
    this.updateTruckHeading(deltaSeconds);
    this.moveTruck(deltaSeconds);
  }

  private updateTruckSpeed(deltaSeconds: number): void {
    const reverseOrBrakeForce =
      this.state.speed > 0.5 ? -VEHICLE_TUNING.brakeForce : -VEHICLE_TUNING.reverseAcceleration;
    const brakeForce = this.state.braking * reverseOrBrakeForce;
    const massFactor = this.trailer.attached ? VEHICLE_TUNING.trailerAccelerationPenalty : 1;
    const engineForce = this.state.throttle * VEHICLE_TUNING.acceleration * massFactor;
    const drag =
      -this.state.speed *
      (VEHICLE_TUNING.coastDrag * 0.1 + Math.abs(this.state.speed) * VEHICLE_TUNING.rollingDrag);

    this.state.speed += (engineForce + brakeForce + drag) * deltaSeconds;
    this.state.speed = MathUtils.clamp(
      this.state.speed,
      VEHICLE_TUNING.maxReverseSpeed,
      VEHICLE_TUNING.maxForwardSpeed,
    );

    if (Math.abs(this.state.speed) < 0.04 && this.state.throttle < 0.02 && this.state.braking < 0.02) {
      this.state.speed = 0;
    }

    if (this.state.braking > 0.2 && this.state.speed > 8 && this.hardBrakeCooldown === 0) {
      this.hardBrakeEvent = true;
      this.hardBrakeCooldown = 1.2;
    }
  }

  private updateTruckHeading(deltaSeconds: number): void {
    const steeringGrip = MathUtils.clamp(
      1 - Math.abs(this.state.speed) * VEHICLE_TUNING.steeringSpeedFade,
      0.18,
      1,
    );
    this.state.heading +=
      this.state.steering *
      VEHICLE_TUNING.steeringRate *
      steeringGrip *
      Math.sign(this.state.speed || 1) *
      deltaSeconds;
  }

  private moveTruck(deltaSeconds: number): void {
    const forward = new Vector3(Math.sin(this.state.heading), 0, Math.cos(this.state.heading));
    this.state.position.addScaledVector(forward, this.state.speed * deltaSeconds);
  }

  private updateMission(input: InputState): void {
    const targetPosition = this.mission.phase === "pickup" ? this.trailer.position : missionConfig.deliveryPosition;
    const measuredPosition = this.mission.phase === "hauling" ? this.trailer.position : this.state.position;
    const distanceToTarget = measuredPosition.distanceTo(targetPosition);
    const isParked = Math.abs(this.state.speed) <= missionConfig.parkingSpeedLimit;
    const parkingAssist = this.getParkingAssist(distanceToTarget);
    const canPickup = this.mission.phase === "pickup" && distanceToTarget <= missionConfig.attachRadius && isParked;
    const canDeliver = this.mission.phase === "hauling" && parkingAssist.ready;
    const canInteract = canPickup || canDeliver;

    this.mission.distanceToTarget = distanceToTarget;
    this.mission.canInteract = canInteract;
    this.mission.parkingAssist = parkingAssist;

    if (this.mission.phase === "pickup") {
      this.mission.message = canPickup
        ? "Press E to attach trailer."
        : "Drive close to the trailer and stop.";
    }

    if (this.mission.phase === "hauling") {
      this.mission.message = this.getDeliveryHint(parkingAssist);
    }

    if (!input.interact || !canInteract) {
      return;
    }

    if (this.mission.phase === "pickup") {
      this.mission.phase = "hauling";
      this.mission.cargoAttached = true;
      this.trailer.attached = true;
      this.trailerAttachedEvent = true;
      this.mission.objective = "Take the loaded trailer to the depot.";
      this.mission.message = "Trailer attached. Keep it smooth.";
      return;
    }

    this.mission.phase = "delivered";
    this.mission.cargoAttached = false;
    this.mission.objective = "Delivery complete.";
    this.mission.distanceToTarget = 0;
    this.mission.canInteract = false;
    this.mission.message = "Job done. MVP loop complete.";
    this.balance += missionConfig.deliveryReward;
    this.mission.result = this.createDeliveryResult();
    this.deliveryCompletedEvent = true;
  }

  public startNewDelivery(): void {
    this.state.position.copy(missionConfig.startPosition);
    this.state.heading = 0;
    this.state.speed = 0;
    this.state.throttle = 0;
    this.state.braking = 0;
    this.state.steering = 0;
    this.trailer.position.copy(missionConfig.pickupPosition);
    this.trailer.heading = missionConfig.trailerPickupHeading;
    this.trailer.attached = false;
    this.trailer.angleToTruck = 0;
    this.elapsedSeconds = 0;
    this.drivenDistance = 0;
    this.mission.phase = "pickup";
    this.mission.objective = "Leave the depot and drive to pickup.";
    this.mission.cargoAttached = false;
    this.mission.distanceToTarget = this.trailer.position.distanceTo(this.state.position);
    this.mission.canInteract = false;
    this.mission.message = "Leave the depot and follow the road.";
    this.mission.parkingAssist = this.getParkingAssist(this.mission.distanceToTarget);
    this.mission.result = null;
  }

  private getParkingAssist(distanceToTarget: number) {
    const speed = Math.abs(this.state.speed);
    const deliveryActorHeading = this.mission.phase === "hauling" ? this.trailer.heading : this.state.heading;
    const angleError = Math.abs(
      MathUtils.euclideanModulo(deliveryActorHeading - missionConfig.deliveryHeading + Math.PI, Math.PI * 2) - Math.PI,
    );
    const distance = getCheck(distanceToTarget, missionConfig.deliveryReadyRadius, missionConfig.deliveryWarningRadius);
    const speedCheck = getCheck(speed, missionConfig.parkingSpeedLimit, missionConfig.parkingWarningSpeed);
    const angle = getCheck(angleError, missionConfig.angleReadyLimit, missionConfig.angleWarningLimit);

    return {
      active: this.mission.phase === "hauling" || this.mission.phase === "delivered",
      distance,
      speed: speedCheck,
      angle,
      ready: this.mission.phase === "hauling" && distance === "ok" && speedCheck === "ok" && angle === "ok",
    };
  }

  private getDeliveryHint(parkingAssist: MissionState["parkingAssist"]): string {
    if (parkingAssist.ready) {
      return "Press E to finish delivery.";
    }

    if (parkingAssist.distance !== "ok") {
      return "Park inside the delivery frame.";
    }

    if (parkingAssist.speed !== "ok") {
      return "Slow down to finish parking.";
    }

    return "Align truck with parking direction.";
  }

  private createDeliveryResult(): DeliveryResult {
    return {
      elapsedSeconds: this.elapsedSeconds,
      distanceMeters: this.drivenDistance,
      reward: missionConfig.deliveryReward,
      balance: this.balance,
    };
  }

  private updateTrailer(deltaSeconds: number): void {
    if (!this.trailer.attached) {
      this.trailer.angleToTruck = 0;
      return;
    }

    const truckForward = new Vector3(Math.sin(this.state.heading), 0, Math.cos(this.state.heading));
    const targetPosition = this.state.position.clone().addScaledVector(truckForward, -missionConfig.trailerFollowDistance);
    const isReversing = this.state.speed < -0.2;
    const followRate = isReversing ? VEHICLE_TUNING.trailerReverseFollow : VEHICLE_TUNING.trailerForwardFollow;
    const followBlend = getResponseBlend(followRate, deltaSeconds);
    this.trailer.position.lerp(targetPosition, followBlend);

    const delta = this.state.position.clone().sub(this.trailer.position);
    const hitchHeading = Math.atan2(delta.x, delta.z);
    const desiredHeading = isReversing
      ? this.state.heading - this.state.steering * VEHICLE_TUNING.trailerReverseFoldAmount
      : hitchHeading;
    const headingDelta = shortestAngleDelta(this.trailer.heading, desiredHeading);
    const turnRate = isReversing ? VEHICLE_TUNING.trailerReverseTurnLag : VEHICLE_TUNING.trailerForwardTurnLag;
    this.trailer.heading += headingDelta * getResponseBlend(turnRate, deltaSeconds);
    const angleToTruck = shortestAngleDelta(this.state.heading, this.trailer.heading);

    if (Math.abs(angleToTruck) > VEHICLE_TUNING.maxJackknifeAngle) {
      this.trailer.heading =
        this.state.heading + Math.sign(angleToTruck) * VEHICLE_TUNING.maxJackknifeAngle;
    }

    this.trailer.angleToTruck = MathUtils.radToDeg(
      Math.abs(shortestAngleDelta(this.trailer.heading, this.state.heading)),
    );
  }

  private keepTruckNearRoad(): void {
    const roadLimit = 34;

    if (Math.abs(this.state.position.x) <= roadLimit) {
      return;
    }

    this.state.position.x = MathUtils.clamp(this.state.position.x, -roadLimit, roadLimit);
    this.state.speed *= 0.82;
  }

  private resetTruck(): void {
    this.state.position.set(0, 0, Math.max(0, this.state.position.z - 12));
    this.state.heading = 0;
    this.state.speed = 0;
    this.state.throttle = 0;
    this.state.braking = 0;
    this.state.steering = 0;
  }
}

function getCheck(value: number, okLimit: number, warningLimit: number): ParkingCheck {
  if (value <= okLimit) {
    return "ok";
  }

  if (value <= warningLimit) {
    return "warning";
  }

  return "bad";
}

function getResponseBlend(rate: number, deltaSeconds: number): number {
  return 1 - Math.exp(-rate * deltaSeconds);
}

function shortestAngleDelta(from: number, to: number): number {
  return MathUtils.euclideanModulo(to - from + Math.PI, Math.PI * 2) - Math.PI;
}
