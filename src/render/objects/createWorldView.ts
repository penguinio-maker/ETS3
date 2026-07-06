import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
} from "three";
import type { ParkingAssistState, ParkingCheck } from "../../game/simulation/types";

const worldConfig = {
  roadWidth: 14.4,
  roadLength: 860,
  shoulderWidth: 3,
  pickup: { x: -4.2, z: 46 },
  delivery: { x: 4.2, z: 330 },
  depot: { x: -16, z: -8, width: 34, depth: 42 },
} as const;

const materials = {
  ground: new MeshStandardMaterial({ color: "#667f53", roughness: 0.96 }),
  road: new MeshStandardMaterial({ color: "#30363a", roughness: 0.9 }),
  shoulder: new MeshStandardMaterial({ color: "#9a9870", roughness: 0.98 }),
  yard: new MeshStandardMaterial({ color: "#3f4648", roughness: 0.92 }),
  line: new MeshStandardMaterial({ color: "#f3ead5", roughness: 0.68 }),
  curb: new MeshStandardMaterial({ color: "#c9c2ad", roughness: 0.72 }),
  pickup: new MeshStandardMaterial({ color: "#c9a04a", roughness: 0.68 }),
  delivery: new MeshStandardMaterial({ color: "#7f8e90", roughness: 0.66 }),
  signPost: new MeshStandardMaterial({ color: "#5c666a", roughness: 0.66, metalness: 0.12 }),
  lamp: new MeshStandardMaterial({ color: "#26292b", roughness: 0.56, metalness: 0.22 }),
  lampGlow: new MeshBasicMaterial({ color: "#ffe2a6" }),
  tree: new MeshStandardMaterial({ color: "#4d7442", roughness: 0.92 }),
  trunk: new MeshStandardMaterial({ color: "#655039", roughness: 0.96 }),
};

const deliveryColors: Record<ParkingCheck, string> = {
  bad: "#9f4a43",
  warning: "#d7a83a",
  ok: "#56a66a",
};

export function createWorldView(): Group {
  const world = new Group();

  world.add(createGround());
  world.add(createRoad());
  world.add(createMinimalDepot());
  world.add(createPickupBay(worldConfig.pickup.x, worldConfig.pickup.z));
  world.add(createDeliveryFrame(worldConfig.delivery.x, worldConfig.delivery.z));
  world.add(createRouteLandmarks());

  world.userData.updateParkingAssist = (assist: ParkingAssistState): void => {
    materials.delivery.color.set(deliveryColors[getFrameCheck(assist)]);
  };

  return world;
}

function createGround(): Mesh {
  const ground = new Mesh(new PlaneGeometry(160, worldConfig.roadLength), materials.ground);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  return ground;
}

function createRoad(): Group {
  const road = new Group();
  road.add(groundPlane(0, 0, worldConfig.roadWidth, worldConfig.roadLength, materials.road, 0.01));

  for (const x of [-9.1, 9.1]) {
    road.add(groundPlane(x, 0, worldConfig.shoulderWidth, worldConfig.roadLength, materials.shoulder, 0.015));
  }

  for (let z = -400; z <= 400; z += 18) {
    if (!isInGameplayZone(z)) {
      road.add(groundPlane(0, z, 0.28, 8, materials.line, 0.025));
    }
  }

  for (const x of [-6.25, 6.25]) {
    road.add(createSegmentedEdgeLine(x));
  }

  return road;
}

function createMinimalDepot(): Group {
  const depot = new Group();
  const { x, z, width, depth } = worldConfig.depot;
  depot.add(groundPlane(x, z, width, depth, materials.yard, 0.03));
  depot.add(groundPlane(-6.5, 14, 15, 24, materials.yard, 0.035));

  depot.add(box(16, 6, 18, materials.curb, -33, 3, -10));
  depot.add(box(17, 0.9, 19, materials.signPost, -33, 6.45, -10));

  depot.add(createGroundLine(-6.5, 26, 8.5, 0.3));
  depot.add(createGroundLine(-10.7, 14, 0.22, 22));
  depot.add(createGroundLine(-2.3, 14, 0.22, 22));

  depot.add(createCurbFrame(x, z, width, depth));
  depot.add(createSign("DEPOT EXIT", -14, 19, Math.PI * 0.16));
  depot.add(createLamp(-9, 24));
  depot.add(createLamp(-25, -26));
  depot.traverse(enableShadows);
  return depot;
}

