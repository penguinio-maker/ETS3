import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial } from "three";

const materials = {
  body: new MeshStandardMaterial({ color: "#e6e0d0", roughness: 0.86 }),
  panel: new MeshStandardMaterial({ color: "#d1c8b6", roughness: 0.9 }),
  trim: new MeshStandardMaterial({ color: "#aeb4b6", roughness: 0.74 }),
  door: new MeshStandardMaterial({ color: "#c8c0ae", roughness: 0.88 }),
  chassis: new MeshStandardMaterial({ color: "#232323", roughness: 0.9 }),
  tire: new MeshStandardMaterial({ color: "#161616", roughness: 0.9 }),
  rim: new MeshStandardMaterial({ color: "#c9c5b8", roughness: 0.5 }),
  marker: new MeshBasicMaterial({ color: "#c84436" }),
  amber: new MeshBasicMaterial({ color: "#d6a13a" }),
};

export function createTrailerView(): Group {
  const trailer = new Group();

  trailer.add(box(3.05, 2.75, 10.4, materials.body, 0, 1.9, -0.95));
  trailer.add(box(3.18, 0.18, 10.7, materials.trim, 0, 3.36, -0.95));
  trailer.add(box(3.2, 0.16, 10.75, materials.trim, 0, 0.64, -0.95));
  trailer.add(box(2.45, 0.34, 9.4, materials.chassis, 0, 0.72, -1.05));
  trailer.add(box(0.3, 0.18, 2.6, materials.chassis, 0, 0.94, 4.55));
  trailer.add(box(0.18, 2.35, 0.08, materials.door, -0.78, 1.92, -6.2));
  trailer.add(box(0.18, 2.35, 0.08, materials.door, 0.78, 1.92, -6.2));
  trailer.add(box(2.75, 0.08, 0.08, materials.trim, 0, 3.08, -6.25));
  trailer.add(box(2.75, 0.08, 0.08, materials.trim, 0, 0.86, -6.25));

  for (const z of [-4.45, -0.95, 2.55]) {
    trailer.add(box(0.08, 1.72, 1.9, materials.panel, -1.57, 1.9, z));
    trailer.add(box(0.08, 1.72, 1.9, materials.panel, 1.57, 1.9, z));
  }

  for (const z of [-5.7, -2.5, 0.7, 3.5]) {
    trailer.add(box(0.18, 0.15, 0.08, materials.amber, -1.58, 1.1, z));
    trailer.add(box(0.18, 0.15, 0.08, materials.amber, 1.58, 1.1, z));
  }

  trailer.add(box(0.34, 0.24, 0.08, materials.marker, -1.05, 1.05, -6.32));
  trailer.add(box(0.34, 0.24, 0.08, materials.marker, 1.05, 1.05, -6.32));

  for (const x of [-1.58, 1.58]) {
    for (const z of [-3.25, -4.15, -5.05]) {
      trailer.add(createWheel(x, z));
    }
  }

  trailer.traverse((object) => {
    if (object instanceof Mesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  return trailer;
}

function createWheel(x: number, z: number): Group {
  const wheel = new Group();
  wheel.position.set(x, 0.46, z);
  const tire = new Mesh(new CylinderGeometry(0.46, 0.46, 0.42, 18), materials.tire);
  tire.rotation.z = Math.PI / 2;
  const rim = new Mesh(new CylinderGeometry(0.22, 0.22, 0.46, 16), materials.rim);
  rim.rotation.z = Math.PI / 2;
  wheel.add(tire, rim);
  return wheel;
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
