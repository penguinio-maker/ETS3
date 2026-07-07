import {
  BoxGeometry,
  CanvasTexture,
  Group,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
} from "three";
import type { ParkingAssistState, ParkingCheck } from "../../game/simulation/types";

const yardSize = 82;

const materials = {
  ground: new MeshStandardMaterial({ color: "#5f7b52", roughness: 0.96 }),
  asphalt: new MeshStandardMaterial({ color: "#3f4648", roughness: 0.92 }),
  exitRoad: new MeshStandardMaterial({ color: "#343b3f", roughness: 0.84 }),
  line: new MeshStandardMaterial({ color: "#e7e1d2", emissive: "#e7e1d2", emissiveIntensity: 0.01, roughness: 0.74 }),
  stopLine: new MeshStandardMaterial({ color: "#f2efe5", roughness: 0.7 }),
  curb: new MeshStandardMaterial({ color: "#c9c2ad", roughness: 0.72 }),
  wall: new MeshStandardMaterial({ color: "#9b9d92", roughness: 0.82 }),
  roof: new MeshStandardMaterial({ color: "#465157", roughness: 0.7 }),
  door: new MeshStandardMaterial({ color: "#5d666b", roughness: 0.62, metalness: 0.12 }),
  service: new MeshStandardMaterial({ color: "#7f8e90", roughness: 0.66 }),
  fuel: new MeshStandardMaterial({ color: "#d8d2be", roughness: 0.58, metalness: 0.04 }),
  fuelRed: new MeshStandardMaterial({ color: "#9b3f38", roughness: 0.58 }),
  signPost: new MeshStandardMaterial({ color: "#5c666a", roughness: 0.66, metalness: 0.12 }),
  barrier: new MeshStandardMaterial({ color: "#c8b46a", roughness: 0.7 }),
  shoulder: new MeshStandardMaterial({ color: "#78816e", roughness: 0.9 }),
};

const serviceColors: Record<ParkingCheck, string> = {
  bad: "#7f8e90",
  warning: "#b6964b",
  ok: "#5f9d6d",
};

export function createWorldView(): Group {
  const world = new Group();

  world.add(createGround());
  world.add(createYard());
  world.add(createGarageExitRoad());
  world.add(createRouteRoad());
  world.add(createRoadsideFuelStop());
  world.add(createGarageBuilding());
  world.add(createTrailerParking());
  world.add(createServiceBay());
  world.add(createExitGate());

  world.userData.updateParkingAssist = (assist: ParkingAssistState): void => {
    materials.service.color.set(serviceColors[getFrameCheck(assist)]);
  };
  world.userData.setNightLights = (lampIntensity: number): void => {
    const visualIntensity = Math.min(Math.max(lampIntensity / 2.25, 0), 1);
    materials.line.emissiveIntensity = 0.008 + visualIntensity * 0.018;
  };
  world.userData.setWeatherVisuals = (wetness: number): void => {
    materials.ground.color.set(wetness > 0.01 ? "#536b46" : "#5f7b52");
    materials.asphalt.color.set(wetness > 0.01 ? "#293235" : "#3f4648");
    materials.exitRoad.color.set(wetness > 0.01 ? "#2f373b" : "#343b3f");
    materials.asphalt.roughness = 0.92 - wetness * 0.42;
    materials.exitRoad.roughness = 0.84 - wetness * 0.34;
    materials.asphalt.metalness = wetness * 0.025;
    materials.exitRoad.metalness = wetness * 0.018;
    materials.curb.color.set(wetness > 0.01 ? "#aaa48f" : "#c9c2ad");
    materials.signPost.color.set(wetness > 0.01 ? "#4d575b" : "#5c666a");
    materials.line.roughness = 0.74 - wetness * 0.18;
    materials.stopLine.roughness = 0.7 - wetness * 0.16;
    materials.line.emissiveIntensity = Math.max(materials.line.emissiveIntensity, 0.008 + wetness * 0.012);
  };
  world.userData.streetLights = [];

  return world;
}

function createGround(): Mesh {
  const ground = new Mesh(new PlaneGeometry(980, 760), materials.ground);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  return ground;
}

function createRouteRoad(): Group {
  const route = new Group();

  route.add(createRoadSegment(330, 96, 520, 12, 0));
  route.add(createShoulderSegment(330, 103.2, 520, 2.4, 0));
  route.add(createShoulderSegment(330, 88.8, 520, 2.4, 0));
  route.add(createRoadEdges(330, 96, 520, 0));
  route.add(createDashedLine(330, 96, 500, 0.24, 4.2, 4.2));

  const turn = createRightTurnRoad(590, 36, 60, 10);
  route.add(turn);

  route.add(createRoadSegment(650, -240, 12, 500, 0));
  route.add(createShoulderSegment(657.2, -240, 2.4, 500, 0));
  route.add(createShoulderSegment(642.8, -240, 2.4, 500, 0));
  route.add(createRoadEdges(650, -240, 500, Math.PI / 2));
  route.add(createVerticalDashedLine(650, -240, 480, 0.24, 4.2, 4.2));

  return route;
}

