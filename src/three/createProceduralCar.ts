import * as THREE from "three";

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function gaussian(x: number, center: number, width: number): number {
  const d = (x - center) / width;
  return Math.exp(-d * d);
}

interface LoftSection {
  z: number;
  bottomY: number;
  lowerMidY: number;
  beltY: number;
  roofY: number;
  wBottom: number;
  wWheelArch: number;
  wBelt: number;
  wRoof: number;
}

function sampleCarSection(z: number): LoftSection {
  // Normalized nose-to-tail: z in [-2.24 (rear), +2.28 (front)]
  const frontAxle = 1.36;
  const rearAxle = -1.36;

  const frontFlare = gaussian(z, frontAxle, 0.44);
  const rearFlare = gaussian(z, rearAxle, 0.48);

  const noseTaper = 1 - 0.34 * smoothstep(1.55, 2.28, z);
  const tailTaper = 1 - 0.18 * smoothstep(-1.65, -2.24, z);
  const waistPinch = -0.045 * gaussian(z, 0.05, 0.65);

  const baseHalfWidth =
    (0.91 + waistPinch + frontFlare * 0.055 + rearFlare * 0.068) *
    noseTaper *
    tailTaper;

  const bottomBase =
    0.185 +
    0.04 * smoothstep(1.85, 2.28, z) +
    0.065 * smoothstep(-1.75, -2.24, z);

  let beltY = 0.88;
  if (z > 0.9) {
    const t = smoothstep(2.28, 0.9, z);
    beltY = 0.42 + 0.44 * Math.pow(t, 0.72);
  } else {
    beltY = 0.86 + 0.09 * smoothstep(0.9, -1.45, z);
    beltY -= 0.16 * smoothstep(-2.08, -2.24, z);
  }
  beltY += frontFlare * 0.02 + rearFlare * 0.028;

  const cabinRise = smoothstep(1.08, 0.12, z) * (1 - smoothstep(-0.35, -1.95, z));
  const roofDome = 0.51 * cabinRise;
  const roofY = Math.max(beltY + 0.015, beltY + roofDome);

  const cabinFactor = smoothstep(1.1, 0.35, z) * (1 - smoothstep(-0.85, -2.0, z));
  const wRoof = baseHalfWidth * (0.76 - 0.1 * cabinFactor);

  return {
    z,
    bottomY: bottomBase,
    lowerMidY: bottomBase + (beltY - bottomBase) * 0.44,
    beltY,
    roofY,
    wBottom: baseHalfWidth * 0.86,
    wWheelArch: baseHalfWidth * 1.02,
    wBelt: baseHalfWidth * 0.96,
    wRoof,
  };
}

/**
 * Builds a closed, smooth lofted BufferGeometry from cross-section rings
 */
