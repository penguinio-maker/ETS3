import { MathUtils, Vector3 } from "three";
import type {
  DeliveryResult,
  DeliveryJob,
  GameState,
  InputState,
  MissionState,
  ParkingCheck,
  CouplingAssistState,
  TrailerState,
  TruckState,
  LightsState,
} from "./types";

export const DELIVERY_JOBS: DeliveryJob[] = [
  {
    id: "local-parts",
    title: "Depot Parts Run",
    cargo: "Machine parts",
    distanceMeters: 380,
    reward: 950,
    difficulty: "Easy",
  },
  {
    id: "cold-boxes",
    title: "Cold Storage Transfer",
    cargo: "Refrigerated boxes",
    distanceMeters: 420,
    reward: 1250,
    difficulty: "Normal",
  },
  {
    id: "steel-coils",
    title: "Steel Yard Delivery",
    cargo: "Steel coils",
    distanceMeters: 460,
    reward: 1450,
    difficulty: "Hard",
  },
  {
    id: "warehouse-pallets",
    title: "Warehouse Pallet Shuttle",
    cargo: "Stacked pallets",
    distanceMeters: 400,
    reward: 1100,
    difficulty: "Easy",
  },
  {
    id: "fragile-equipment",
    title: "Fragile Equipment Move",
    cargo: "Packed equipment",
    distanceMeters: 440,
    reward: 1650,
    difficulty: "Hard",
  },
] as const;

const defaultJob = DELIVERY_JOBS[0];

export const VEHICLE_TUNING = {
  acceleration: 7.35,
  trailerAccelerationPenalty: 0.58,
  reverseAcceleration: 4.6,
  brakeForce: 11.8,
  coastDrag: 1.25,
  rollingDrag: 0.034,
  maxForwardSpeed: 26,
  maxReverseSpeed: -5.2,
  truckCollisionHalfWidth: 1.48,
  truckCollisionHalfLength: 4.25,
  truckCollisionCenterOffset: -0.1,
  trailerCollisionHalfWidth: 1.72,
  trailerCollisionHalfLength: 5.18,
  trailerCollisionCenterOffset: -0.95,
  trailerCollisionPushBack: 0.78,
  trailerCollisionSpeedDamping: 0.18,
  hitchAttachDistance: 1.15,
  hitchNearDistance: 2.6,
  hitchAttachAngle: MathUtils.degToRad(28),
  hitchNearAngle: MathUtils.degToRad(55),
  hitchSpeedLimit: 0.55,
  couplingDuration: 0.72,
  couplingSpeedDamping: 0.08,
  wheelbase: 4.8,
  maxSteerAngle: MathUtils.degToRad(30),
  steerSpeed: 1.9,
  steerReturnSpeed: 2.45,
  minSpeedForYaw: 0.08,
  speedSteerReduction: 0.045,
  reverseSteerMultiplier: 0.7,
  reverseSteeringInputScale: 0.82,
  reverseTrailerSteeringInputScale: 0.64,
  reverseMaxSteerAngle: MathUtils.degToRad(24),
  lowSpeedSteeringBoost: 1.32,
  parkingSteeringBoost: 1.48,
  throttleResponse: 1.25,
  brakeResponse: 2.15,
  turnSpeedLoss: 0.34,
  straightLineStability: 0.42,
  stopDeadzone: 0.07,
  parkingApproachRadius: 34,
  parkingThrottleScale: 0.44,
  parkingReverseScale: 0.48,
  parkingBrakeScale: 1.18,
  parkingMaxForwardSpeed: 4.2,
  parkingMaxReverseSpeed: 1.85,
  trailerForwardFollow: 3.1,
  trailerReverseFollow: 2,
  trailerForwardTurnLag: 1.18,
  trailerReverseTurnLag: 1.08,
  trailerReverseFoldAmount: 0.78,
  trailerTurnSpeedAssist: 0.055,
  trailerMaxYawRate: MathUtils.degToRad(42),
  trailerReverseMaxYawRate: MathUtils.degToRad(30),
  trailerLength: 7.75,
  hitchToAxleDistance: 6.9,
  trailerFollowRate: 10.5,
  trailerReverseSensitivity: 0.72,
  trailerHeadingDamping: 8.5,
  trailerMassInfluence: 0.16,
  reverseJackknifeSoftLimit: MathUtils.degToRad(40),
  reverseJackknifeDamping: 2.2,
  parkingReverseAngleSlowdown: 0.55,
  maxJackknifeAngle: MathUtils.degToRad(60),
  idleRpm: 650,
  redlineRpm: 2150,
  shiftUpRpm: 1880,
  shiftDownRpm: 980,
  shiftDuration: 0.42,
  rpmResponse: 5.4,
  gearMaxSpeeds: [0, 5.4, 9.2, 13.4, 17.6, 21.8, 26],
  gearTorque: [0, 1.38, 1.18, 1.02, 0.88, 0.76, 0.66],
  reverseTorque: 0.78,
  shiftTorqueFactor: 0.28,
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
  truckHitchOffset: 2.62,
  trailerKingpinOffset: 4.95,
  trailerPickupHeading: 0,
} as const;