function createRightTurnRoad(centerX: number, centerZ: number, radius: number, segments: number): Group {
  const turn = new Group();
  const roadWidth = 12;
  const arcStep = (Math.PI / 2) / segments;
  const segmentLength = radius * arcStep * 1.18;

  for (let index = 0; index < segments; index += 1) {
    const angle = index * arcStep + arcStep / 2;
    const x = centerX + Math.sin(angle) * radius;
    const z = centerZ + Math.cos(angle) * radius;
    turn.add(createRoadSegment(x, z, segmentLength, roadWidth, -angle));
  }

  return turn;
}

function createRoadsideFuelStop(): Group {
  const station = new Group();

  station.add(groundPlane(682, -475, 46, 34, materials.asphalt, 0.022));
  station.add(box(32, 0.45, 12, materials.roof, 682, 4.6, -475));

  for (const [x, z] of [
    [668, -480],
    [696, -480],
    [668, -470],
    [696, -470],
  ] as const) {
    station.add(box(1.1, 4.4, 1.1, materials.signPost, x, 2.2, z));
  }

  station.add(createPump(675, -475));
  station.add(createPump(689, -475));
  station.traverse(enableShadows);
  return station;
}

function createGarageExitRoad(): Group {
  const road = new Group();

  road.add(groundPlane(0, 56, 12, 30, materials.exitRoad, 0.026));
  road.add(groundPlane(0, 76, 12, 22, materials.exitRoad, 0.026));
  road.add(groundPlane(0, 88, 14, 12, materials.exitRoad, 0.025));
  road.add(groundPlane(0, 96, 150, 12, materials.exitRoad, 0.024));
  road.add(groundPlane(0, 103.2, 150, 2.4, materials.shoulder, 0.018));
  road.add(groundPlane(0, 88.8, 150, 2.4, materials.shoulder, 0.018));

  road.add(createGroundLine(0, 85, 8.5, 0.34, materials.stopLine));
  road.add(createGroundLine(-5.2, 62, 0.22, 38, materials.line));
  road.add(createGroundLine(5.2, 62, 0.22, 38, materials.line));
  road.add(createGroundLine(0, 90.2, 150, 0.18, materials.line));
  road.add(createGroundLine(0, 101.8, 150, 0.18, materials.line));
  road.add(createDashedLine(0, 96, 132, 0.24, 4.2, 4.2));
  road.add(createStopSign(-8.4, 84.4));

  return road;
}

function createRoadSegment(x: number, z: number, length: number, width: number, rotation: number): Mesh {
  const segment = groundPlane(x, z, length, width, materials.exitRoad, 0.024);
  segment.rotation.z = rotation;
  return segment;
}

function createShoulderSegment(x: number, z: number, length: number, width: number, rotation: number): Mesh {
  const segment = groundPlane(x, z, length, width, materials.shoulder, 0.018);
  segment.rotation.z = rotation;
  return segment;
}

function createRoadEdges(x: number, z: number, length: number, rotation: number): Group {
  const edges = new Group();
  edges.add(createGroundLine(0, -5.8, length, 0.18, materials.line));
  edges.add(createGroundLine(0, 5.8, length, 0.18, materials.line));
  edges.position.set(x, 0, z);
  edges.rotation.y = rotation;
  return edges;
}

function createYard(): Group {
  const yard = new Group();
  yard.add(groundPlane(0, 0, 81, 81, materials.asphalt, 0.02));
  yard.add(groundPlane(0, 46, 22, 16, materials.exitRoad, 0.024));
  yard.add(createCurbFrame(0, 0, yardSize, yardSize));

  return yard;
}

function createGarageBuilding(): Group {
  const garage = new Group();
  garage.add(box(50, 8, 20, materials.wall, -2, 4, -29));
  garage.add(box(52, 0.6, 22, materials.roof, -2, 8.3, -29));

  for (const x of [-18, 0, 18]) {
    garage.add(box(10, 5.2, 0.18, materials.door, x - 2, 2.8, -18.9));
  }

  garage.traverse(enableShadows);
  return garage;
}

function createTrailerParking(): Group {
  const parking = new Group();
  const slotWidth = 6.2;
  const slotLength = 24;
  const startX = 14.5;
  const z = 24;

  for (let index = 0; index < 3; index += 1) {
    const frame = new Mesh(createFrameGeometry(slotWidth, slotLength, 0.22), materials.line);
    frame.position.set(startX + index * 8.2, 0.06, z);
    frame.rotation.x = -Math.PI / 2;
    parking.add(frame);
  }

  return parking;
}

