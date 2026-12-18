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

  // Plan-view half widths
  const noseTaper = 1 - 0.34 * smoothstep(1.55, 2.28, z);
  const tailTaper = 1 - 0.18 * smoothstep(-1.65, -2.24, z);
  const waistPinch = -0.045 * gaussian(z, 0.05, 0.65);

  const baseHalfWidth = (0.91 + waistPinch + frontFlare * 0.055 + rearFlare * 0.068) * noseTaper * tailTaper;

  // Side-view silhouette heights
  const bottomBase =
    0.185 +
    0.04 * smoothstep(1.85, 2.28, z) +
    0.065 * smoothstep(-1.75, -2.24, z);

  // Beltline sweeps from low shark-nose up over fenders & rear haunches
  let beltY = 0.88;
  if (z > 0.9) {
    const t = smoothstep(2.28, 0.9, z); // 0 at nose tip -> 1 at cowl
    beltY = 0.42 + 0.44 * Math.pow(t, 0.72);
  } else {
    beltY = 0.86 + 0.09 * smoothstep(0.9, -1.45, z);
    // Rear fascia drop right at tail tip
    beltY -= 0.16 * smoothstep(-2.08, -2.24, z);
  }
  beltY += frontFlare * 0.02 + rearFlare * 0.028;

  // Fastback coupe roofline (greenhouse from z = +1.05 windshield base to z = -1.92 fastback tail)
  const cabinRise = smoothstep(1.08, 0.12, z) * (1 - smoothstep(-0.35, -1.95, z));
  const roofDome = 0.51 * cabinRise;
  const roofY = Math.max(beltY + 0.015, beltY + roofDome);

  // Tumblehome (inward cabin lean)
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

  // Cap rear (r = 0) and front (r = ringCount - 1)
  const rearCenterIdx = positions.length / 3;
  const rearAvgY =
    rings[0].reduce((acc, v) => acc + v.y, 0) / ptsPerRing;
  positions.push(0, rearAvgY, zValues[0]);
  for (let p = 0; p < ptsPerRing; p++) {
    const pNext = (p + 1) % ptsPerRing;
    indices.push(rearCenterIdx, pNext, p);
  }

  const frontCenterIdx = positions.length / 3;
  const lastR = ringCount - 1;
  const frontAvgY =
    rings[lastR].reduce((acc, v) => acc + v.y, 0) / ptsPerRing;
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

function createBodyGeometry(): THREE.BufferGeometry {
  const steps = 56;
  const zMin = -2.24;
  const zMax = 2.28;
  const zValues: number[] = [];
  for (let i = 0; i <= steps; i++) {
    // Cosine spacing concentrates detail at nose and tail curves
    const u = i / steps;
    const shaped = 0.5 - 0.5 * Math.cos(Math.PI * u);
    zValues.push(zMin + (zMax - zMin) * shaped);
  }

  return buildLoftGeometry(zValues, (z) => {
    const s = sampleCarSection(z);

    // Subtle wheelwell arch cutout at outer lower edge near axles
    const wheelWell =
      0.19 * gaussian(z, 1.36, 0.34) + 0.19 * gaussian(z, -1.36, 0.34);

    // Closed clockwise profile in X-Y plane (20 points around perimeter)
    const rightHalf: [number, number][] = [
      [0.0, s.bottomY],
      [s.wBottom * 0.55, s.bottomY],
      [s.wBottom * 0.95, s.bottomY + wheelWell * 0.85],
      [s.wWheelArch, s.lowerMidY + wheelWell * 0.55],
      [s.wBelt * 1.01, s.beltY - 0.05],
      [s.wBelt, s.beltY],
      [THREE.MathUtils.lerp(s.wBelt, s.wRoof, 0.45), THREE.MathUtils.lerp(s.beltY, s.roofY, 0.52)],
      [s.wRoof, s.roofY - 0.025],
      [s.wRoof * 0.55, s.roofY],
      [0.0, s.roofY + 0.008],
    ];

    const ring: THREE.Vector2[] = [];
    for (let i = 0; i < rightHalf.length; i++) {
      ring.push(new THREE.Vector2(rightHalf[i][0], rightHalf[i][1]));
    }
    for (let i = rightHalf.length - 2; i >= 1; i--) {
      ring.push(new THREE.Vector2(-rightHalf[i][0], rightHalf[i][1]));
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
      [THREE.MathUtils.lerp(wLow, wHigh, 0.48), THREE.MathUtils.lerp(baseGlassY, topGlassY, 0.55)],
      [wHigh, topGlassY - 0.022],
      [wHigh * 0.52, topGlassY],
      [0, topGlassY + 0.008],
    ];

    const ring: THREE.Vector2[] = [];
    for (let i = 0; i < rightHalf.length; i++) {
      ring.push(new THREE.Vector2(rightHalf[i][0], rightHalf[i][1]));
    }
    for (let i = rightHalf.length - 2; i >= 1; i--) {
      ring.push(new THREE.Vector2(-rightHalf[i][0], rightHalf[i][1]));
    }
    return ring;
  });
}