const indicatorBlinkInterval = 0.5;

export class TruckSimulation {
  private readonly state: TruckState = {
    position: missionConfig.startPosition.clone(),
    heading: 0,
    speed: 0,
    throttle: 0,
    braking: 0,
    steering: 0,
    steerAngle: 0,
    gear: 0,
    rpm: VEHICLE_TUNING.idleRpm,
    shifting: false,
  };
  private readonly trailer: TrailerState = {
    position: missionConfig.pickupPosition.clone(),
    heading: missionConfig.trailerPickupHeading,
    attached: false,
    angleToTruck: 0,
    signedAngleToTruck: 0,
  };
  private readonly lights: LightsState = {
    leftIndicator: false,
    rightIndicator: false,
    hazardLights: false,
    indicatorTimer: 0,
    indicatorBlinkOn: false,
    brakeLights: false,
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
    couplingAssist: {
      active: true,
      distance: "bad",
      angle: "bad",
      ready: false,
      inProgress: false,
      progress: 0,
      status: "align",
    },
    result: null,
    job: defaultJob,
  };
  private elapsedSeconds = 0;
  private drivenDistance = 0;
  private balance = 1200;
  private trailerAttachedEvent = false;
  private deliveryCompletedEvent = false;
  private hardBrakeEvent = false;
  private hardBrakeCooldown = 0;
  private shiftTimer = 0;
  private couplingInProgress = false;
  private couplingTimer = 0;
  private trailerAxlePosition = this.getTrailerAxleFromCenter(this.trailer.position, this.trailer.heading);