function createDashedLine(x: number, z: number, length: number, width: number, dashLength: number, gap: number): Group {
  const group = new Group();
  const step = dashLength + gap;
  const count = Math.floor(length / step);
  const start = -length / 2 + dashLength / 2;

  for (let index = 0; index <= count; index += 1) {
    group.add(createGroundLine(x + start + index * step, z, dashLength, width, materials.line));
  }

  return group;
}

function createVerticalDashedLine(x: number, z: number, length: number, width: number, dashLength: number, gap: number): Group {
  const line = createDashedLine(0, 0, length, width, dashLength, gap);
  line.position.set(x, 0, z);
  line.rotation.y = Math.PI / 2;
  return line;
}

function createPump(x: number, z: number): Group {
  const pump = new Group();
  pump.add(box(1.4, 2.2, 0.9, materials.fuel, 0, 1.1, 0));
  pump.add(box(1.45, 0.28, 0.95, materials.fuelRed, 0, 2.32, 0));
  pump.position.set(x, 0, z);
  return pump;
}

function createStopSign(x: number, z: number): Group {
  const sign = new Group();
  const material = new MeshStandardMaterial({
    map: createStopSignTexture(),
    roughness: 0.52,
    metalness: 0.02,
  });
  const face = new Mesh(new PlaneGeometry(2.4, 2.4), material);
  face.position.set(x, 3.2, z);
  face.rotation.y = Math.PI;
  sign.add(face);
  sign.add(box(0.16, 2.4, 0.16, materials.signPost, x, 1.2, z));
  sign.traverse(enableShadows);
  return sign;
}

function createServiceBay(): Group {
  const service = new Group();

  const frame = new Mesh(createFrameGeometry(18, 11, 0.45), materials.service);
  frame.position.set(30, 0.06, -24);
  frame.rotation.x = -Math.PI / 2;
  service.add(frame);

  return service;
}

function createExitGate(): Group {
  const gate = new Group();
  gate.add(box(0.45, 5.5, 0.45, materials.signPost, -12, 2.75, 70));
  gate.add(box(0.45, 5.5, 0.45, materials.signPost, 12, 2.75, 70));
  gate.add(box(24.5, 0.4, 0.45, materials.signPost, 0, 5.35, 70));
  gate.add(box(8.5, 0.3, 0.28, materials.barrier, -17, 1.1, 69));
  gate.add(box(8.5, 0.3, 0.28, materials.barrier, 17, 1.1, 69));
  return gate;
}

function createCurbFrame(x: number, z: number, width: number, depth: number): Group {
  const curbs = new Group();
  const exitGap = 26;
  const frontSegmentWidth = (width - exitGap) / 2;
  const frontSegmentOffset = exitGap / 2 + frontSegmentWidth / 2;
  curbs.add(box(width, 0.3, 0.45, materials.curb, x, 0.18, z - depth / 2));
  curbs.add(box(frontSegmentWidth, 0.3, 0.45, materials.curb, x - frontSegmentOffset, 0.18, z + depth / 2));
  curbs.add(box(frontSegmentWidth, 0.3, 0.45, materials.curb, x + frontSegmentOffset, 0.18, z + depth / 2));
  curbs.add(box(0.45, 0.3, depth, materials.curb, x - width / 2, 0.18, z));
  curbs.add(box(0.45, 0.3, depth, materials.curb, x + width / 2, 0.18, z));
  return curbs;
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

function createGroundLine(x: number, z: number, width: number, depth: number, material: MeshStandardMaterial): Mesh {
  return groundPlane(x, z, width, depth, material, 0.07);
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

function createStopSignTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");

  if (context) {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#b22c28";
    context.strokeStyle = "#f3efe4";
    context.lineWidth = 12;
    context.beginPath();
    const points = 8;
    const center = 128;
    const radius = 106;
    for (let index = 0; index < points; index += 1) {
      const angle = Math.PI / 8 + (index / points) * Math.PI * 2;
      const px = center + Math.cos(angle) * radius;
      const py = center + Math.sin(angle) * radius;
      if (index === 0) {
        context.moveTo(px, py);
      } else {
        context.lineTo(px, py);
      }
    }
    context.closePath();
    context.fill();
    context.stroke();
    context.fillStyle = "#f3efe4";
    context.font = "bold 54px Arial";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("STOP", center, center + 4);
  }

  return new CanvasTexture(canvas);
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

function box(
  width: number,
  height: number,
  depth: number,
  material: MeshStandardMaterial,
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