function buildLoftGeometry(
  zValues: number[],
  ringGenerator: (z: number) => THREE.Vector2[]
): THREE.BufferGeometry {
  const rings = zValues.map((z) => ringGenerator(z));
  const ringCount = rings.length;
  const ptsPerRing = rings[0].length;

  const positions: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < ringCount; r++) {
    const z = zValues[r];
    const ring = rings[r];
    for (let p = 0; p < ptsPerRing; p++) {
      positions.push(ring[p].x, ring[p].y, z);
    }
  }

  for (let r = 0; r < ringCount - 1; r++) {
    for (let p = 0; p < ptsPerRing; p++) {
      const pNext = (p + 1) % ptsPerRing;
      const a = r * ptsPerRing + p;
      const b = r * ptsPerRing + pNext;
      const c = (r + 1) * ptsPerRing + pNext;
      const d = (r + 1) * ptsPerRing + p;
      indices.push(a, b, c);
      indices.push(a, c, d);
    }
  }

  const rearCenterIdx = positions.length / 3;
  const rearAvgY = rings[0].reduce((acc, v) => acc + v.y, 0) / ptsPerRing;
  positions.push(0, rearAvgY, zValues[0]);
  for (let p = 0; p < ptsPerRing; p++) {
    const pNext = (p + 1) % ptsPerRing;
    indices.push(rearCenterIdx, pNext, p);
  }

  const frontCenterIdx = positions.length / 3;
  const lastR = ringCount - 1;
  const frontAvgY = rings[lastR].reduce((acc, v) => acc + v.y, 0) / ptsPerRing;
  positions.push(0, frontAvgY, zValues[lastR]);
  const baseLast = lastR * ptsPerRing;
  for (let p = 0; p < ptsPerRing; p++) {
    const pNext = (p + 1) % ptsPerRing;
    indices.push(frontCenterIdx, baseLast + p, baseLast + pNext);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const v2 = (x: number, y: number) => new THREE.Vector2(x, y);

function createBodyGeometry(): THREE.BufferGeometry {
  const steps = 56;
  const zMin = -2.24;
  const zMax = 2.28;
  const zValues: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const shaped = 0.5 - 0.5 * Math.cos(Math.PI * u);
    zValues.push(zMin + (zMax - zMin) * shaped);
  }

  return buildLoftGeometry(zValues, (z) => {
    const s = sampleCarSection(z);
    const wheelWell =
      0.19 * gaussian(z, 1.36, 0.34) + 0.19 * gaussian(z, -1.36, 0.34);

    const rightHalf: [number, number][] = [
      [0.0, s.bottomY],
      [s.wBottom * 0.55, s.bottomY],
      [s.wBottom * 0.95, s.bottomY + wheelWell * 0.85],
      [s.wWheelArch, s.lowerMidY + wheelWell * 0.55],
      [s.wBelt * 1.01, s.beltY - 0.05],
      [s.wBelt, s.beltY],
      [
        THREE.MathUtils.lerp(s.wBelt, s.wRoof, 0.45),
        THREE.MathUtils.lerp(s.beltY, s.roofY, 0.52),
      ],
      [s.wRoof, s.roofY - 0.025],
      [s.wRoof * 0.55, s.roofY],
      [0.0, s.roofY + 0.008],
    ];

    const ring: THREE.Vector2[] = [];
    for (let i = 0; i < rightHalf.length; i++) {
      ring.push(v2(rightHalf[i][0], rightHalf[i][1]));
    }
    for (let i = rightHalf.length - 2; i >= 1; i--) {
      ring.push(v2(-rightHalf[i][0], rightHalf[i][1]));
    }
    return ring;
  });
}

function createGlassCanopyGeometry(): THREE.BufferGeometry {
  const steps = 30;
  const zMin = -1.82;
  const zMax = 1.02;
  const zValues: number[] = [];
  for (let i = 0; i <= steps; i++) {
    zValues.push(zMin + ((zMax - zMin) * i) / steps);
  }

  return buildLoftGeometry(zValues, (z) => {
    const s = sampleCarSection(z);
    const pad = 0.008;
    const baseGlassY = s.beltY + 0.03;
    const topGlassY = Math.max(baseGlassY + 0.02, s.roofY + pad);

    const wLow = s.wBelt * 0.94 + pad;
    const wHigh = s.wRoof + pad;

    const rightHalf: [number, number][] = [
      [0, baseGlassY],
      [wLow, baseGlassY],
      [
        THREE.MathUtils.lerp(wLow, wHigh, 0.48),
        THREE.MathUtils.lerp(baseGlassY, topGlassY, 0.55),
      ],
      [wHigh, topGlassY - 0.022],
      [wHigh * 0.52, topGlassY],
      [0, topGlassY + 0.008],
    ];

    const ring: THREE.Vector2[] = [];
    for (let i = 0; i < rightHalf.length; i++) {
      ring.push(v2(rightHalf[i][0], rightHalf[i][1]));
    }
    for (let i = rightHalf.length - 2; i >= 1; i--) {
      ring.push(v2(-rightHalf[i][0], rightHalf[i][1]));
    }
    return ring;
  });
}

/**
 * Side slab for a door (solid panel or glass window band).
 * side: +1 = left (+x), -1 = right (-x)
 */