  public update(deltaSeconds: number, input: InputState): void {
    this.resetFrameEvents(deltaSeconds);

    if (input.reset) {
      this.resetTruck();
    }

    this.updateCouplingSequence(deltaSeconds);
    const previousPosition = this.state.position.clone();
    const previousSpeed = this.state.speed;
    const movementInput = this.couplingInProgress ? getNeutralInput(input) : input;
    this.updateTruck(deltaSeconds, movementInput);
    this.updateLights(deltaSeconds, input, previousSpeed);
    this.resolveTrailerCollision();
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
      lights: this.lights,
    };
  }

  private updateLights(deltaSeconds: number, input: InputState, previousSpeed: number): void {
    if (input.leftIndicator) {
      const next = !this.lights.leftIndicator;
      this.lights.leftIndicator = next;
      this.lights.rightIndicator = false;
      this.lights.hazardLights = false;
      this.lights.indicatorTimer = 0;
    }

    if (input.rightIndicator) {
      const next = !this.lights.rightIndicator;
      this.lights.rightIndicator = next;
      this.lights.leftIndicator = false;
      this.lights.hazardLights = false;
      this.lights.indicatorTimer = 0;
    }

    if (input.hazardLights) {
      const next = !this.lights.hazardLights;
      this.lights.hazardLights = next;
      this.lights.leftIndicator = false;
      this.lights.rightIndicator = false;
      this.lights.indicatorTimer = 0;
    }

    const indicatorsActive = this.lights.leftIndicator || this.lights.rightIndicator || this.lights.hazardLights;
    this.lights.indicatorTimer = indicatorsActive
      ? this.lights.indicatorTimer + deltaSeconds
      : 0;
    this.lights.indicatorBlinkOn =
      indicatorsActive && Math.floor(this.lights.indicatorTimer / indicatorBlinkInterval) % 2 === 0;

    const deceleration = deltaSeconds > 0 ? (previousSpeed - this.state.speed) / deltaSeconds : 0;
    this.lights.brakeLights =
      this.state.braking > 0.16 || (this.state.speed > 1 && deceleration > VEHICLE_TUNING.brakeForce * 0.38);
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
    this.updateSteering(deltaSeconds, input);
    this.updateTransmission(deltaSeconds);
    this.updateTruckSpeed(deltaSeconds);
    this.updateTruckHeading(deltaSeconds);
    this.moveTruck(deltaSeconds);
  }

  private updateSteering(deltaSeconds: number, input: InputState): void {
    const isReversing = this.state.speed < -0.15;
    const reverseInputScale = isReversing
      ? this.trailer.attached
        ? VEHICLE_TUNING.reverseTrailerSteeringInputScale
        : VEHICLE_TUNING.reverseSteeringInputScale
      : 1;
    const steeringInput = MathUtils.clamp(input.steering * reverseInputScale, -1, 1);
    const steerRate = steeringInput === 0
      ? VEHICLE_TUNING.steerReturnSpeed * (isReversing ? 0.92 : 1)
      : VEHICLE_TUNING.steerSpeed * (isReversing ? 0.72 : 1);

    this.state.steering +=
      (steeringInput - this.state.steering) * getResponseBlend(steerRate, deltaSeconds);
    this.state.steering = MathUtils.clamp(this.state.steering, -1, 1);
    this.state.steerAngle = this.getEffectiveSteerAngle();
  }

  private updateTruckSpeed(deltaSeconds: number): void {
    const parkingControl = this.getParkingControl();
    const reverseOrBrakeForce =
      this.state.speed > 0.5
        ? -VEHICLE_TUNING.brakeForce * parkingControl.brakeScale
        : -VEHICLE_TUNING.reverseAcceleration * parkingControl.reverseScale;
    const brakeForce = this.state.braking * reverseOrBrakeForce;
    const massFactor = this.trailer.attached ? VEHICLE_TUNING.trailerAccelerationPenalty : 1;
    const torque = this.getCurrentGearTorque();
    const shiftFactor = this.state.shifting ? VEHICLE_TUNING.shiftTorqueFactor : 1;
    const engineForce =
      this.state.throttle *
      VEHICLE_TUNING.acceleration *
      torque *
      shiftFactor *
      massFactor *
      parkingControl.throttleScale;
    const drag =
      -this.state.speed *
      (VEHICLE_TUNING.coastDrag * 0.1 + Math.abs(this.state.speed) * VEHICLE_TUNING.rollingDrag);
    const turnDrag =
      -this.state.speed *
      Math.abs(this.state.steering) *
      MathUtils.clamp(Math.abs(this.state.speed) / 18, 0, 1) *
      VEHICLE_TUNING.turnSpeedLoss;

    this.state.speed += (engineForce + brakeForce + drag + turnDrag) * deltaSeconds;
    this.applyTrailerMassInfluence(deltaSeconds);
    this.state.speed = MathUtils.clamp(this.state.speed, parkingControl.maxReverseSpeed, parkingControl.maxForwardSpeed);

    if (Math.abs(this.state.speed) < VEHICLE_TUNING.stopDeadzone && this.state.throttle < 0.02 && this.state.braking < 0.02) {
      this.state.speed = 0;
    }

    if (this.state.braking > 0.2 && this.state.speed > 8 && this.hardBrakeCooldown === 0) {
      this.hardBrakeEvent = true;
      this.hardBrakeCooldown = 1.2;
    }
  }

  private updateTransmission(deltaSeconds: number): void {
    this.shiftTimer = Math.max(0, this.shiftTimer - deltaSeconds);
    this.state.shifting = this.shiftTimer > 0;

    if (this.state.speed < -0.25 || (this.state.braking > 0.2 && this.state.speed <= 0.35)) {
      this.setGear(-1);
    } else if (Math.abs(this.state.speed) < 0.18 && this.state.throttle < 0.04 && this.state.braking < 0.04) {
      this.setGear(0);
    } else if (this.state.gear <= 0) {
      this.setGear(1);
    }

    if (this.state.gear > 0 && !this.state.shifting) {
      const maxGear = VEHICLE_TUNING.gearMaxSpeeds.length - 1;
      const currentGear = this.state.gear;
      const currentGearMaxSpeed = VEHICLE_TUNING.gearMaxSpeeds[currentGear];
      const previousGearMaxSpeed = VEHICLE_TUNING.gearMaxSpeeds[Math.max(currentGear - 1, 1)];

      if (this.state.rpm >= VEHICLE_TUNING.shiftUpRpm && currentGear < maxGear) {
        this.setGear(currentGear + 1);
      } else if (
        this.state.rpm <= VEHICLE_TUNING.shiftDownRpm &&
        currentGear > 1 &&
        Math.abs(this.state.speed) < previousGearMaxSpeed * 0.92
      ) {
        this.setGear(currentGear - 1);
      } else if (Math.abs(this.state.speed) > currentGearMaxSpeed * 1.04 && currentGear < maxGear) {
        this.setGear(currentGear + 1);
      }
    }

    const targetRpm = this.getTargetRpm();
    this.state.rpm += (targetRpm - this.state.rpm) * getResponseBlend(VEHICLE_TUNING.rpmResponse, deltaSeconds);
  }

  private setGear(gear: number): void {
    if (this.state.gear === gear) {
      return;
    }

    const wasForwardGear = this.state.gear > 0 && gear > 0;
    this.state.gear = gear;

    if (wasForwardGear) {
      this.shiftTimer = VEHICLE_TUNING.shiftDuration;
      this.state.shifting = true;
      this.state.rpm = Math.max(VEHICLE_TUNING.idleRpm, this.state.rpm * 0.72);
    }
  }

  private getTargetRpm(): number {
    if (this.state.gear === 0) {
      return VEHICLE_TUNING.idleRpm + this.state.throttle * 320;
    }

    if (this.state.gear < 0) {
      const speed01 = MathUtils.clamp(Math.abs(this.state.speed / VEHICLE_TUNING.maxReverseSpeed), 0, 1);
      return VEHICLE_TUNING.idleRpm + speed01 * 720 + this.state.braking * 220;
    }

    const gearMaxSpeed = VEHICLE_TUNING.gearMaxSpeeds[this.state.gear];
    const speed01 = MathUtils.clamp(Math.abs(this.state.speed) / gearMaxSpeed, 0, 1.1);
    const throttleLift = this.state.throttle * 180;
    const shiftDrop = this.state.shifting ? -260 : 0;
    return MathUtils.clamp(
      VEHICLE_TUNING.idleRpm + speed01 * (VEHICLE_TUNING.redlineRpm - VEHICLE_TUNING.idleRpm) + throttleLift + shiftDrop,
      VEHICLE_TUNING.idleRpm,
      VEHICLE_TUNING.redlineRpm,
    );
  }

  private getCurrentGearTorque(): number {
    if (this.state.gear < 0) {
      return VEHICLE_TUNING.reverseTorque;
    }

    if (this.state.gear === 0) {
      return 0;
    }

    return VEHICLE_TUNING.gearTorque[this.state.gear] ?? 0.6;
  }

  private updateTruckHeading(deltaSeconds: number): void {
    const speed = this.state.speed;
    const absSpeed = Math.abs(speed);

    if (absSpeed < VEHICLE_TUNING.minSpeedForYaw) {
      return;
    }

    const speedReduction = 1 / (1 + absSpeed * VEHICLE_TUNING.speedSteerReduction);
    const reverseScale = speed < 0 ? VEHICLE_TUNING.reverseSteerMultiplier : 1;
    const yawRate =
      (speed / VEHICLE_TUNING.wheelbase) *
      Math.tan(this.state.steerAngle) *
      speedReduction *
      reverseScale;

    this.state.heading += yawRate * deltaSeconds;
  }

  private getEffectiveSteerAngle(): number {
    const parkingControl = this.getParkingControl();
    const absSpeed = Math.abs(this.state.speed);
    const lowSpeedSteering = MathUtils.lerp(
      VEHICLE_TUNING.lowSpeedSteeringBoost * parkingControl.steeringScale,
      1,
      MathUtils.clamp(absSpeed / 8, 0, 1),
    );
    const speedReduction = 1 / (1 + absSpeed * VEHICLE_TUNING.speedSteerReduction);

    const maxSteerAngle =
      this.state.speed < -0.15 && this.trailer.attached
        ? VEHICLE_TUNING.reverseMaxSteerAngle
        : VEHICLE_TUNING.maxSteerAngle;
    const rawSteerAngle =
      this.state.steering *
      maxSteerAngle *
      lowSpeedSteering *
      speedReduction;

    return MathUtils.clamp(rawSteerAngle, -maxSteerAngle, maxSteerAngle);
  }

  private getParkingControl() {
    if (this.mission.phase !== "hauling") {
      return {
        throttleScale: 1,
        reverseScale: 1,
        brakeScale: 1,
        steeringScale: 1,
        maxForwardSpeed: VEHICLE_TUNING.maxForwardSpeed,
        maxReverseSpeed: VEHICLE_TUNING.maxReverseSpeed,
      };
    }

    const distanceToDelivery = this.trailer.position.distanceTo(missionConfig.deliveryPosition);
    const parking01 = 1 - MathUtils.clamp(distanceToDelivery / VEHICLE_TUNING.parkingApproachRadius, 0, 1);
    const trailerAngle = Math.abs(shortestAngleDelta(this.trailer.heading, this.state.heading));
    const trailerAngle01 = this.trailer.attached
      ? MathUtils.clamp(
          (trailerAngle - missionConfig.angleReadyLimit) /
            (VEHICLE_TUNING.reverseJackknifeSoftLimit - missionConfig.angleReadyLimit),
          0,
          1,
        )
      : 0;
    const reverseAngleAssist = MathUtils.lerp(
      1,
      VEHICLE_TUNING.parkingReverseAngleSlowdown,
      parking01 * trailerAngle01,
    );

    return {
      throttleScale: MathUtils.lerp(1, VEHICLE_TUNING.parkingThrottleScale, parking01),
      reverseScale: MathUtils.lerp(1, VEHICLE_TUNING.parkingReverseScale, parking01) * reverseAngleAssist,
      brakeScale: MathUtils.lerp(1, VEHICLE_TUNING.parkingBrakeScale, parking01),
      steeringScale: MathUtils.lerp(1, VEHICLE_TUNING.parkingSteeringBoost, parking01),
      maxForwardSpeed: MathUtils.lerp(VEHICLE_TUNING.maxForwardSpeed, VEHICLE_TUNING.parkingMaxForwardSpeed, parking01),
      maxReverseSpeed: -MathUtils.lerp(
        Math.abs(VEHICLE_TUNING.maxReverseSpeed),
        VEHICLE_TUNING.parkingMaxReverseSpeed,
        parking01,
      ) * reverseAngleAssist,
    };
  }

  private moveTruck(deltaSeconds: number): void {
    const forward = new Vector3(Math.sin(this.state.heading), 0, Math.cos(this.state.heading));
    this.state.position.addScaledVector(forward, this.state.speed * deltaSeconds);
  }

  private updateMission(input: InputState): void {
    const targetPosition = this.mission.phase === "pickup" ? this.trailer.position : missionConfig.deliveryPosition;
    const measuredPosition = this.mission.phase === "hauling" ? this.trailer.position : this.state.position;
    const distanceToTarget = measuredPosition.distanceTo(targetPosition);
    const isStoppedForCoupling = Math.abs(this.state.speed) <= VEHICLE_TUNING.hitchSpeedLimit;
    const parkingAssist = this.getParkingAssist(distanceToTarget);
    const couplingAssist = this.getCouplingAssist();
    const canPickup = this.mission.phase === "pickup" && isStoppedForCoupling && couplingAssist.ready && !this.couplingInProgress;
    const canDeliver = this.mission.phase === "hauling" && parkingAssist.ready;
    const canInteract = canPickup || canDeliver;

    this.mission.distanceToTarget = distanceToTarget;
    this.mission.canInteract = canInteract;
    this.mission.parkingAssist = parkingAssist;
    this.mission.couplingAssist = couplingAssist;

    if (this.mission.phase === "pickup") {
      this.mission.message = this.getCouplingHint(couplingAssist, isStoppedForCoupling);
    }

    if (this.mission.phase === "hauling") {
      this.mission.message = this.getDeliveryHint(parkingAssist);
    }

    if (!input.interact || !canInteract) {
      return;
    }

    if (this.mission.phase === "pickup") {
      this.startCoupling();
      return;
    }

    this.mission.phase = "delivered";
    this.mission.cargoAttached = false;
    this.mission.objective = "Delivery complete.";
    this.mission.distanceToTarget = 0;
    this.mission.canInteract = false;
    this.mission.message = "Job done. MVP loop complete.";
    this.balance += this.mission.job.reward;
    this.mission.result = this.createDeliveryResult();
    this.deliveryCompletedEvent = true;
  }

  public startNewDelivery(job: DeliveryJob = this.mission.job): void {
    this.state.position.copy(missionConfig.startPosition);
    this.state.heading = 0;
    this.state.speed = 0;
    this.state.throttle = 0;
    this.state.braking = 0;
    this.state.steering = 0;
    this.state.steerAngle = 0;
    this.state.gear = 0;
    this.state.rpm = VEHICLE_TUNING.idleRpm;
    this.state.shifting = false;
    this.shiftTimer = 0;
    this.couplingInProgress = false;
    this.couplingTimer = 0;
    this.trailer.position.copy(missionConfig.pickupPosition);
    this.trailer.heading = missionConfig.trailerPickupHeading;
    this.trailerAxlePosition = this.getTrailerAxleFromCenter(this.trailer.position, this.trailer.heading);
    this.trailer.attached = false;
    this.trailer.angleToTruck = 0;
    this.trailer.signedAngleToTruck = 0;
    this.elapsedSeconds = 0;
    this.drivenDistance = 0;
    this.mission.phase = "pickup";
    this.mission.job = job;
    this.mission.objective = `Pickup ${job.cargo}.`;
    this.mission.cargoAttached = false;
    this.mission.distanceToTarget = this.trailer.position.distanceTo(this.state.position);
    this.mission.canInteract = false;
    this.mission.message = "Leave the depot and follow the road.";
    this.mission.parkingAssist = this.getParkingAssist(this.mission.distanceToTarget);
    this.mission.couplingAssist = this.getCouplingAssist();
    this.mission.result = null;
  }

  private getCouplingAssist(): CouplingAssistState {
    if (this.mission.phase !== "pickup" || this.trailer.attached) {
      return {
        active: false,
      distance: "bad",
      angle: "bad",
      ready: false,
      inProgress: false,
      progress: 0,
      status: this.trailer.attached ? "attached" : "align",
    };
  }

    const hitchDistance = this.getTruckHitchPosition().distanceTo(this.getTrailerHitchPosition());
    const headingError = Math.abs(shortestAngleDelta(this.state.heading, this.trailer.heading));
    const distance = getCheck(hitchDistance, VEHICLE_TUNING.hitchAttachDistance, VEHICLE_TUNING.hitchNearDistance);
    const angle = getCheck(headingError, VEHICLE_TUNING.hitchAttachAngle, VEHICLE_TUNING.hitchNearAngle);

    return {
      active: true,
      distance,
      angle,
      ready: distance === "ok" && angle === "ok" && !this.couplingInProgress,
      inProgress: this.couplingInProgress,
      progress: this.couplingInProgress
        ? MathUtils.clamp(this.couplingTimer / VEHICLE_TUNING.couplingDuration, 0, 1)
        : 0,
      status: this.couplingInProgress ? "coupling" : distance === "ok" && angle === "ok" ? "ready" : "align",
    };
  }

  private getCouplingHint(couplingAssist: CouplingAssistState, isStoppedForCoupling: boolean): string {
    if (couplingAssist.inProgress) {
      return "Coupling trailer...";
    }

    if (couplingAssist.ready && isStoppedForCoupling) {
      return "Press interaction to couple.";
    }

    if (couplingAssist.distance === "ok" && !isStoppedForCoupling) {
      return "Stop to attach trailer.";
    }

    if (couplingAssist.distance !== "ok") {
      return couplingAssist.distance === "warning" ? "Ease back to the hitch." : "Move closer to the trailer hitch.";
    }

    return couplingAssist.angle === "warning" ? "Straighten up with the hitch." : "Align hitch.";
  }

  private startCoupling(): void {
    this.couplingInProgress = true;
    this.couplingTimer = 0;
    this.state.speed = 0;
    this.state.throttle = 0;
    this.state.braking = 0;
    this.mission.canInteract = false;
    this.mission.message = "Coupling trailer...";
  }

  private updateCouplingSequence(deltaSeconds: number): void {
    if (!this.couplingInProgress) {
      return;
    }

    this.couplingTimer += deltaSeconds;
    this.state.speed *= VEHICLE_TUNING.couplingSpeedDamping;
    this.state.throttle = 0;
    this.state.braking = 0;

    const hitchPosition = this.getTruckHitchPosition();
    const trailerForward = new Vector3(Math.sin(this.trailer.heading), 0, Math.cos(this.trailer.heading));
    this.trailer.position.lerp(
      hitchPosition.clone().addScaledVector(trailerForward, -missionConfig.trailerKingpinOffset),
      getResponseBlend(5.5, deltaSeconds),
    );
    this.trailerAxlePosition = this.getTrailerAxleFromCenter(this.trailer.position, this.trailer.heading);

    if (this.couplingTimer < VEHICLE_TUNING.couplingDuration) {
      return;
    }

    this.couplingInProgress = false;
    this.couplingTimer = 0;
    this.mission.phase = "hauling";
    this.mission.cargoAttached = true;
    this.trailer.attached = true;
    this.trailerAttachedEvent = true;
    this.syncTrailerToHitch();
    this.mission.objective = `Deliver ${this.mission.job.cargo} to the depot.`;
    this.mission.message = "Trailer coupled.";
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
      return parkingAssist.distance === "warning"
        ? "Ease forward into the delivery frame."
        : "Move trailer into the delivery frame.";
    }

    if (parkingAssist.speed !== "ok") {
      return parkingAssist.speed === "warning"
        ? "Creep slower to finish parking."
        : "Slow down before finishing parking.";
    }

    if (this.state.speed < -0.2 && this.trailer.attached && this.trailer.angleToTruck > 34) {
      return "Straighten trailer with small steering inputs.";
    }

    return parkingAssist.angle === "warning"
      ? "Fine tune trailer angle."
      : "Align truck with parking direction.";
  }

  private createDeliveryResult(): DeliveryResult {
    return {
      elapsedSeconds: this.elapsedSeconds,
      distanceMeters: this.drivenDistance,
      reward: this.mission.job.reward,
      balance: this.balance,
    };
  }

  private updateTrailer(deltaSeconds: number): void {
    if (!this.trailer.attached) {
      this.trailer.angleToTruck = 0;
      this.trailer.signedAngleToTruck = 0;
      this.trailerAxlePosition = this.getTrailerAxleFromCenter(this.trailer.position, this.trailer.heading);
      return;
    }

    const hitchPosition = this.getTruckHitchPosition();
    const isReversing = this.state.speed < -0.2;
    const hitchToAxle = this.trailerAxlePosition.clone().sub(hitchPosition);
    const distanceToAxle = hitchToAxle.length();

    if (distanceToAxle < 0.001) {
      this.syncTrailerToHitch();
      return;
    }

    const idealAxlePosition = hitchPosition
      .clone()
      .addScaledVector(hitchToAxle.normalize(), VEHICLE_TUNING.hitchToAxleDistance);
    const followRate = VEHICLE_TUNING.trailerFollowRate + Math.abs(this.state.speed) * 0.32;
    this.trailerAxlePosition.lerp(idealAxlePosition, getResponseBlend(followRate, deltaSeconds));

    const rawHeading = Math.atan2(
      hitchPosition.x - this.trailerAxlePosition.x,
      hitchPosition.z - this.trailerAxlePosition.z,
    );
    const headingDelta = shortestAngleDelta(this.trailer.heading, rawHeading);
    const damping =
      VEHICLE_TUNING.trailerHeadingDamping +
      Math.abs(this.state.speed) * (isReversing ? VEHICLE_TUNING.trailerReverseSensitivity : 0.42);
    const requestedYaw = headingDelta * getResponseBlend(damping, deltaSeconds);
    const maxYawRate = isReversing ? VEHICLE_TUNING.trailerReverseMaxYawRate : VEHICLE_TUNING.trailerMaxYawRate;
    const maxYaw = maxYawRate * deltaSeconds;
    this.trailer.heading += MathUtils.clamp(requestedYaw, -maxYaw, maxYaw);
    const angleToTruck = shortestAngleDelta(this.state.heading, this.trailer.heading);

    if (isReversing) {
      this.applyReverseJackknifeAssist(angleToTruck, deltaSeconds);
    }

    if (Math.abs(angleToTruck) > VEHICLE_TUNING.maxJackknifeAngle) {
      this.trailer.heading =
        this.state.heading + Math.sign(angleToTruck) * VEHICLE_TUNING.maxJackknifeAngle;
      const limitedForward = new Vector3(Math.sin(this.trailer.heading), 0, Math.cos(this.trailer.heading));
      this.trailerAxlePosition.copy(hitchPosition).addScaledVector(limitedForward, -VEHICLE_TUNING.hitchToAxleDistance);
    }

    const trailerForward = new Vector3(Math.sin(this.trailer.heading), 0, Math.cos(this.trailer.heading));
    this.trailer.position.copy(hitchPosition).addScaledVector(trailerForward, -missionConfig.trailerKingpinOffset);
    this.trailerAxlePosition.copy(hitchPosition).addScaledVector(trailerForward, -VEHICLE_TUNING.hitchToAxleDistance);

    const signedAngleToTruck = shortestAngleDelta(this.trailer.heading, this.state.heading);
    this.trailer.signedAngleToTruck = MathUtils.radToDeg(signedAngleToTruck);
    this.trailer.angleToTruck = Math.abs(this.trailer.signedAngleToTruck);
  }

  private applyReverseJackknifeAssist(angleToTruck: number, deltaSeconds: number): void {
    const angle = Math.abs(angleToTruck);
    const danger01 = MathUtils.clamp(
      (angle - VEHICLE_TUNING.reverseJackknifeSoftLimit) /
        (VEHICLE_TUNING.maxJackknifeAngle - VEHICLE_TUNING.reverseJackknifeSoftLimit),
      0,
      1,
    );

    if (danger01 === 0) {
      return;
    }

    this.state.speed +=
      (0 - this.state.speed) *
      getResponseBlend(VEHICLE_TUNING.reverseJackknifeDamping * danger01, deltaSeconds);
  }

  private applyTrailerMassInfluence(deltaSeconds: number): void {
    if (!this.trailer.attached || Math.abs(this.state.speed) < 0.25) {
      return;
    }

    const angle = Math.abs(shortestAngleDelta(this.state.heading, this.trailer.heading));
    const drag = MathUtils.clamp(angle / VEHICLE_TUNING.maxJackknifeAngle, 0, 1) * VEHICLE_TUNING.trailerMassInfluence;
    this.state.speed += (0 - this.state.speed) * drag * deltaSeconds;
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
    this.state.steerAngle = 0;
    this.state.gear = 0;
    this.state.rpm = VEHICLE_TUNING.idleRpm;
    this.state.shifting = false;
    this.shiftTimer = 0;
    this.couplingInProgress = false;
    this.couplingTimer = 0;
    if (this.trailer.attached) {
      this.syncTrailerToHitch();
    }
  }

  private resolveTrailerCollision(): void {
    if (this.trailer.attached || this.mission.phase !== "pickup") {
      return;
    }

    const couplingAssist = this.getCouplingAssist();
    const isHitchApproach =
      couplingAssist.distance !== "bad" && couplingAssist.angle === "ok";

    if (isHitchApproach) {
      return;
    }

    const truckBox = this.getTruckCollisionBox();
    const trailerBox = this.getTrailerCollisionBox();
    const collision = getObbCollision(truckBox, trailerBox);

    if (!collision.hit) {
      return;
    }

    this.state.position.addScaledVector(collision.normal, collision.depth * VEHICLE_TUNING.trailerCollisionPushBack);
    this.state.speed *= VEHICLE_TUNING.trailerCollisionSpeedDamping;
  }

  private getTruckHitchPosition(): Vector3 {
    const truckForward = new Vector3(Math.sin(this.state.heading), 0, Math.cos(this.state.heading));
    return this.state.position.clone().addScaledVector(truckForward, -missionConfig.truckHitchOffset);
  }

  private getTrailerHitchPosition(): Vector3 {
    const trailerForward = new Vector3(Math.sin(this.trailer.heading), 0, Math.cos(this.trailer.heading));
    return this.trailer.position.clone().addScaledVector(trailerForward, missionConfig.trailerKingpinOffset);
  }

  private syncTrailerToHitch(): void {
    const hitchPosition = this.getTruckHitchPosition();
    const trailerForward = new Vector3(Math.sin(this.trailer.heading), 0, Math.cos(this.trailer.heading));
    this.trailer.position.copy(hitchPosition).addScaledVector(trailerForward, -missionConfig.trailerKingpinOffset);
    this.trailerAxlePosition.copy(hitchPosition).addScaledVector(trailerForward, -VEHICLE_TUNING.hitchToAxleDistance);
  }

  private getTrailerAxleFromCenter(center: Vector3, heading: number): Vector3 {
    const trailerForward = new Vector3(Math.sin(heading), 0, Math.cos(heading));
    return center.clone().addScaledVector(
      trailerForward,
      missionConfig.trailerKingpinOffset - VEHICLE_TUNING.hitchToAxleDistance,
    );
  }

  private getTruckCollisionBox(): OrientedBox {
    const forward = new Vector3(Math.sin(this.state.heading), 0, Math.cos(this.state.heading));
    return {
      center: this.state.position.clone().addScaledVector(forward, VEHICLE_TUNING.truckCollisionCenterOffset),
      heading: this.state.heading,
      halfWidth: VEHICLE_TUNING.truckCollisionHalfWidth,
      halfLength: VEHICLE_TUNING.truckCollisionHalfLength,
    };
  }

  private getTrailerCollisionBox(): OrientedBox {
    const forward = new Vector3(Math.sin(this.trailer.heading), 0, Math.cos(this.trailer.heading));
    return {
      center: this.trailer.position.clone().addScaledVector(forward, VEHICLE_TUNING.trailerCollisionCenterOffset),
      heading: this.trailer.heading,
      halfWidth: VEHICLE_TUNING.trailerCollisionHalfWidth,
      halfLength: VEHICLE_TUNING.trailerCollisionHalfLength,
    };
  }
}

