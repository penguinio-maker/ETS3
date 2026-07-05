import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial } from "three";

export type TruckView = Group & {
  userData: {
    steerableWheels?: Group[];
  };
};

const materials = {
  cab: new MeshStandardMaterial({ color: "#b94738", roughness: 0.68 }),
  chassis: new MeshStandardMaterial({ color: "#242628", roughness: 0.88 }),
  glass: new MeshStandardMaterial({ color: "#253c4a", roughness: 0.35 }),
  tire: new MeshStandardMaterial({ color: "#171717", roughness: 0.9 }),
  rim: new MeshStandardMaterial({ color: "#d0cabd", roughness: 0.48 }),
  light: new MeshStandardMaterial({ color: "#f6d28b", roughness: 0.42 }),
  redLight: new MeshBasicMaterial({ color: "#c83d36" }),
  grille: new MeshStandardMaterial({ color: "#15191b", roughness: 0.78 }),
  bumper: new MeshStandardMaterial({ color: "#d4d0c3", roughness: 0.5 }),
  mirror: new MeshStandardMaterial({ color: "#1b2327", roughness: 0.42 }),
  exhaust: new MeshStandardMaterial({ color: "#9d9a8e", roughness: 0.38 }),
  arch: new MeshStandardMaterial({ color: "#1f2325", roughness: 0.84 }),
};

export function createTruckView(): TruckView {
  const truck = new Group() as TruckView;
  const steerableWheels: Group[] = [];

  const cab = box(2.55, 2.35, 2.55, materials.cab, 0, 1.55, 1.85);
  const sleeper = box(2.45, 2.05, 1.35, materials.cab, 0, 1.45, 0.35);
  const nose = box(2.35, 1.05, 1.55, materials.cab, 0, 0.95, 3.55);
  const windshield = box(1.82, 0.72, 0.08, materials.glass, 0, 2.05, 3.14);
  const leftWindow = box(0.08, 0.62, 1.02, materials.glass, -1.31, 1.9, 1.75);
  const rightWindow = box(0.08, 0.62, 1.02, materials.glass, 1.31, 1.9, 1.75);
  const grille = box(1.22, 0.72, 0.08, materials.grille, 0, 0.98, 4.36);
  const chassis = box(2.25, 0.34, 4.9, materials.chassis, 0, 0.68, -1.25);
  const rearFrame = box(2.45, 0.28, 2.2, materials.chassis, 0, 0.88, -2.65);
  const fifthWheel = box(1.38, 0.24, 1.05, materials.grille, 0, 1.08, -2.6);
  const bumper = box(2.55, 0.32, 0.24, materials.bumper, 0, 0.58, 4.5);

  truck.add(cab, sleeper, nose, windshield, leftWindow, rightWindow, grille, chassis, rearFrame, fifthWheel, bumper);
  truck.add(box(0.42, 0.26, 0.08, materials.light, -0.78, 0.9, 4.45));
  truck.add(box(0.42, 0.26, 0.08, materials.light, 0.78, 0.9, 4.45));
  truck.add(box(0.24, 0.16, 0.08, materials.redLight, -1.0, 0.85, -3.78));
  truck.add(box(0.24, 0.16, 0.08, materials.redLight, 1.0, 0.85, -3.78));
  truck.add(box(0.18, 0.12, 1.0, materials.mirror, -1.55, 1.92, 2.55));
  truck.add(box(0.18, 0.12, 1.0, materials.mirror, 1.55, 1.92, 2.55));
  truck.add(box(0.18, 2.4, 0.18, materials.exhaust, -1.18, 2.0, -0.05));
  truck.add(box(0.34, 0.2, 0.34, materials.exhaust, -1.18, 3.24, -0.05));
  truck.add(box(0.28, 0.16, 0.28, materials.exhaust, 0, 1.26, -2.6));

  for (const x of [-1.35, 1.35]) {
    truck.add(createWheel(x, -2.6, false));
    truck.add(createWheelArch(x, -2.6));

    const frontWheel = createWheel(x, 3.05, true);
    steerableWheels.push(frontWheel);
    truck.add(frontWheel);
    truck.add(createWheelArch(x, 3.05));
  }

  truck.userData.steerableWheels = steerableWheels;

  truck.traverse((object) => {
    if (object instanceof Mesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  return truck;
}

function createWheel(x: number, z: number, steerable: boolean): Group {
  const wheel = new Group();
  wheel.position.set(x, 0.48, z);

  const tire = new Mesh(new CylinderGeometry(0.48, 0.48, 0.42, 18), materials.tire);
  tire.rotation.z = Math.PI / 2;
  const rim = new Mesh(new CylinderGeometry(0.24, 0.24, 0.46, 16), materials.rim);
  rim.rotation.z = Math.PI / 2;
  wheel.add(tire, rim);

  if (!steerable) {
    return wheel;
  }

  wheel.userData.steerable = true;
  return wheel;
}

function createWheelArch(x: number, z: number): Mesh {
  return box(0.18, 0.34, 1.26, materials.arch, x, 0.88, z);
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
