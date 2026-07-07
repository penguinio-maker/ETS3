import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial } from "three";

export type TrailerView = Group & {
  userData: {
    spinningWheels?: Group[];
    suspensionWheels?: Group[];
    brakeLights?: Mesh[];
    reverseLights?: Mesh[];
    markerLights?: Mesh[];
    leftIndicatorLights?: Mesh[];
    rightIndicatorLights?: Mesh[];
    hitchMarker?: Mesh;
  };
};

const materials = {
  body: new MeshStandardMaterial({ color: "#eee5d5", roughness: 0.72 }),
  panel: new MeshStandardMaterial({ color: "#d9cfbd", roughness: 0.76 }),
  trim: new MeshStandardMaterial({ color: "#bdc1bf", roughness: 0.48, metalness: 0.16 }),
  door: new MeshStandardMaterial({ color: "#d4c9b8", roughness: 0.72 }),
  chassis: new MeshStandardMaterial({ color: "#232323", roughness: 0.72, metalness: 0.18 }),
  tire: new MeshStandardMaterial({ color: "#161616", roughness: 0.9 }),
  rim: new MeshStandardMaterial({ color: "#d7d1c2", roughness: 0.36, metalness: 0.28 }),
  marker: new MeshStandardMaterial({
    color: "#8d241f",
    emissive: "#c84436",
    emissiveIntensity: 0.32,
    roughness: 0.22,
  }),
  amber: new MeshStandardMaterial({
    color: "#d6a13a",
    emissive: "#d1891b",
    emissiveIntensity: 0.18,
    roughness: 0.28,
  }),
};

export function createTrailerView(): TrailerView {
  const trailer = new Group() as TrailerView;
  const spinningWheels: Group[] = [];
  const suspensionWheels: Group[] = [];
  const brakeLights: Mesh[] = [];
  const reverseLights: Mesh[] = [];
  const markerLights: Mesh[] = [];
  const leftIndicatorLights: Mesh[] = [];
  const rightIndicatorLights: Mesh[] = [];
  const hitchMarker = createHitchMarker();

  const body = box(3.05, 2.75, 10.4, materials.body, 0, 1.9, -0.95);
  const roofTrim = box(3.18, 0.18, 10.7, materials.trim, 0, 3.36, -0.95);
  const chassis = box(2.45, 0.34, 9.4, materials.chassis, 0, 0.72, -1.05);
  trailer.add(body);
  trailer.add(roofTrim);
  trailer.add(box(3.2, 0.16, 10.75, materials.trim, 0, 0.64, -0.95));
  trailer.add(chassis);
  trailer.add(box(1.95, 0.18, 1.85, materials.chassis, 0, 1.04, 4.92));
  trailer.add(box(0.42, 0.44, 0.42, materials.chassis, 0, 0.78, 5.36));
  trailer.add(box(0.95, 0.12, 0.95, materials.trim, 0, 1.15, 4.78));
  trailer.add(hitchMarker);
  trailer.add(box(0.18, 2.35, 0.08, materials.door, -0.78, 1.92, -6.2));
  trailer.add(box(0.18, 2.35, 0.08, materials.door, 0.78, 1.92, -6.2));
  trailer.add(box(2.75, 0.08, 0.08, materials.trim, 0, 3.08, -6.25));
  trailer.add(box(2.75, 0.08, 0.08, materials.trim, 0, 0.86, -6.25));

  for (const z of [-4.45, -0.95, 2.55]) {
    trailer.add(box(0.08, 1.72, 1.9, materials.panel, -1.57, 1.9, z));
    trailer.add(box(0.08, 1.72, 1.9, materials.panel, 1.57, 1.9, z));
  }

  for (const z of [-5.7, -2.5, 0.7, 3.5]) {
    const leftSideMarker = indicatorLight(-1.58, 1.1, z, 0.18, 0.15, 0.08);
    const rightSideMarker = indicatorLight(1.58, 1.1, z, 0.18, 0.15, 0.08);
    rightIndicatorLights.push(leftSideMarker);
    leftIndicatorLights.push(rightSideMarker);
    markerLights.push(leftSideMarker, rightSideMarker);
    trailer.add(leftSideMarker, rightSideMarker);
  }

  const leftBrakeLight = rearLight(-1.05, 1.05, -6.32);
  const rightBrakeLight = rearLight(1.05, 1.05, -6.32);
  const leftRearIndicator = indicatorLight(-1.42, 1.05, -6.32, 0.24, 0.2, 0.08);
  const rightRearIndicator = indicatorLight(1.42, 1.05, -6.32, 0.24, 0.2, 0.08);
  const leftReverseLight = reverseLight(-0.42, 1.05, -6.33);
  const rightReverseLight = reverseLight(0.42, 1.05, -6.33);
  brakeLights.push(leftBrakeLight, rightBrakeLight);
  reverseLights.push(leftReverseLight, rightReverseLight);
  markerLights.push(leftBrakeLight, rightBrakeLight);
  rightIndicatorLights.push(leftRearIndicator);
  leftIndicatorLights.push(rightRearIndicator);
  trailer.add(leftBrakeLight, rightBrakeLight, leftRearIndicator, rightRearIndicator, leftReverseLight, rightReverseLight);

  for (const x of [-1.58, 1.58]) {
    for (const z of [-3.25, -4.15, -5.05]) {
      const wheel = createWheel(x, z);
      spinningWheels.push(wheel.userData.spinGroup);
      suspensionWheels.push(wheel);
      trailer.add(wheel);
    }
  }

  trailer.userData.spinningWheels = spinningWheels;
  trailer.userData.suspensionWheels = suspensionWheels;
  trailer.userData.brakeLights = brakeLights;
  trailer.userData.reverseLights = reverseLights;
  trailer.userData.markerLights = markerLights;
  trailer.userData.leftIndicatorLights = leftIndicatorLights;
  trailer.userData.rightIndicatorLights = rightIndicatorLights;
  trailer.userData.hitchMarker = hitchMarker;

  trailer.traverse((object) => {
    if (object instanceof Mesh) {
      object.castShadow = false;
      object.receiveShadow = false;
    }
  });
  for (const object of [body, roofTrim, chassis]) {
    object.castShadow = true;
    object.receiveShadow = true;
  }

  return trailer;
}