type OrientedBox = {
  center: Vector3;
  heading: number;
  halfWidth: number;
  halfLength: number;
};

type CollisionResult = {
  hit: boolean;
  normal: Vector3;
  depth: number;
};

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

function getNeutralInput(input: InputState): InputState {
  return {
    ...input,
    throttle: 0,
    brake: 0,
    steering: 0,
    interact: false,
    reset: false,
  };
}

function getObbCollision(first: OrientedBox, second: OrientedBox): CollisionResult {
  const axes = [
    getRightAxis(first.heading),
    getForwardAxis(first.heading),
    getRightAxis(second.heading),
    getForwardAxis(second.heading),
  ];
  const centerDelta = first.center.clone().sub(second.center);
  let smallestDepth = Number.POSITIVE_INFINITY;
  let smallestAxis = axes[0];

  for (const axis of axes) {
    const firstRadius = getProjectionRadius(first, axis);
    const secondRadius = getProjectionRadius(second, axis);
    const distance = Math.abs(dot2(centerDelta, axis));
    const overlap = firstRadius + secondRadius - distance;

    if (overlap <= 0) {
      return {
        hit: false,
        normal: new Vector3(),
        depth: 0,
      };
    }

    if (overlap < smallestDepth) {
      smallestDepth = overlap;
      smallestAxis = axis;
    }
  }

  if (dot2(centerDelta, smallestAxis) < 0) {
    smallestAxis = smallestAxis.clone().multiplyScalar(-1);
  }

  return {
    hit: true,
    normal: smallestAxis,
    depth: smallestDepth,
  };
}

function getProjectionRadius(box: OrientedBox, axis: Vector3): number {
  return (
    box.halfWidth * Math.abs(dot2(getRightAxis(box.heading), axis)) +
    box.halfLength * Math.abs(dot2(getForwardAxis(box.heading), axis))
  );
}

function getRightAxis(heading: number): Vector3 {
  return new Vector3(Math.cos(heading), 0, -Math.sin(heading));
}

function getForwardAxis(heading: number): Vector3 {
  return new Vector3(Math.sin(heading), 0, Math.cos(heading));
}

function dot2(first: Vector3, second: Vector3): number {
  return first.x * second.x + first.z * second.z;
}

function shortestAngleDelta(from: number, to: number): number {
  return MathUtils.euclideanModulo(to - from + Math.PI, Math.PI * 2) - Math.PI;
}
