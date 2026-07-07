import {
  AmbientLight,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
} from "three";

export type LightingRig = Group & {
  userData: {
    ambient: AmbientLight;
    hemisphere: HemisphereLight;
    sun: DirectionalLight;
    sunDisc: Mesh;
  };
};

export function createLights(): LightingRig {
  const group = new Group() as LightingRig;

  const ambient = new AmbientLight("#fff1dc", 0.2);
  const hemisphere = new HemisphereLight("#cfe8ff", "#8a805c", 1.35);
  group.add(ambient, hemisphere);

  const sun = new DirectionalLight("#ffd49a", 2.72);
  sun.position.set(-48, 58, -34);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 135;
  sun.shadow.camera.left = -56;
  sun.shadow.camera.right = 56;
  sun.shadow.camera.top = 56;
  sun.shadow.camera.bottom = -56;
  sun.shadow.bias = -0.00008;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 3;
  sun.shadow.blurSamples = 4;
  group.add(sun);

  const sunDisc = new Mesh(
    new SphereGeometry(5.2, 24, 12),
    new MeshBasicMaterial({ color: "#ffe0a8" }),
  );
  sunDisc.position.set(-92, 88, -145);
  group.add(sunDisc);
  group.userData.ambient = ambient;
  group.userData.hemisphere = hemisphere;
  group.userData.sun = sun;
  group.userData.sunDisc = sunDisc;

  return group;
}