function createDoorSlabGeometry(
  zStart: number,
  zEnd: number,
  side: 1 | -1,
  glass: boolean
): THREE.BufferGeometry {
  const steps = 16;
  const zValues: number[] = [];
  for (let i = 0; i <= steps; i++) {
    zValues.push(zStart + ((zEnd - zStart) * i) / steps);
  }

  return buildLoftGeometry(zValues, (z) => {
    const s = sampleCarSection(z);
    if (!glass) {
      const outerX = side * (s.wBelt + 0.016);
      const innerX = side * (s.wBelt - 0.04);
      const lowY = s.lowerMidY + 0.035;
      const highY = s.beltY - 0.025;
      return [v2(outerX, lowY), v2(outerX, highY), v2(innerX, highY), v2(innerX, lowY)];
    }
    const lowY = s.beltY + 0.008;
    const highY = s.roofY - 0.055;
    const t = THREE.MathUtils.clamp(
      (highY - lowY) / Math.max(0.001, s.roofY - s.beltY),
      0,
      1
    );
    const outerTopX = side * (THREE.MathUtils.lerp(s.wBelt, s.wRoof, t) + 0.01);
    const outerBotX = side * (s.wBelt * 0.995 + 0.01);
    return [
      v2(outerBotX, lowY),
      v2(outerTopX, highY),
      v2(outerTopX - side * 0.03, highY),
      v2(outerBotX - side * 0.03, lowY),
    ];
  });
}

/**
 * Top slab for hood / trunk lid following the beltline curve.
 */
function createTopSlabGeometry(
  zStart: number,
  zEnd: number,
  yOffset: number
): THREE.BufferGeometry {
  const steps = 22;
  const zValues: number[] = [];
  for (let i = 0; i <= steps; i++) {
    zValues.push(zStart + ((zEnd - zStart) * i) / steps);
  }

  return buildLoftGeometry(zValues, (z) => {
    const s = sampleCarSection(z);
    const w = s.wBelt * 0.9;
    const yTop = s.beltY + yOffset;
    const yBot = yTop - 0.04;
    return [v2(-w, yTop), v2(w, yTop), v2(w, yBot), v2(-w, yBot)];
  });
}

function createDoor(
  side: 1 | -1,
  front: boolean,
  bodyMat: THREE.Material,
  glassMat: THREE.Material,
  trimMat: THREE.Material
): THREE.Group {
  const hingeZ = front ? 1.14 : -0.02;
  const zStart = front ? 0.02 : -1.14;

  const group = new THREE.Group();
  group.name = `Door_${front ? "F" : "R"}${side > 0 ? "L" : "R"}`;
  group.position.z = hingeZ;

  const panelGeo = createDoorSlabGeometry(zStart, hingeZ, side, false);
  panelGeo.translate(0, 0, -hingeZ);
  const panel = new THREE.Mesh(panelGeo, bodyMat);
  panel.name = "Panel";
  group.add(panel);

  const glassGeo = createDoorSlabGeometry(zStart + 0.03, hingeZ - 0.03, side, true);
  glassGeo.translate(0, 0, -hingeZ);
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.name = "Glass";
  group.add(glass);

  const handleZ = hingeZ - 0.28;
  const hs = sampleCarSection(handleZ);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.035), trimMat);
  handle.name = "Handle";
  handle.position.set(side * (hs.wBelt + 0.02), hs.beltY - 0.1, -0.28);
  group.add(handle);

  return group;
}

function createTopPanel(
  name: string,
  zStart: number,
  zEnd: number,
  yOffset: number,
  mat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  group.name = name;
  group.position.z = zStart;

  const geo = createTopSlabGeometry(zStart, zEnd, yOffset);
  geo.translate(0, 0, -zStart);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "Panel";
  group.add(mesh);

  return group;
}