function createWheel(x: number, z: number): Group {
  const wheel = new Group();
  wheel.position.set(x, 0.46, z);
  const spinGroup = new Group();
  const tire = new Mesh(new CylinderGeometry(0.46, 0.46, 0.42, 18), materials.tire);
  tire.rotation.z = Math.PI / 2;
  const rim = new Mesh(new CylinderGeometry(0.22, 0.22, 0.46, 16), materials.rim);
  rim.rotation.z = Math.PI / 2;
  spinGroup.add(tire, rim);
  wheel.add(spinGroup);
  wheel.userData.spinGroup = spinGroup;
  return wheel;
}

function rearLight(x: number, y: number, z: number): Mesh {
  const material = materials.marker.clone();
  material.emissiveIntensity = 0.32;
  return box(0.34, 0.24, 0.08, material, x, y, z);
}

function indicatorLight(x: number, y: number, z: number, width: number, height: number, depth: number): Mesh {
  const material = materials.amber.clone();
  material.emissiveIntensity = 0.18;
  return box(width, height, depth, material, x, y, z);
}

function reverseLight(x: number, y: number, z: number): Mesh {
  const material = new MeshStandardMaterial({
    color: "#eef3ff",
    emissive: "#eef3ff",
    emissiveIntensity: 0.08,
    roughness: 0.25,
  });
  return box(0.24, 0.18, 0.08, material, x, y, z);
}

function createHitchMarker(): Mesh {
  const material = materials.amber.clone();
  material.emissiveIntensity = 0.22;
  return box(0.34, 0.08, 0.34, material, 0, 1.24, 5.36);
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
