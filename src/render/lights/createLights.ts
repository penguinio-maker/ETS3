import { AmbientLight, DirectionalLight, Group, HemisphereLight } from "three";

export function createLights(): Group {
  const group = new Group();

  group.add(new AmbientLight("#dfe8ee", 0.32));
  group.add(new HemisphereLight("#dff0fb", "#77745b", 1.35));

  const sun = new DirectionalLight("#ffe6b5", 2.55);
  sun.position.set(-34, 42, -26);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 130;
  sun.shadow.camera.left = -62;
  sun.shadow.camera.right = 62;
  sun.shadow.camera.top = 62;
  sun.shadow.camera.bottom = -62;
  group.add(sun);

  return group;
}
