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
  WeatherMode,
  WeatherState,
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
  trailerImpactSpeedDamping: 0.12,
  trailerImpactContactDamping: 0.42,
  trailerImpactBounceDistance: 0.42,
  trailerImpactDamageMultiplier: 2.8,
  trailerImpactCooldown: 0.55,
  garageCollisionCenterX: -2,
  garageCollisionCenterZ: -29,
  garageCollisionHalfWidth: 27,
  garageCollisionHalfLength: 12,
  garageImpactContactDamping: 0.18,
  garageImpactBounceDistance: 0.34,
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
  stopDeadzone: 0.07,
  parkingApproachRadius: 34,
  parkingThrottleScale: 0.44,
  parkingReverseScale: 0.48,
  parkingBrakeScale: 1.18,
  parkingMaxForwardSpeed: 4.2,
  parkingMaxReverseSpeed: 1.85,
  trailerMaxYawRate: MathUtils.degToRad(68),
  trailerReverseMaxYawRate: MathUtils.degToRad(38),
  hitchToAxleDistance: 6.9,
  trailerFollowRate: 8.2,
  trailerReverseSensitivity: 0.72,
  trailerHeadingDamping: 12.5,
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
  engineStartDuration: 1.35,
  engineStopSpeedLimit: 0.35,
  parkingBrakeDecel: 18,
  parkingBrakeStopThreshold: 0.06,
  collisionDamageMultiplier: 3.4,
  steeringDamageInfluence: 0.1,
  engineDamageInfluence: 0.3,
  lightBreakThreshold: 12,
  maxSteeringOffset: 0.075,
  repairKey: "Shift+R",
} as const;

const missionConfig = {
  startPosition: new Vector3(-4, 0, -10),
  pickupPosition: new Vector3(18, 0, -6),
  deliveryPosition: new Vector3(30, 0, -24),
  deliveryReadyRadius: 7,
  deliveryWarningRadius: 12,
  parkingSpeedLimit: 2.2,
  parkingWarningSpeed: 5.5,
  deliveryHeading: 0,
  angleReadyLimit: MathUtils.degToRad(18),
  angleWarningLimit: MathUtils.degToRad(38),
  truckHitchOffset: 2.62,
  trailerKingpinOffset: 4.95,
  trailerPickupHeading: 0,
} as const;

