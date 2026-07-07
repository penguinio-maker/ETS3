import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
} from "three";

export type TruckView = Group & {
  userData: {
    steerableWheels?: Group[];
    spinningWheels?: Group[];
    frontSuspensionWheels?: Group[];
    rearSuspensionWheels?: Group[];
    cabGroup?: Group;
    brakeLights?: Mesh[];
    reverseLights?: Mesh[];
    headlights?: Mesh[];
    markerLights?: Mesh[];
    leftIndicatorLights?: Mesh[];
    rightIndicatorLights?: Mesh[];
  };
};

const materials = {
  cab: new MeshStandardMaterial({ color: "#c24b3a", roughness: 0.54, metalness: 0.03 }),
  chassis: new MeshStandardMaterial({ color: "#242628", roughness: 0.72, metalness: 0.18 }),
  glass: new MeshStandardMaterial({
    color: "#79a7bd",
    roughness: 0.12,
    metalness: 0.01,
    transparent: true,
    opacity: 0.46,
  }),
  tire: new MeshStandardMaterial({ color: "#171717", roughness: 0.9 }),
  rim: new MeshStandardMaterial({ color: "#d8d2c3", roughness: 0.34, metalness: 0.35 }),
  rimDark: new MeshStandardMaterial({ color: "#4d5250", roughness: 0.42, metalness: 0.28 }),
  light: new MeshStandardMaterial({ color: "#ffd994", roughness: 0.24 }),
  marker: new MeshBasicMaterial({ color: "#f0b548" }),
  redLight: new MeshStandardMaterial({
    color: "#8f211f",
    emissive: "#c83d36",
    emissiveIntensity: 0.35,
    roughness: 0.22,
  }),
  orangeLight: new MeshStandardMaterial({
    color: "#e49b36",
    emissive: "#d17b1e",
    emissiveIntensity: 0.25,
    roughness: 0.28,
  }),
  grille: new MeshStandardMaterial({ color: "#15191b", roughness: 0.78 }),
  bumper: new MeshStandardMaterial({ color: "#ddd7c7", roughness: 0.34, metalness: 0.26 }),
  plastic: new MeshStandardMaterial({ color: "#202426", roughness: 0.86, metalness: 0.02 }),
  metal: new MeshStandardMaterial({ color: "#9f9a8d", roughness: 0.34, metalness: 0.44 }),
  mirror: new MeshStandardMaterial({ color: "#1b252a", roughness: 0.28, metalness: 0.08 }),
  exhaust: new MeshStandardMaterial({ color: "#aaa696", roughness: 0.28, metalness: 0.42 }),
  arch: new MeshStandardMaterial({ color: "#1f2325", roughness: 0.84 }),
  tank: new MeshStandardMaterial({ color: "#c5bfad", roughness: 0.32, metalness: 0.32 }),
  plate: new MeshBasicMaterial({ color: "#f5ead0" }),
  mudflap: new MeshStandardMaterial({ color: "#111314", roughness: 0.92 }),
  suspension: new MeshStandardMaterial({ color: "#34383a", roughness: 0.82 }),
};