function createSportWheel(
  tireMat: THREE.Material,
  alloyMat: THREE.Material,
  darkAlloyMat: THREE.Material,
  caliperMat: THREE.Material,
  isLeft: boolean
): THREE.Group {
  const wheelGroup = new THREE.Group();
  const radius = 0.35;
  const width = 0.25;

  // Main tire cylinder
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 36, 1, false);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMesh = new THREE.Mesh(tireGeo, tireMat);
  wheelGroup.add(tireMesh);

  // Rounded tire shoulders
  const shoulderGeo = new THREE.TorusGeometry(radius - 0.032, 0.034, 14, 36);
  shoulderGeo.rotateY(Math.PI / 2);
  const s1 = new THREE.Mesh(shoulderGeo, tireMat);
  s1.position.x = width * 0.42;
  const s2 = new THREE.Mesh(shoulderGeo, tireMat);
  s2.position.x = -width * 0.42;
  wheelGroup.add(s1, s2);

  // Inner dark barrel
  const barrelGeo = new THREE.CylinderGeometry(0.255, 0.255, width * 0.92, 32);
  barrelGeo.rotateZ(Math.PI / 2);
  const barrel = new THREE.Mesh(barrelGeo, darkAlloyMat);
  wheelGroup.add(barrel);

  // Outer machined alloy lip
  const sign = isLeft ? 1 : -1;
  const lipGeo = new THREE.TorusGeometry(0.252, 0.016, 12, 36);
  lipGeo.rotateY(Math.PI / 2);
  const lip = new THREE.Mesh(lipGeo, alloyMat);
  lip.position.x = sign * (width * 0.44);
  wheelGroup.add(lip);

  // Center hub cap
  const hubGeo = new THREE.CylinderGeometry(0.062, 0.068, 0.05, 24);
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, alloyMat);
  hub.position.x = sign * (width * 0.41);
  wheelGroup.add(hub);

  // 5 Twin-blade aerodynamic spokes (10 blades)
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

  // Ventilated brake rotor + glowing sport caliper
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

  // Studio automotive materials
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
    color: new THREE.Color("#e0f7ff"),
    emissive: new THREE.Color("#38bdf8"),
    emissiveIntensity: 2.4,
    roughness: 0.1,
  });

  const taillightMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#ff4d6d"),
    emissive: new THREE.Color("#ef4444"),
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });

  // 1. Main Sculpted Body Shell
  const bodyMesh = new THREE.Mesh(createBodyGeometry(), bodyMat);
  bodyMesh.name = "Aero_Body_Shell";
  carRoot.add(bodyMesh);

  // 2. Panoramic Tinted Glass Canopy
  const canopyMesh = new THREE.Mesh(createGlassCanopyGeometry(), glassMat);
  canopyMesh.name = "Panoramic_Canopy";
  carRoot.add(canopyMesh);

  // 3. Front Carbon Aero Splitter & Side Skirts & Rear Diffuser
  const splitterGeo = new THREE.BoxGeometry(1.52, 0.038, 0.36);
  const splitter = new THREE.Mesh(splitterGeo, carbonTrimMat);
  splitter.position.set(0, 0.21, 2.12);
  carRoot.add(splitter);

  for (const side of [-1, 1]) {
    const skirtGeo = new THREE.BoxGeometry(0.07, 0.055, 1.85);
    const skirt = new THREE.Mesh(skirtGeo, carbonTrimMat);
    skirt.position.set(side * 0.86, 0.205, 0);
    carRoot.add(skirt);

    // Side Mirrors
    const mirrorGroup = new THREE.Group();
    const stalk = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.025, 0.045),
      carbonTrimMat
    );
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.075, 0.17),
      bodyMat
    );
    cap.position.set(side * 0.06, 0.03, -0.02);
    mirrorGroup.add(stalk, cap);
    mirrorGroup.position.set(side * 0.84, 0.92, 0.72);
    carRoot.add(mirrorGroup);
  }

  const diffuser = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.11, 0.28),
    carbonTrimMat
  );
  diffuser.position.set(0, 0.25, -2.12);
  carRoot.add(diffuser);

  // 4. Signature Ocean-X Front LED Lightblades + DRL Bar
  const frontLightBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 0.022, 0.05),
    headlightMat
  );
  frontLightBar.position.set(0, 0.545, 2.19);
  carRoot.add(frontLightBar);

  for (const side of [-1, 1]) {
    const mainLamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.042, 0.18),
      headlightMat
    );
    mainLamp.position.set(side * 0.62, 0.575, 2.07);
    mainLamp.rotation.y = side * -0.28;
    mainLamp.rotation.z = side * -0.08;
    carRoot.add(mainLamp);

    // Lower DRL gill accents
    for (let g = 0; g < 3; g++) {
      const gill = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.012, 0.04),
        headlightMat
      );
      gill.position.set(side * 0.66, 0.34 + g * 0.035, 2.14 - g * 0.02);
      gill.rotation.y = side * -0.24;
      carRoot.add(gill);
    }
  }

  // 5. Full-Width Rear Horizon LED Lightbar
  const rearLightBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.54, 0.038, 0.06),
    taillightMat
  );
  rearLightBar.position.set(0, 0.84, -2.21);
  carRoot.add(rearLightBar);

  // 6. 4 Multi-Spoke Sport Wheels
  const wheelCoords: [number, number, number, boolean][] = [
    [0.86, 0.35, 1.36, true],
    [-0.86, 0.35, 1.36, false],
    [0.88, 0.35, -1.36, true],
    [-0.88, 0.35, -1.36, false],
  ];

  for (const [wx, wy, wz, isLeft] of wheelCoords) {
    const wheel = createSportWheel(
      tireMat,
      alloyMat,
      carbonTrimMat,
      caliperMat,
      isLeft
    );
    wheel.position.set(wx, wy, wz);
    carRoot.add(wheel);
  }

  // 7. Internal X-Ray BYD "Blade Battery" Pack + Dual AWD Motors (visible during Hologram Scan!)
  const internalGroup = new THREE.Group();
  internalGroup.name = "Internal_Blade_Battery_Core";
  internalGroup.userData.isInternalCore = true;

  const coreMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#00e5ff"),
    emissive: new THREE.Color("#0ea5e9"),
    emissiveIntensity: 1.6,
    metalness: 0.4,
    roughness: 0.2,
    transparent: true,
    opacity: 0.88,
  });

  const busbarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#fb923c"),
    emissive: new THREE.Color("#f97316"),
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  // 12 Parallel Blade Battery Cells across chassis floor
  const cellGeo = new THREE.BoxGeometry(1.18, 0.065, 0.11);
  for (let i = 0; i < 12; i++) {
    const cell = new THREE.Mesh(cellGeo, coreMat);
    cell.position.set(0, 0.29, -0.82 + i * 0.15);
    cell.userData.isInternalCore = true;
    internalGroup.add(cell);
  }

  // High-voltage longitudinal energy spine + Front/Rear E-Motors
  const spine = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.045, 2.72),
    busbarMat
  );
  spine.position.set(0, 0.34, 0);
  spine.userData.isInternalCore = true;
  internalGroup.add(spine);

  const motorGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.46, 20);
  motorGeo.rotateZ(Math.PI / 2);
  const frontMotor = new THREE.Mesh(motorGeo, coreMat);
  frontMotor.position.set(0, 0.35, 1.36);
  frontMotor.userData.isInternalCore = true;

  const rearMotor = new THREE.Mesh(motorGeo, coreMat);
  rearMotor.position.set(0, 0.35, -1.36);
  rearMotor.userData.isInternalCore = true;

  internalGroup.add(frontMotor, rearMotor);
  carRoot.add(internalGroup);

  return carRoot;
}