const indicatorBlinkInterval = 0.5;
export const GAME_TIME_TUNING = {
  defaultStartHour: 8.25,
  minutesPerRealSecond: 8,
  nightStartHour: 19,
  nightEndHour: 6.25,
} as const;
export const WEATHER_TUNING = {
  rainIntensity: 1,
  fogIntensity: 1,
  fogDensityClear: 0,
  fogDensityFog: 0.72,
  fogDensityRain: 0.36,
  wetRoadDarkness: 0.32,
  wetRoadRoughness: 0.34,
  rainGripMultiplier: 0.9,
  rainBrakeMultiplier: 0.86,
  wetnessRiseSpeed: 0.42,
  wetnessDrySpeed: 0.18,
  maxWetness: 1,
} as const;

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
    rpm: 0,
    shifting: false,
    damage: 0,
    damageState: {
      chassisDamage: 0,
      engineDamage: 0,
      steeringDamage: 0,
      lightingDamage: 0,
    },
    engineOn: false,
    engineStarting: false,
    engineStartTimer: 0,
    parkingBrakeOn: true,
    driveBlockReason: "none",
  };
  private readonly trailer: TrailerState = {
    position: missionConfig.pickupPosition.clone(),
    heading: missionConfig.trailerPickupHeading,
    attached: false,
    angleToTruck: 0,
    signedAngleToTruck: 0,
    damageState: {
      trailerDamage: 0,
    },
  };
  private readonly lights: LightsState = {
    leftIndicator: false,
    rightIndicator: false,
    hazardLights: false,
    indicatorTimer: 0,
    indicatorBlinkOn: false,
    brakeLights: false,
    reverseLights: false,
    headlights: false,
    headlightMode: "off",
    resolvedHeadlightMode: "off",
    autoHeadlights: true,
    brokenLights: {
      frontLeft: false,
      frontRight: false,
      rearLeft: false,
      rearRight: false,
      trailerRearLeft: false,
      trailerRearRight: false,
    },
  };
  private readonly weather: WeatherState = {
    weatherMode: "clear",
    rainIntensity: 0,
    fogIntensity: 0,
    wetness: 0,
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
  private gameTime: number = GAME_TIME_TUNING.defaultStartHour;
  private minutesPerRealSecond: number = GAME_TIME_TUNING.minutesPerRealSecond;
  private balance = 1200;
  private trailerAttachedEvent = false;
  private deliveryCompletedEvent = false;
  private hardBrakeEvent = false;
  private trailerImpactEvent = false;
  private engineStartedEvent = false;
  private engineStoppedEvent = false;
  private parkingBrakeToggledEvent = false;
  private repairedEvent = false;
  private collisionImpactEvent = false;
  private hardBrakeCooldown = 0;
  private trailerImpactCooldown = 0;
  private shiftTimer = 0;
  private couplingInProgress = false;
  private couplingTimer = 0;
  private readonly truckForward = new Vector3();
  private readonly trailerForward = new Vector3();
  private readonly truckHitchPosition = new Vector3();
  private readonly trailerHitchPosition = new Vector3();
  private readonly trailerAxleTarget = new Vector3();
  private readonly trailerAxleDirection = new Vector3();
  private readonly collisionCenter = new Vector3();
  private trailerAxlePosition = this.getTrailerAxleFromCenter(this.trailer.position, this.trailer.heading);

  public update(deltaSeconds: number, input: InputState): void {
    this.resetFrameEvents(deltaSeconds);

    if (input.reset) {
      this.resetTruck();
    }

    if (input.repair) {
      this.repairVehicle();
    }

    this.updateCouplingSequence(deltaSeconds);
    this.updateEngineAndBrakeSystems(deltaSeconds, input);
    const previousX = this.state.position.x;
    const previousY = this.state.position.y;
    const previousZ = this.state.position.z;
    const previousSpeed = this.state.speed;
    const movementInput = this.getVehicleInput(input);
    this.updateTruck(deltaSeconds, movementInput);
    this.updateLights(deltaSeconds, input, previousSpeed);
    this.resolveTrailerCollision(deltaSeconds, previousSpeed);
    this.resolveGarageCollision(deltaSeconds, previousSpeed);
    this.keepTruckNearRoad();
    this.updateTrailer(deltaSeconds);
    this.updateGameTime(deltaSeconds);
    this.updateWeatherState(deltaSeconds);
    this.elapsedSeconds += deltaSeconds;
    this.drivenDistance += Math.hypot(
      this.state.position.x - previousX,
      this.state.position.y - previousY,
      this.state.position.z - previousZ,
    );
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
        trailerImpact: this.trailerImpactEvent,
        engineStarted: this.engineStartedEvent,
        engineStopped: this.engineStoppedEvent,
        parkingBrakeToggled: this.parkingBrakeToggledEvent,
        repaired: this.repairedEvent,
        collisionImpact: this.collisionImpactEvent,
      },
      lights: this.lights,
      weather: this.weather,
      gameTime: this.gameTime,
    };
  }

  public setTimeSpeed(minutesPerRealSecond: number): void {
    this.minutesPerRealSecond = MathUtils.clamp(minutesPerRealSecond, 0, 30);
  }

  public setGameTime(hour: number): void {
    this.gameTime = normalizeHour(hour);
    this.updateResolvedHeadlightMode();
  }

  public setAutoHeadlightsEnabled(enabled: boolean): void {
    this.lights.autoHeadlights = enabled;
    this.updateResolvedHeadlightMode();
  }

  public setWeatherMode(mode: WeatherMode): void {
    this.weather.weatherMode = mode;
  }

  private updateLights(deltaSeconds: number, input: InputState, previousSpeed: number): void {
    if (input.weatherToggle) {
      this.setWeatherMode(nextWeatherMode(this.weather.weatherMode));
    }

    if (input.lightToggle) {
      this.lights.headlightMode = nextHeadlightMode(this.lights.headlightMode);
      this.lights.autoHeadlights = false;
    }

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
    this.lights.reverseLights = this.state.speed < -0.18 || (this.state.gear < 0 && this.state.braking > 0.1);
    this.updateResolvedHeadlightMode();
  }

  private updateGameTime(deltaSeconds: number): void {
    this.gameTime = normalizeHour(this.gameTime + (this.minutesPerRealSecond / 60) * deltaSeconds);
    this.updateResolvedHeadlightMode();
  }

  private updateResolvedHeadlightMode(): void {
    const autoMode = this.lights.autoHeadlights && isNightHour(this.gameTime) ? "low" : "off";
    this.lights.resolvedHeadlightMode = this.lights.autoHeadlights ? autoMode : this.lights.headlightMode;
    this.lights.headlights =
      this.lights.resolvedHeadlightMode === "low" || this.lights.resolvedHeadlightMode === "high";
  }

  private resetFrameEvents(deltaSeconds: number): void {
    this.trailerAttachedEvent = false;
    this.deliveryCompletedEvent = false;
    this.hardBrakeEvent = false;
    this.trailerImpactEvent = false;
    this.engineStartedEvent = false;
    this.engineStoppedEvent = false;
    this.parkingBrakeToggledEvent = false;
    this.repairedEvent = false;
    this.collisionImpactEvent = false;
    this.hardBrakeCooldown = Math.max(0, this.hardBrakeCooldown - deltaSeconds);
    this.trailerImpactCooldown = Math.max(0, this.trailerImpactCooldown - deltaSeconds);
  }

  private updateEngineAndBrakeSystems(deltaSeconds: number, input: InputState): void {
    if (input.engineToggle) {
      this.toggleEngine();
    }

    if (input.parkingBrake) {
      this.state.parkingBrakeOn = !this.state.parkingBrakeOn;
      this.parkingBrakeToggledEvent = true;
    }

    if (!this.state.engineStarting) {
      return;
    }

    this.state.engineStartTimer = Math.max(0, this.state.engineStartTimer - deltaSeconds);

    if (this.state.engineStartTimer > 0) {
      return;
    }

    this.state.engineStarting = false;
    this.state.engineOn = true;
    this.engineStartedEvent = true;
  }

  private toggleEngine(): void {
    if (this.state.engineStarting) {
      return;
    }

    if (!this.state.engineOn) {
      this.state.engineStarting = true;
      this.state.engineStartTimer = VEHICLE_TUNING.engineStartDuration;
      return;
    }

    if (Math.abs(this.state.speed) > VEHICLE_TUNING.engineStopSpeedLimit) {
      return;
    }

    this.state.engineOn = false;
    this.state.throttle = 0;
    this.state.braking = 0;
    this.state.gear = 0;
    this.state.rpm = 0;
    this.engineStoppedEvent = true;
  }

  private getVehicleInput(input: InputState): InputState {
    if (this.couplingInProgress) {
      this.state.driveBlockReason = "none";
      return getNeutralInput(input);
    }

    const engineBlocksDrive = !this.state.engineOn || this.state.engineStarting;
    const parkingBrakeBlocksDrive = this.state.parkingBrakeOn;
    const wantsDrive = input.throttle > 0 || input.brake > 0;

    this.state.driveBlockReason = "none";

    if (!engineBlocksDrive && !parkingBrakeBlocksDrive) {
      return input;
    }

    if (wantsDrive) {
      this.state.driveBlockReason = engineBlocksDrive ? "engine" : "parkingBrake";
    }

    return {
      ...input,
      throttle: 0,
      brake: 0,
    };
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
        ? -VEHICLE_TUNING.brakeForce * parkingControl.brakeScale * this.getWeatherBrakeMultiplier()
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
      this.getEngineDamagePowerFactor() *
      this.getWeatherGripMultiplier() *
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
    this.applyParkingBrake(deltaSeconds);
    this.applyTrailerMassInfluence(deltaSeconds);
    const maxSpeedFactor = this.getEngineDamageSpeedFactor();
    this.state.speed = MathUtils.clamp(
      this.state.speed,
      parkingControl.maxReverseSpeed * maxSpeedFactor,
      parkingControl.maxForwardSpeed * maxSpeedFactor,
    );

    if (Math.abs(this.state.speed) < VEHICLE_TUNING.stopDeadzone && this.state.throttle < 0.02 && this.state.braking < 0.02) {
      this.state.speed = 0;
    }

    if (this.state.braking > 0.2 && this.state.speed > 8 && this.hardBrakeCooldown === 0) {
      this.hardBrakeEvent = true;
      this.hardBrakeCooldown = 1.2;
    }
  }

  private applyParkingBrake(deltaSeconds: number): void {
    if (!this.state.parkingBrakeOn) {
      return;
    }

    this.state.speed = approachZero(
      this.state.speed,
      VEHICLE_TUNING.parkingBrakeDecel * deltaSeconds,
      VEHICLE_TUNING.parkingBrakeStopThreshold,
    );
  }

  private updateTransmission(deltaSeconds: number): void {
    this.shiftTimer = Math.max(0, this.shiftTimer - deltaSeconds);
    this.state.shifting = this.shiftTimer > 0;

    if (!this.state.engineOn) {
      const startProgress = this.state.engineStarting
        ? 1 - this.state.engineStartTimer / VEHICLE_TUNING.engineStartDuration
        : 0;
      this.state.gear = 0;
      this.state.shifting = false;
      this.state.rpm +=
        (VEHICLE_TUNING.idleRpm * MathUtils.clamp(startProgress, 0, 1) - this.state.rpm) *
        getResponseBlend(VEHICLE_TUNING.rpmResponse, deltaSeconds);
      return;
    }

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

  private getEngineDamagePowerFactor(): number {
    return 1 - (this.state.damageState.engineDamage / 100) * VEHICLE_TUNING.engineDamageInfluence;
  }

  private getEngineDamageSpeedFactor(): number {
    return 1 - (this.state.damageState.engineDamage / 100) * (VEHICLE_TUNING.engineDamageInfluence * 0.55);
  }

  private getSteeringDamageOffset(): number {
    const damage01 = this.state.damageState.steeringDamage / 100;

    if (damage01 <= 0) {
      return 0;
    }

    return Math.sin(this.elapsedSeconds * 0.45 + 1.7) *
      VEHICLE_TUNING.maxSteeringOffset *
      damage01 *
      VEHICLE_TUNING.steeringDamageInfluence *
      10;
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
      speedReduction *
      this.getWeatherGripMultiplier() +
      this.getSteeringDamageOffset();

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
    const forward = this.writeForward(this.state.heading, this.truckForward);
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
    this.state.rpm = 0;
    this.state.shifting = false;
    this.state.damage = 0;
    this.state.engineOn = false;
    this.state.engineStarting = false;
    this.state.engineStartTimer = 0;
    this.state.parkingBrakeOn = true;
    this.state.driveBlockReason = "none";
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

    const hitchDistance = this.writeTruckHitchPosition(this.truckHitchPosition).distanceTo(
      this.writeTrailerHitchPosition(this.trailerHitchPosition),
    );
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

    const hitchPosition = this.writeTruckHitchPosition(this.truckHitchPosition);
    const trailerForward = this.writeForward(this.trailer.heading, this.trailerForward);
    this.trailer.position.lerp(
      this.trailerAxleTarget.copy(hitchPosition).addScaledVector(trailerForward, -missionConfig.trailerKingpinOffset),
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

    const hitchPosition = this.writeTruckHitchPosition(this.truckHitchPosition);
    const isReversing = this.state.speed < -0.2;
    const hitchToAxle = this.trailerAxleDirection.copy(this.trailerAxlePosition).sub(hitchPosition);
    const distanceToAxle = hitchToAxle.length();

    if (distanceToAxle < 0.001) {
      this.syncTrailerToHitch();
      return;
    }

    const idealAxlePosition = this.trailerAxleTarget
      .copy(hitchPosition)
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
      const limitedForward = this.writeForward(this.trailer.heading, this.trailerForward);
      this.trailerAxlePosition.copy(hitchPosition).addScaledVector(limitedForward, -VEHICLE_TUNING.hitchToAxleDistance);
    }

    const trailerForward = this.writeForward(this.trailer.heading, this.trailerForward);
    this.trailer.position.copy(hitchPosition).addScaledVector(trailerForward, -missionConfig.trailerKingpinOffset);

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

  private updateWeatherState(deltaSeconds: number): void {
    const wetnessTarget =
      this.weather.weatherMode === "rain"
        ? WEATHER_TUNING.maxWetness
        : this.weather.weatherMode === "fog"
          ? 0.08
          : 0;
    const wetnessSpeed =
      wetnessTarget > this.weather.wetness
        ? WEATHER_TUNING.wetnessRiseSpeed
        : WEATHER_TUNING.wetnessDrySpeed;
    this.weather.wetness = approachValue(this.weather.wetness, wetnessTarget, wetnessSpeed * deltaSeconds);

    if (this.weather.weatherMode === "clear") {
      this.weather.rainIntensity = 0;
      this.weather.fogIntensity = WEATHER_TUNING.fogDensityClear;
      return;
    }

    if (this.weather.weatherMode === "fog") {
      this.weather.rainIntensity = 0;
      this.weather.fogIntensity = WEATHER_TUNING.fogDensityFog;
      return;
    }

    this.weather.rainIntensity = WEATHER_TUNING.rainIntensity;
    this.weather.fogIntensity = WEATHER_TUNING.fogDensityRain;
  }

  private getWeatherGripMultiplier(): number {
    return MathUtils.lerp(1, WEATHER_TUNING.rainGripMultiplier, this.weather.wetness);
  }

  private getWeatherBrakeMultiplier(): number {
    return MathUtils.lerp(1, WEATHER_TUNING.rainBrakeMultiplier, this.weather.wetness);
  }

  private keepTruckNearRoad(): void {
  const roadLimit = 730;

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
    this.state.rpm = 0;
    this.state.shifting = false;
    this.state.engineOn = false;
    this.state.engineStarting = false;
    this.state.engineStartTimer = 0;
    this.state.parkingBrakeOn = true;
    this.state.driveBlockReason = "none";
    this.shiftTimer = 0;
    this.couplingInProgress = false;
    this.couplingTimer = 0;
    if (this.trailer.attached) {
      this.syncTrailerToHitch();
    }
  }

  private repairVehicle(): void {
    this.state.damage = 0;
    this.state.damageState.chassisDamage = 0;
    this.state.damageState.engineDamage = 0;
    this.state.damageState.steeringDamage = 0;
    this.state.damageState.lightingDamage = 0;
    this.trailer.damageState.trailerDamage = 0;
    this.lights.brokenLights.frontLeft = false;
    this.lights.brokenLights.frontRight = false;
    this.lights.brokenLights.rearLeft = false;
    this.lights.brokenLights.rearRight = false;
    this.lights.brokenLights.trailerRearLeft = false;
    this.lights.brokenLights.trailerRearRight = false;
    this.repairedEvent = true;
  }

  private resolveTrailerCollision(deltaSeconds: number, previousSpeed: number): void {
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

    const impactSpeed = Math.max(Math.abs(previousSpeed), Math.abs(this.state.speed));
    const movementSign = Math.sign(this.state.speed || previousSpeed || 1);
    const truckForward = this.writeForward(this.state.heading, this.truckForward);

    this.state.speed *= VEHICLE_TUNING.trailerImpactContactDamping;

    if (impactSpeed < 0.15) {
      this.state.speed = 0;
      return;
    }

    if (this.trailerImpactCooldown > 0) {
      return;
    }

    const bounceDistance = Math.min(
      VEHICLE_TUNING.trailerImpactBounceDistance,
      impactSpeed * deltaSeconds * 1.4,
    );
    this.state.position.addScaledVector(truckForward, -movementSign * bounceDistance);
    this.state.speed *= VEHICLE_TUNING.trailerImpactSpeedDamping;
    this.applyCollisionDamage(impactSpeed);
    this.trailerImpactCooldown = VEHICLE_TUNING.trailerImpactCooldown;
    this.trailerImpactEvent = true;
    this.collisionImpactEvent = true;
  }

  private resolveGarageCollision(deltaSeconds: number, previousSpeed: number): void {
    const truckBox = this.getTruckCollisionBox();
    const garageBox = this.getGarageCollisionBox();
    const collision = getObbCollision(truckBox, garageBox);

    if (!collision.hit) {
      return;
    }

    const impactSpeed = Math.max(Math.abs(previousSpeed), Math.abs(this.state.speed));
    const movementSign = Math.sign(this.state.speed || previousSpeed || 1);
    const truckForward = this.writeForward(this.state.heading, this.truckForward);

    this.state.speed *= VEHICLE_TUNING.garageImpactContactDamping;

    if (impactSpeed < 0.12) {
      this.state.speed = 0;
      return;
    }

    const bounceDistance = Math.min(
      VEHICLE_TUNING.garageImpactBounceDistance,
      impactSpeed * deltaSeconds * 1.2,
    );
    this.state.position.addScaledVector(truckForward, -movementSign * bounceDistance);
    this.collisionImpactEvent = true;
  }

  private applyCollisionDamage(impactSpeed: number): void {
    const effectiveSpeed = Math.max(0, impactSpeed - 0.8);

    if (effectiveSpeed <= 0) {
      return;
    }

    const forward = this.writeForward(this.state.heading, this.truckForward);
    const toTrailer = this.trailer.position.clone().sub(this.state.position);
    const forwardImpact = dot2(forward, toTrailer);
    const sideImpact = dot2(getRightAxis(this.state.heading), toTrailer);
    const frontHit = forwardImpact > 0.25;
    const rearHit = forwardImpact < -0.25;
    const impactBias = frontHit || rearHit ? 1.1 : 0.86;
    const damage = effectiveSpeed * VEHICLE_TUNING.collisionDamageMultiplier * impactBias;

    this.state.damageState.chassisDamage = addDamage(this.state.damageState.chassisDamage, damage * 0.55);
    this.state.damageState.engineDamage = addDamage(
      this.state.damageState.engineDamage,
      frontHit ? damage * 0.45 : damage * 0.13,
    );
    this.state.damageState.steeringDamage = addDamage(
      this.state.damageState.steeringDamage,
      Math.abs(sideImpact) > Math.abs(forwardImpact) ? damage * 0.28 : damage * 0.16,
    );
    this.state.damageState.lightingDamage = addDamage(
      this.state.damageState.lightingDamage,
      frontHit || rearHit ? damage * 0.38 : damage * 0.18,
    );
    this.trailer.damageState.trailerDamage = addDamage(this.trailer.damageState.trailerDamage, damage * 0.62);
    this.state.damage = MathUtils.clamp(
      Math.max(
        this.state.damageState.chassisDamage,
        this.state.damageState.engineDamage,
        this.state.damageState.steeringDamage,
        this.state.damageState.lightingDamage,
      ),
      0,
      100,
    );

    if (damage >= VEHICLE_TUNING.lightBreakThreshold) {
      this.applyLightDamage(frontHit, rearHit, sideImpact);
    }
  }

  private applyLightDamage(frontHit: boolean, rearHit: boolean, sideImpact: number): void {
    const leftSide = sideImpact < 0;

    if (frontHit) {
      if (leftSide || Math.random() > 0.55) {
        this.lights.brokenLights.frontLeft = true;
      }
      if (!leftSide || Math.random() > 0.55) {
        this.lights.brokenLights.frontRight = true;
      }
      return;
    }

    if (rearHit) {
      if (leftSide || Math.random() > 0.6) {
        this.lights.brokenLights.rearLeft = true;
      }
      if (!leftSide || Math.random() > 0.6) {
        this.lights.brokenLights.rearRight = true;
      }
      return;
    }

    if (leftSide) {
      this.lights.brokenLights.trailerRearLeft = true;
    } else {
      this.lights.brokenLights.trailerRearRight = true;
    }
  }

  private syncTrailerToHitch(): void {
    const hitchPosition = this.writeTruckHitchPosition(this.truckHitchPosition);
    const trailerForward = this.writeForward(this.trailer.heading, this.trailerForward);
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
    const forward = this.writeForward(this.state.heading, this.truckForward);
    return {
      center: this.collisionCenter.copy(this.state.position).addScaledVector(forward, VEHICLE_TUNING.truckCollisionCenterOffset).clone(),
      heading: this.state.heading,
      halfWidth: VEHICLE_TUNING.truckCollisionHalfWidth,
      halfLength: VEHICLE_TUNING.truckCollisionHalfLength,
    };
  }

  private getTrailerCollisionBox(): OrientedBox {
    const forward = this.writeForward(this.trailer.heading, this.trailerForward);
    return {
      center: this.collisionCenter.copy(this.trailer.position).addScaledVector(forward, VEHICLE_TUNING.trailerCollisionCenterOffset).clone(),
      heading: this.trailer.heading,
      halfWidth: VEHICLE_TUNING.trailerCollisionHalfWidth,
      halfLength: VEHICLE_TUNING.trailerCollisionHalfLength,
    };
  }

  private getGarageCollisionBox(): OrientedBox {
    return {
      center: this.collisionCenter.set(
        VEHICLE_TUNING.garageCollisionCenterX,
        0,
        VEHICLE_TUNING.garageCollisionCenterZ,
      ).clone(),
      heading: 0,
      halfWidth: VEHICLE_TUNING.garageCollisionHalfWidth,
      halfLength: VEHICLE_TUNING.garageCollisionHalfLength,
    };
  }

  private writeTruckHitchPosition(target: Vector3): Vector3 {
    return target
      .copy(this.state.position)
      .addScaledVector(this.writeForward(this.state.heading, this.truckForward), -missionConfig.truckHitchOffset);
  }

  private writeTrailerHitchPosition(target: Vector3): Vector3 {
    return target
      .copy(this.trailer.position)
      .addScaledVector(this.writeForward(this.trailer.heading, this.trailerForward), missionConfig.trailerKingpinOffset);
  }

  private writeForward(heading: number, target: Vector3): Vector3 {
    return target.set(Math.sin(heading), 0, Math.cos(heading));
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

function approachZero(value: number, step: number, stopThreshold: number): number {
  if (Math.abs(value) <= stopThreshold) {
    return 0;
  }

  if (value > 0) {
    return Math.max(0, value - step);
  }

  return Math.min(0, value + step);
}

function approachValue(value: number, target: number, step: number): number {
  if (value < target) {
    return Math.min(target, value + step);
  }

  return Math.max(target, value - step);
}

function addDamage(current: number, amount: number): number {
  return MathUtils.clamp(current + amount, 0, 100);
}

function getNeutralInput(input: InputState): InputState {
  return {
    ...input,
    throttle: 0,
    brake: 0,
    steering: 0,
    interact: false,
    reset: false,
    lightToggle: false,
    engineToggle: false,
    weatherToggle: false,
    parkingBrake: false,
    repair: false,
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

function normalizeHour(hour: number): number {
  return MathUtils.euclideanModulo(hour, 24);
}

function isNightHour(hour: number): boolean {
  return hour >= GAME_TIME_TUNING.nightStartHour || hour <= GAME_TIME_TUNING.nightEndHour;
}

function nextHeadlightMode(mode: LightsState["headlightMode"]): LightsState["headlightMode"] {
  if (mode === "off") {
    return "parking";
  }

  if (mode === "parking") {
    return "low";
  }

  if (mode === "low") {
    return "high";
  }

  return "off";
}

function nextWeatherMode(mode: WeatherMode): WeatherMode {
  if (mode === "clear") {
    return "fog";
  }

  if (mode === "fog") {
    return "rain";
  }

  return "clear";
}