export function createTruckView(): TruckView {
  const truck = new Group() as TruckView;
  const cabGroup = new Group();
  const steerableWheels: Group[] = [];
  const spinningWheels: Group[] = [];
  const frontSuspensionWheels: Group[] = [];
  const rearSuspensionWheels: Group[] = [];
  const brakeLights: Mesh[] = [];
  const reverseLights: Mesh[] = [];
  const headlights: Mesh[] = [];
  const markerLights: Mesh[] = [];
  const leftIndicatorLights: Mesh[] = [];
  const rightIndicatorLights: Mesh[] = [];

  const cab = box(2.7, 2.42, 1.92, materials.cab, 0, 1.78, 2.34);
  const sleeper = box(2.58, 2.02, 1.38, materials.cab, 0, 1.54, 0.96);
  const lowerFront = box(2.56, 0.82, 0.62, materials.cab, 0, 0.96, 3.62);
  const roofCap = box(2.5, 0.38, 1.62, materials.cab, 0, 3.15, 2.0);
  const roofCrown = box(2.18, 0.16, 1.3, materials.cab, 0, 3.42, 1.9);
  const windshield = box(2.16, 0.86, 0.055, materials.glass, 0, 2.28, 3.32);
  const windshieldDivider = box(0.05, 0.88, 0.06, materials.plastic, 0, 2.28, 3.36);
  const leftWindow = box(0.055, 0.74, 0.9, materials.glass, -1.38, 2.08, 2.12);
  const rightWindow = box(0.055, 0.74, 0.9, materials.glass, 1.38, 2.08, 2.12);
  const grille = box(1.58, 0.9, 0.08, materials.grille, 0, 1.1, 4.0);
  const grilleFrame = box(1.78, 1.08, 0.06, materials.plastic, 0, 1.1, 3.96);
  const grilleSlatTop = box(1.5, 0.07, 0.11, materials.metal, 0, 1.34, 4.06);
  const grilleSlatMiddle = box(1.5, 0.06, 0.11, materials.metal, 0, 1.1, 4.07);
  const grilleSlatBottom = box(1.5, 0.07, 0.11, materials.metal, 0, 0.86, 4.06);
  const chassis = box(2.14, 0.3, 5.85, materials.chassis, 0, 0.68, -1.42);
  const rearFrame = box(2.5, 0.24, 2.88, materials.chassis, 0, 0.9, -2.72);
  const rearCrossmember = box(2.48, 0.26, 0.22, materials.metal, 0, 0.82, -4.14);
  const fifthWheel = box(1.66, 0.12, 1.18, materials.grille, 0, 1.2, -2.58);
  const fifthWheelTop = box(1.12, 0.08, 0.56, materials.chassis, 0, 1.32, -2.5);
  const kingpinSlot = box(0.18, 0.05, 0.58, materials.metal, 0, 1.38, -2.26);
  const bumper = box(2.78, 0.34, 0.3, materials.bumper, 0, 0.54, 4.25);
  const lowerLip = box(2.44, 0.16, 0.16, materials.plastic, 0, 0.34, 4.22);
  const sunVisor = box(2.18, 0.12, 0.22, materials.plastic, 0, 2.86, 3.22);
  const licensePlate = box(0.78, 0.18, 0.05, materials.plate, 0, 0.48, 4.43);

  cabGroup.add(
    cab,
    sleeper,
    lowerFront,
    roofCap,
    roofCrown,
    windshield,
    windshieldDivider,
    leftWindow,
    rightWindow,
    grilleFrame,
    grille,
    grilleSlatTop,
    grilleSlatMiddle,
    grilleSlatBottom,
    bumper,
    lowerLip,
    sunVisor,
    licensePlate,
  );
  truck.add(cabGroup, chassis, rearFrame, rearCrossmember, fifthWheel, fifthWheelTop, kingpinSlot);
  cabGroup.add(createCabSideDetails(-1, rightIndicatorLights));
  cabGroup.add(createCabSideDetails(1, leftIndicatorLights));
  cabGroup.add(createFrontStepCluster(-1));
  cabGroup.add(createFrontStepCluster(1));
  cabGroup.add(createFrontLightCluster(-1, rightIndicatorLights, headlights));
  cabGroup.add(createFrontLightCluster(1, leftIndicatorLights, headlights));
  const leftTopMarker = markerLight(-1.08, 2.62, 3.42, 0.14, 0.1, 0.06);
  const rightTopMarker = markerLight(1.08, 2.62, 3.42, 0.14, 0.1, 0.06);
  rightIndicatorLights.push(leftTopMarker);
  leftIndicatorLights.push(rightTopMarker);
  markerLights.push(leftTopMarker, rightTopMarker);
  cabGroup.add(leftTopMarker, rightTopMarker);
  truck.add(createRearLightCluster(-1, rightIndicatorLights, brakeLights, reverseLights, markerLights));
  truck.add(createRearLightCluster(1, leftIndicatorLights, brakeLights, reverseLights, markerLights));
  cabGroup.add(createSideMirror(-1));
  cabGroup.add(createSideMirror(1));
  truck.add(createFuelTank(-1.38, -0.78));
  truck.add(createFuelTank(1.38, -0.78));
  truck.add(createBatteryBox(1.38, 0.5));
  truck.add(createLadder(-1.42, 0.68));
  truck.add(createExhaustStack(-1));
  truck.add(box(0.52, 0.84, 0.12, materials.mudflap, -1.15, 0.42, -4.08));
  truck.add(box(0.52, 0.84, 0.12, materials.mudflap, 1.15, 0.42, -4.08));
  truck.add(createSuspensionBar(3.08));
  truck.add(createSuspensionBar(-1.95));
  truck.add(createSuspensionBar(-3.05));

  for (const x of [-1.35, 1.35]) {
    const rearWheel = createWheel(x, -1.95, false);
    spinningWheels.push(rearWheel.userData.spinGroup);
    rearSuspensionWheels.push(rearWheel);
    truck.add(rearWheel);
    truck.add(createWheelArch(x, -1.95));
    const rearBackWheel = createWheel(x, -3.05, false);
    spinningWheels.push(rearBackWheel.userData.spinGroup);
    rearSuspensionWheels.push(rearBackWheel);
    truck.add(rearBackWheel);
    truck.add(createWheelArch(x, -3.05));

    const frontWheel = createWheel(x, 3.08, true);
    steerableWheels.push(frontWheel);
    spinningWheels.push(frontWheel.userData.spinGroup);
    frontSuspensionWheels.push(frontWheel);
    truck.add(frontWheel);
    truck.add(createWheelArch(x, 3.08));
  }

  truck.userData.steerableWheels = steerableWheels;
  truck.userData.spinningWheels = spinningWheels;
  truck.userData.frontSuspensionWheels = frontSuspensionWheels;
  truck.userData.rearSuspensionWheels = rearSuspensionWheels;
  truck.userData.cabGroup = cabGroup;
  truck.userData.brakeLights = brakeLights;
  truck.userData.reverseLights = reverseLights;
  truck.userData.headlights = headlights;
  truck.userData.markerLights = markerLights;
  truck.userData.leftIndicatorLights = leftIndicatorLights;
  truck.userData.rightIndicatorLights = rightIndicatorLights;

  truck.traverse((object) => {
    if (object instanceof Mesh) {
      object.castShadow = false;
      object.receiveShadow = false;
    }
  });
  for (const object of [
    cab,
    sleeper,
    lowerFront,
    roofCap,
    chassis,
    rearFrame,
    bumper,
    fifthWheel,
  ]) {
    object.castShadow = true;
    object.receiveShadow = true;
  }

  return truck;
}