function createSportWheel(
  name: string,
  tireMat: THREE.Material,
  alloyMat: THREE.Material,
  darkAlloyMat: THREE.Material,
  caliperMat: THREE.Material,
  isLeft: boolean
): THREE.Group {
  const wheelGroup = new THREE.Group();
  wheelGroup.name = name;
  const radius = 0.35;
  const width = 0.25;

  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 36, 1, false);
  tireGeo.rotateZ(Math.PI / 2);
  wheelGroup.add(new THREE.Mesh(tireGeo, tireMat));

  const shoulderGeo = new THREE.TorusGeometry(radius - 0.032, 0.034, 14, 36);
  shoulderGeo.rotateY(Math.PI / 2);
  const s1 = new THREE.Mesh(shoulderGeo, tireMat);
  s1.position.x = width * 0.42;
  const s2 = new THREE.Mesh(shoulderGeo, tireMat);
  s2.position.x = -width * 0.42;
  wheelGroup.add(s1, s2);

  const barrelGeo = new THREE.CylinderGeometry(0.255, 0.255, width * 0.92, 32);
  barrelGeo.rotateZ(Math.PI / 2);
  wheelGroup.add(new THREE.Mesh(barrelGeo, darkAlloyMat));

  const sign = isLeft ? 1 : -1;
  const lipGeo = new THREE.TorusGeometry(0.252, 0.016, 12, 36);
  lipGeo.rotateY(Math.PI / 2);
  const lip = new THREE.Mesh(lipGeo, alloyMat);
  lip.position.x = sign * (width * 0.44);
  wheelGroup.add(lip);

  const hubGeo = new THREE.CylinderGeometry(0.062, 0.068, 0.05, 24);
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, alloyMat);
  hub.position.x = sign * (width * 0.41);
  wheelGroup.add(hub);

  const spokeGeo = new THREE.BoxGeometry(0.022, 0.21, 0.026);
  for (let i = 0; i < 5; i++) {
    const baseAngle = (i / 5) * Math.PI * 2;
    for (const offset of [-0.13, 0.13]) {
      const spoke = new THREE.Mesh(spokeGeo, alloyMat);
      const a = baseAngle + offset;
      spoke.position.set(
        sign * (width * 0.42),
        Math.cos(a) * 0.145,
        Math.sin(a) * 0.145
      );
      spoke.rotation.x = -a;
      wheelGroup.add(spoke);
    }
  }

  const rotorGeo = new THREE.CylinderGeometry(0.205, 0.205, 0.024, 30);
  rotorGeo.rotateZ(Math.PI / 2);
  const rotor = new THREE.Mesh(rotorGeo, alloyMat);
  rotor.position.x = sign * 0.04;
  wheelGroup.add(rotor);

  const caliperGeo = new THREE.BoxGeometry(0.055, 0.12, 0.07);
  const caliper = new THREE.Mesh(caliperGeo, caliperMat);
  caliper.position.set(sign * 0.045, 0.07, -0.135);
  wheelGroup.add(caliper);

  return wheelGroup;
}

