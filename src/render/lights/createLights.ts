import {
  AmbientLight,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
} from "three";

export function createLights(): Group {
  const group = new Group();

  group.add(new AmbientLight("#fff1dc", 0.2));
  group.add(new HemisphereLight("#cfe8ff", "#8a805c", 1.35));

  const sun = new DirectionalLight("#ffd49a", 2.72);
  sun.position.set(-48, 58, -34);
  sun.castShadow = true;
  sun.shadow.mapSize.set(3072, 3072);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 170;
  sun.shadow.camera.left = -78;
  sun.shadow.camera.right = 78;
  sun.shadow.camera.top = 78;
  sun.shadow.camera.bottom = -78;
  sun.shadow.bias = -0.00008;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 5;
  sun.shadow.blurSamples = 12;
  group.add(sun);

  const sunDisc = new Mesh(
    new SphereGeometry(5.2, 24, 12),
    new MeshBasicMaterial({ color: "#ffe0a8" }),
  );
  sunDisc.position.set(-92, 88, -145);
  group.add(sunDisc);

  return group;
}