function createWheel(x: number, z: number, steerable: boolean): Group {
  const wheel = new Group();
  wheel.position.set(x, 0.48, z);
  const spinGroup = new Group();

  const tire = new Mesh(new CylinderGeometry(0.5, 0.5, 0.44, 20), materials.tire);
  tire.rotation.z = Math.PI / 2;
  const rim = new Mesh(new CylinderGeometry(0.28, 0.28, 0.48, 16), materials.rim);
  rim.rotation.z = Math.PI / 2;
  const innerRim = new Mesh(new CylinderGeometry(0.18, 0.18, 0.5, 16), materials.rimDark);
  innerRim.rotation.z = Math.PI / 2;
  const hub = new Mesh(new CylinderGeometry(0.09, 0.09, 0.53, 16), materials.metal);
  hub.rotation.z = Math.PI / 2;
  spinGroup.add(tire, rim, innerRim, hub);

  for (let index = 0; index < 8; index += 1) {
    const spoke = box(0.045, 0.36, 0.045, materials.rimDark, 0, 0, 0);
    spoke.rotation.x = (Math.PI / 8) * index;
    spinGroup.add(spoke);
  }

  for (let index = 0; index < 8; index += 1) {
    const nut = new Mesh(new CylinderGeometry(0.027, 0.027, 0.04, 8), materials.metal);
    const angle = (Math.PI * 2 * index) / 8;
    nut.rotation.z = Math.PI / 2;
    nut.position.set(0, Math.cos(angle) * 0.14, Math.sin(angle) * 0.14);
    spinGroup.add(nut);
  }

  wheel.add(spinGroup);
  wheel.userData.spinGroup = spinGroup;

  if (!steerable) {
    return wheel;
  }

  wheel.userData.steerable = true;
  return wheel;
}

function rearLight(x: number, y: number, z: number, width = 0.26, height = 0.16, depth = 0.08): Mesh {
  const material = materials.redLight.clone();
  material.emissiveIntensity = 0.35;
  return box(width, height, depth, material, x, y, z);
}