function createPickupBay(x: number, z: number): Group {
  const bay = new Group();
  bay.add(groundPlane(x, z, 12, 20, materials.yard, 0.035));

  const frame = new Mesh(createFrameGeometry(8.5, 14, 0.55), materials.pickup);
  frame.position.set(x, 0.055, z);
  frame.rotation.x = -Math.PI / 2;
  bay.add(frame);

  bay.add(createGroundLine(x - 6, z, 0.22, 20));
  bay.add(createGroundLine(x + 6, z, 0.22, 20));
  bay.add(createSign("PICKUP", -12, z + 8, Math.PI * 0.12));
  return bay;
}

function createDeliveryFrame(x: number, z: number): Group {
  const group = new Group();
  const frame = new Mesh(createFrameGeometry(6.5, 14, 0.65), materials.delivery);
  const arrow = new Mesh(createArrowGeometry(), materials.delivery);

  frame.rotation.x = -Math.PI / 2;
  arrow.position.set(0, 0.02, -1.2);
  arrow.rotation.x = -Math.PI / 2;
  group.position.set(x, 0.05, z);
  group.add(frame, arrow);

  return group;
}

function createRouteLandmarks(): Group {
  const landmarks = new Group();

  for (const [text, x, z, yaw] of [
    ["PICKUP", -12, 72, Math.PI * 0.12],
    ["DELIVERY", 12, 292, -Math.PI * 0.12],
  ] as const) {
    landmarks.add(createSign(text, x, z, yaw));
  }

  for (const [x, z] of [
    [11, 120],
    [11, 252],
    [-11, 340],
  ] as const) {
    landmarks.add(createLamp(x, z));
  }

  for (const [x, z] of [
    [-24, 130],
    [24, 190],
    [-22, 280],
  ] as const) {
    landmarks.add(createTree(x, z));
  }

  return landmarks;
}

function createSegmentedEdgeLine(x: number): Group {
  const group = new Group();

  for (const [z, depth] of [
    [-255, 310],
    [196, 226],
    [382, 76],
  ] as const) {
    group.add(groundPlane(x, z, 0.18, depth, materials.line, 0.027));
  }

  return group;
}

function createCurbFrame(x: number, z: number, width: number, depth: number): Group {
  const curbs = new Group();
  curbs.add(box(width, 0.3, 0.45, materials.curb, x, 0.18, z - depth / 2));
  curbs.add(box(width, 0.3, 0.45, materials.curb, x, 0.18, z + depth / 2));
  curbs.add(box(0.45, 0.3, depth, materials.curb, x - width / 2, 0.18, z));
  curbs.add(box(0.45, 0.3, depth * 0.62, materials.curb, x + width / 2, 0.18, z - depth * 0.12));
  return curbs;
}

function createSign(text: string, x: number, z: number, yaw: number): Group {
  const sign = new Group();
  sign.add(box(0.14, 2.5, 0.14, materials.signPost, 0, 1.25, 0));
  const panel = new Mesh(new PlaneGeometry(3.8, 1.25), createSignMaterial(text));
  panel.position.set(0, 2.5, 0);
  panel.rotation.y = yaw;
  sign.position.set(x, 0, z);
  sign.add(panel);
  sign.traverse(enableShadows);
  return sign;
}

function createLamp(x: number, z: number): Group {
  const lamp = new Group();
  lamp.add(box(0.3, 6.5, 0.3, materials.lamp, 0, 3.25, 0));
  lamp.add(box(2.3, 0.22, 0.22, materials.lamp, 1, 6.35, 0));
  lamp.add(box(0.9, 0.18, 0.55, materials.lampGlow, 2.05, 6.18, 0));
  lamp.position.set(x, 0, z);
  lamp.traverse(enableShadows);
  return lamp;
}