export function createProceduralShowroomCar(): THREE.Group {
  const carRoot = new THREE.Group();
  carRoot.name = "BYD_Procedural_Concept_3D";

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#6e859e"),
    metalness: 0.82,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#0a121e"),
    metalness: 0.25,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  const carbonTrimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#141922"),
    metalness: 0.55,
    roughness: 0.42,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#12151a"),
    metalness: 0.12,
    roughness: 0.82,
  });

  const alloyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#ced9e6"),
    metalness: 0.92,
    roughness: 0.16,
  });

  const caliperMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#0ea5e9"),
    emissive: new THREE.Color("#0284c7"),
    emissiveIntensity: 0.45,
    metalness: 0.5,
    roughness: 0.28,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#dfefff"),
    emissive: new THREE.Color("#bfe9ff"),
    emissiveIntensity: 0.5,
    roughness: 0.1,
  });

  const taillightMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#3a0d14"),
    emissive: new THREE.Color("#ff4455"),
    emissiveIntensity: 0.5,
    roughness: 0.15,
  });

  const indicatorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#3a2a10"),
    emissive: new THREE.Color("#ff9f1a"),
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });

  // 1. Main sculpted body shell
  const bodyMesh = new THREE.Mesh(createBodyGeometry(), bodyMat);
  bodyMesh.name = "Body_Shell";
  carRoot.add(bodyMesh);

  // 2. Panoramic glass canopy
  const canopyMesh = new THREE.Mesh(createGlassCanopyGeometry(), glassMat);
  canopyMesh.name = "Glass_Canopy";
  carRoot.add(canopyMesh);

  // 3. Four articulated doors (hinge at front edge of each door)
  carRoot.add(createDoor(1, true, bodyMat, glassMat, carbonTrimMat)); // Door_FL
  carRoot.add(createDoor(-1, true, bodyMat, glassMat, carbonTrimMat)); // Door_FR
  carRoot.add(createDoor(1, false, bodyMat, glassMat, carbonTrimMat)); // Door_RL
  carRoot.add(createDoor(-1, false, bodyMat, glassMat, carbonTrimMat)); // Door_RR

  // 4. Hood (hinge at windshield base) + trunk lid (hinge at rear window base)
  carRoot.add(createTopPanel("Hood", 0.95, 2.14, 0.016, bodyMat));
  carRoot.add(createTopPanel("Trunk", -1.02, -2.2, 0.016, bodyMat));

  // 5. Carbon aero trim: splitter, side skirts, diffuser, mirrors
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.038, 0.36), carbonTrimMat);
  splitter.name = "Splitter";
  splitter.position.set(0, 0.21, 2.12);
  carRoot.add(splitter);

  for (const side of [-1, 1]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.055, 1.85), carbonTrimMat);
    skirt.name = side > 0 ? "Skirt_L" : "Skirt_R";
    skirt.position.set(side * 0.86, 0.205, 0);
    carRoot.add(skirt);

    const mirrorGroup = new THREE.Group();
    mirrorGroup.name = side > 0 ? "Mirror_L" : "Mirror_R";
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.045), carbonTrimMat);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.075, 0.17), bodyMat);
    cap.position.set(side * 0.06, 0.03, -0.02);
    mirrorGroup.add(stalk, cap);
    mirrorGroup.position.set(side * 0.84, 0.92, 0.72);
    carRoot.add(mirrorGroup);
  }

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.11, 0.28), carbonTrimMat);
  diffuser.name = "Diffuser";
  diffuser.position.set(0, 0.25, -2.12);
  carRoot.add(diffuser);

  // 6. Named light parts (each gets its own material instance for independent toggling)
  const drlBar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.018, 0.04), headlightMat.clone());
  drlBar.name = "DRL_Bar";
  drlBar.position.set(0, 0.44, 2.16);
  carRoot.add(drlBar);

  for (const side of [-1, 1]) {
    const s = side > 0 ? "L" : "R";

    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.16), headlightMat.clone());
    headlight.name = `Headlight_${s}`;
    headlight.position.set(side * 0.58, 0.47, 2.08);
    headlight.rotation.y = side * -0.28;
    carRoot.add(headlight);

    const indicator = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.1), indicatorMat.clone());
    indicator.name = `Indicator_${s}`;
    indicator.position.set(side * 0.62, 0.38, 2.1);
    carRoot.add(indicator);

    const taillight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.06), taillightMat.clone());
    taillight.name = `Taillight_${s}`;
    taillight.position.set(side * 0.55, 0.8, -2.21);
    carRoot.add(taillight);
  }

  // 7. Four named sport wheels
  const wheelDefs: [string, number, number, number, boolean][] = [
    ["Wheel_FL", 0.86, 0.35, 1.36, true],
    ["Wheel_FR", -0.86, 0.35, 1.36, false],
    ["Wheel_RL", 0.88, 0.35, -1.36, true],
    ["Wheel_RR", -0.88, 0.35, -1.36, false],
  ];
  for (const [name, wx, wy, wz, isLeft] of wheelDefs) {
    const wheel = createSportWheel(name, tireMat, alloyMat, carbonTrimMat, caliperMat, isLeft);
    wheel.position.set(wx, wy, wz);
    carRoot.add(wheel);
  }

  return carRoot;
}