function createRearLightCluster(
  side: -1 | 1,
  indicatorLights: Mesh[],
  brakeLights: Mesh[],
  reverseLights: Mesh[],
  markerLights: Mesh[],
): Group {
  const cluster = new Group();
  const x = side * 1.08;
  const housing = box(0.7, 0.48, 0.1, materials.plastic, x, 0.82, -4.27);
  const backing = box(0.6, 0.34, 0.11, materials.grille, x, 0.82, -4.34);
  const brake = rearLight(x - side * 0.18, 0.82, -4.41, 0.27, 0.25, 0.08);
  const indicator = indicatorLight(x + side * 0.03, 0.82, -4.42, 0.17, 0.25, 0.08);
  const reverseLight = reverseLightMesh(x + side * 0.22, 0.82, -4.42, 0.13, 0.25, 0.08);
  const topTrim = box(0.62, 0.04, 0.11, materials.metal, x, 1.04, -4.34);
  const bottomTrim = box(0.62, 0.04, 0.11, materials.metal, x, 0.6, -4.34);

  brakeLights.push(brake);
  reverseLights.push(reverseLight);
  markerLights.push(brake);
  indicatorLights.push(indicator);
  cluster.add(housing, backing, brake, indicator, reverseLight, topTrim, bottomTrim);

  return cluster;
}

function createFrontLightCluster(side: -1 | 1, indicatorLights: Mesh[], headlights: Mesh[]): Group {
  const cluster = new Group();
  const x = side * 0.88;
  const indicator = indicatorLight(x + side * 0.22, 0.88, 4.43, 0.18, 0.13, 0.085);
  const mainHeadlight = headlight(x - side * 0.14, 0.89, 4.42, 0.3, 0.16, 0.08);
  const fogLight = headlight(x - side * 0.08, 0.48, 4.44, 0.24, 0.1, 0.08);

  cluster.add(box(0.72, 0.32, 0.06, materials.plastic, x, 0.84, 4.37));
  cluster.add(mainHeadlight);
  cluster.add(indicator);
  cluster.add(fogLight);
  indicatorLights.push(indicator);
  headlights.push(mainHeadlight, fogLight);

  return cluster;
}

function createWheelArch(x: number, z: number): Mesh {
  return box(0.18, 0.44, 1.34, materials.arch, x, 0.9, z);
}

function createFuelTank(x: number, z: number): Group {
  const tank = new Group();
  const cylinder = new Mesh(new CylinderGeometry(0.34, 0.34, 1.48, 24), materials.tank);
  cylinder.rotation.x = Math.PI / 2;
  cylinder.position.set(x, 0.82, z);
  tank.add(cylinder);
  tank.add(box(0.08, 0.74, 0.1, materials.chassis, x - 0.2 * Math.sign(x), 0.82, z - 0.5));
  tank.add(box(0.08, 0.74, 0.1, materials.chassis, x - 0.2 * Math.sign(x), 0.82, z + 0.5));
  tank.add(box(0.08, 0.08, 1.38, materials.metal, x, 1.12, z));
  return tank;
}

function createBatteryBox(x: number, z: number): Group {
  const battery = new Group();
  battery.add(box(0.46, 0.42, 0.78, materials.plastic, x, 0.78, z));
  battery.add(box(0.5, 0.06, 0.84, materials.metal, x, 1.02, z));
  battery.add(box(0.04, 0.28, 0.62, materials.metal, x - 0.25 * Math.sign(x), 0.79, z));
  return battery;
}

function createSideMirror(side: -1 | 1): Group {
  const mirror = new Group();
  const cabEdgeX = side * 1.35;
  const armX = side * 1.48;
  const mirrorX = side * 1.57;

  mirror.add(box(0.28, 0.045, 0.055, materials.plastic, side * 1.46, 2.32, 2.98));
  mirror.add(box(0.24, 0.045, 0.055, materials.plastic, side * 1.45, 1.88, 2.94));
  mirror.add(box(0.045, 0.62, 0.055, materials.plastic, armX, 2.08, 2.96));
  mirror.add(box(0.18, 0.08, 0.055, materials.plastic, side * 1.55, 2.32, 2.98));
  mirror.add(box(0.16, 0.08, 0.055, materials.plastic, side * 1.54, 1.88, 2.94));
  mirror.add(box(0.16, 0.62, 0.08, materials.plastic, side * 1.55, 2.08, 2.96));
  mirror.add(box(0.12, 0.58, 0.3, materials.mirror, mirrorX, 2.12, 2.96));
  mirror.add(box(0.18, 0.28, 0.08, materials.mirror, side * 1.5, 1.72, 2.62));
  mirror.add(box(0.08, 0.22, 0.05, materials.plastic, cabEdgeX, 2.31, 2.98));
  mirror.add(box(0.08, 0.18, 0.05, materials.plastic, cabEdgeX, 1.88, 2.94));

  return mirror;
}