function createTree(x: number, z: number): Group {
  const tree = new Group();
  tree.add(box(0.45, 2.1, 0.45, materials.trunk, 0, 1.05, 0));
  const crown = new Mesh(createPyramidGeometry(2.7, 4.6), materials.tree);
  crown.position.y = 4.1;
  tree.position.set(x, 0, z);
  tree.add(crown);
  tree.traverse(enableShadows);
  return tree;
}

function isInGameplayZone(z: number): boolean {
  return (z >= -46 && z <= 76) || (z >= 316 && z <= 344);
}

function groundPlane(
  x: number,
  z: number,
  width: number,
  depth: number,
  material: MeshStandardMaterial,
  y: number,
): Mesh {
  const plane = new Mesh(new PlaneGeometry(width, depth), material);
  plane.position.set(x, y, z);
  plane.rotation.x = -Math.PI / 2;
  plane.receiveShadow = true;
  return plane;
}

function createGroundLine(x: number, z: number, width: number, depth: number): Mesh {
  return groundPlane(x, z, width, depth, materials.line, 0.065);
}

function createFrameGeometry(width: number, depth: number, thickness: number): ShapeGeometry {
  const outer = new Shape()
    .moveTo(-width / 2, -depth / 2)
    .lineTo(width / 2, -depth / 2)
    .lineTo(width / 2, depth / 2)
    .lineTo(-width / 2, depth / 2)
    .lineTo(-width / 2, -depth / 2);
  const inner = new Shape()
    .moveTo(-width / 2 + thickness, -depth / 2 + thickness)
    .lineTo(-width / 2 + thickness, depth / 2 - thickness)
    .lineTo(width / 2 - thickness, depth / 2 - thickness)
    .lineTo(width / 2 - thickness, -depth / 2 + thickness)
    .lineTo(-width / 2 + thickness, -depth / 2 + thickness);

  outer.holes.push(inner);
  return new ShapeGeometry(outer);
}

function createArrowGeometry(): ShapeGeometry {
  const arrow = new Shape()
    .moveTo(0, 5.2)
    .lineTo(2, 2.2)
    .lineTo(0.75, 2.2)
    .lineTo(0.75, -4.8)
    .lineTo(-0.75, -4.8)
    .lineTo(-0.75, 2.2)
    .lineTo(-2, 2.2)
    .lineTo(0, 5.2);

  return new ShapeGeometry(arrow);
}

function createSignMaterial(text: string): MeshBasicMaterial {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext("2d");

  if (context) {
    context.fillStyle = "#2f4752";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "#f6efe0";
    context.lineWidth = 10;
    context.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
    context.fillStyle = "#f6efe0";
    context.font = "700 42px Arial";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, canvas.width / 2, canvas.height / 2);
  }

  return new MeshBasicMaterial({ map: new CanvasTexture(canvas) });
}

function getFrameCheck(assist: ParkingAssistState): ParkingCheck {
  if (!assist.active) {
    return "bad";
  }

  if (assist.ready) {
    return "ok";
  }

  if (assist.distance === "warning" || assist.speed === "warning" || assist.angle === "warning") {
    return "warning";
  }

  return "bad";
}

function createPyramidGeometry(width: number, height: number): BufferGeometry {
  const half = width / 2;
  const vertices = new Float32Array([
    0, height, 0,
    -half, 0, -half,
    half, 0, -half,
    0, height, 0,
    half, 0, -half,
    half, 0, half,
    0, height, 0,
    half, 0, half,
    -half, 0, half,
    0, height, 0,
    -half, 0, half,
    -half, 0, -half,
  ]);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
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

function enableShadows(object: Object3D): void {
  if (object instanceof Mesh) {
    object.castShadow = true;
    object.receiveShadow = true;
  }
}