function createCabSideDetails(side: -1 | 1, indicatorLights: Mesh[]): Group {
  const details = new Group();
  const x = side * 1.39;
  const sideIndicator = indicatorLight(x, 1.18, 3.52, 0.04, 0.22, 0.06);
  details.add(box(0.045, 0.72, 0.22, materials.plastic, x, 1.3, 3.32));
  details.add(box(0.05, 0.08, 0.34, materials.metal, x, 1.84, 2.3));
  details.add(box(0.055, 0.1, 0.42, materials.plastic, x, 1.34, 2.1));
  details.add(box(0.055, 1.02, 0.08, materials.plastic, x, 2.12, 2.78));
  details.add(sideIndicator);
  indicatorLights.push(sideIndicator);
  return details;
}

function indicatorLight(x: number, y: number, z: number, width: number, height: number, depth: number): Mesh {
  const material = materials.orangeLight.clone();
  material.emissiveIntensity = 0.18;
  return box(width, height, depth, material, x, y, z);
}

function markerLight(x: number, y: number, z: number, width: number, height: number, depth: number): Mesh {
  const material = materials.orangeLight.clone();
  material.emissiveIntensity = 0.24;
  return box(width, height, depth, material, x, y, z);
}

function headlight(x: number, y: number, z: number, width: number, height: number, depth: number): Mesh {
  const material = materials.light.clone();
  material.emissive.set("#fff1c9");
  material.emissiveIntensity = 0.16;
  return box(width, height, depth, material, x, y, z);
}

function reverseLightMesh(x: number, y: number, z: number, width: number, height: number, depth: number): Mesh {
  const material = materials.light.clone();
  material.emissive.set("#f3f7ff");
  material.emissiveIntensity = 0.08;
  return box(width, height, depth, material, x, y, z);
}

function createFrontStepCluster(side: -1 | 1): Group {
  const steps = new Group();
  const x = side * 1.3;
  steps.add(box(0.5, 0.08, 0.28, materials.metal, x, 0.58, 2.7));
  steps.add(box(0.44, 0.06, 0.24, materials.metal, x, 0.82, 2.7));
  steps.add(box(0.5, 0.16, 0.08, materials.plastic, x, 0.7, 2.92));
  return steps;
}

function createExhaustStack(side: -1 | 1): Group {
  const exhaust = new Group();
  const x = side * 1.18;
  const pipe = new Mesh(new CylinderGeometry(0.075, 0.075, 2.25, 16), materials.exhaust);
  pipe.position.set(x, 2.0, -0.18);
  exhaust.add(pipe);
  exhaust.add(box(0.22, 0.12, 0.22, materials.exhaust, x, 3.16, -0.18));
  exhaust.add(box(0.18, 0.18, 0.08, materials.plastic, x, 0.92, -0.18));
  return exhaust;
}

function createLadder(x: number, z: number): Group {
  const ladder = new Group();
  ladder.add(box(0.06, 1.1, 0.06, materials.exhaust, x, 0.95, z - 0.22));
  ladder.add(box(0.06, 1.1, 0.06, materials.exhaust, x, 0.95, z + 0.22));

  for (const y of [0.55, 0.82, 1.09, 1.36]) {
    ladder.add(box(0.08, 0.04, 0.58, materials.exhaust, x, y, z));
  }

  return ladder;
}

function createSuspensionBar(z: number): Group {
  const suspension = new Group();
  suspension.add(box(2.5, 0.08, 0.12, materials.suspension, 0, 0.5, z));
  suspension.add(box(0.12, 0.18, 0.7, materials.suspension, -0.9, 0.46, z));
  suspension.add(box(0.12, 0.18, 0.7, materials.suspension, 0.9, 0.46, z));
  return suspension;
}

function box(
  width: number,
  height: number,
  depth: number,
  material: MeshStandardMaterial | MeshBasicMaterial,
  x: number,
  y: number,
  z: number,
): Mesh {
  const mesh = new Mesh(new BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  return mesh;
}
