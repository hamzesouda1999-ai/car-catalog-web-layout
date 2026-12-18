import * as THREE from "three";

/* ------------------------------------------------------------------ */
/*  Part roles & labels                                                */
/* ------------------------------------------------------------------ */

export type PartRole =
  | "doorFL"
  | "doorFR"
  | "doorRL"
  | "doorRR"
  | "hood"
  | "trunk"
  | "headlightL"
  | "headlightR"
  | "taillightL"
  | "taillightR"
  | "indicatorL"
  | "indicatorR"
  | "wheelFL"
  | "wheelFR"
  | "wheelRL"
  | "wheelRR"
  | "body";

export const ALL_ROLES: PartRole[] = [
  "doorFL",
  "doorFR",
  "doorRL",
  "doorRR",
  "hood",
  "trunk",
  "headlightL",
  "headlightR",
  "taillightL",
  "taillightR",
  "indicatorL",
  "indicatorR",
  "wheelFL",
  "wheelFR",
  "wheelRL",
  "wheelRR",
  "body",
];

export const ROLE_LABELS: Record<PartRole, string> = {
  doorFL: "باب أمامي يسار",
  doorFR: "باب أمامي يمين",
  doorRL: "باب خلفي يسار",
  doorRR: "باب خلفي يمين",
  hood: "الطابلون (غطاء المحرك)",
  trunk: "الصندوق الخلفي",
  headlightL: "ضوء أمامي يسار",
  headlightR: "ضوء أمامي يمين",
  taillightL: "ضوء خلفي يسار",
  taillightR: "ضوء خلفي يمين",
  indicatorL: "غماز يسار",
  indicatorR: "غماز يمين",
  wheelFL: "عجلة أمامية يسار",
  wheelFR: "عجلة أمامية يمين",
  wheelRL: "عجلة خلفية يسار",
  wheelRR: "عجلة خلفية يمين",
  body: "هيكل السيارة (الطلاء)",
};

export const ARTICULATED_ROLES: PartRole[] = [
  "doorFL",
  "doorFR",
  "doorRL",
  "doorRR",
  "hood",
  "trunk",
];

/* ------------------------------------------------------------------ */
/*  Mapping (manual overrides, persisted by the app)                   */
/* ------------------------------------------------------------------ */

export interface NodeMapping {
  role: PartRole | null;
  flip: boolean;
  pivot: [number, number, number];
  hidden?: boolean;
}

export type Mapping = Record<string, NodeMapping>;

/* ------------------------------------------------------------------ */
/*  Car control state (driven by UI buttons)                           */
/* ------------------------------------------------------------------ */

export interface CarControlState {
  doorFL: boolean;
  doorFR: boolean;
  doorRL: boolean;
  doorRR: boolean;
  hood: boolean;
  trunk: boolean;
  headlights: boolean;
  taillights: boolean;
  indicator: "off" | "left" | "right" | "hazard";
  wheels: boolean;
}

export const DEFAULT_CAR_STATE: CarControlState = {
  doorFL: false,
  doorFR: false,
  doorRL: false,
  doorRR: false,
  hood: false,
  trunk: false,
  headlights: false,
  taillights: false,
  indicator: "off",
  wheels: false,
};

export interface NodeInfo {
  name: string;
  autoRole: PartRole | null;
  role: PartRole | null;
}

/* ------------------------------------------------------------------ */
/*  Auto-detection by node name (English + Arabic keywords)            */
/* ------------------------------------------------------------------ */

const has = (n: string, ...words: string[]) => words.some((w) => n.includes(w));

function sideOf(n: string): "L" | "R" | null {
  if (
    /(^|[\s_\-])(fl|rl)([\s_\-]|$)/.test(n) ||
    n.includes("left") ||
    n.includes("يسار") ||
    /(^|[\s_\-])l([\s_\-]|$)/.test(n)
  )
    return "L";
  if (
    /(^|[\s_\-])(fr|rr)([\s_\-]|$)/.test(n) ||
    n.includes("right") ||
    n.includes("يمين") ||
    /(^|[\s_\-])r([\s_\-]|$)/.test(n)
  )
    return "R";
  return null;
}

function frontRearOf(n: string): "front" | "rear" | null {
  if (
    /(^|[\s_\-])(fl|fr)([\s_\-]|$)/.test(n) ||
    n.includes("front") ||
    n.includes("أمامي")
  )
    return "front";
  if (
    /(^|[\s_\-])(rl|rr)([\s_\-]|$)/.test(n) ||
    n.includes("rear") ||
    n.includes("back") ||
    n.includes("خلفي")
  )
    return "rear";
  return null;
}

export function detectRole(rawName: string): PartRole | null {
  const n = rawName.toLowerCase();
  const side = sideOf(n);
  const fr = frontRearOf(n);

  if (has(n, "door", "باب")) {
    if (side && fr) return `door${fr === "front" ? "F" : "R"}${side}` as PartRole;
    return null;
  }
  if (has(n, "hood", "bonnet", "طابلون", "غطاء المحرك")) return "hood";
  if (has(n, "trunk", "boot", "صندوق", "tailgate", "غطاء الصندوق")) return "trunk";
  if (has(n, "body", "هيكل", "carpaint", "paint")) return "body";
  if (has(n, "indicator", "turn signal", "turnsignal", "blinker", "amber", "غماز", "إشارة")) {
    if (side) return side === "L" ? "indicatorL" : "indicatorR";
    return null;
  }
  if (
    has(
      n,
      "headlight",
      "headlamp",
      "front light",
      "reflector_white",
      "reflactor",
      "light_glass",
      "ضوء أمامي",
      "مصباح أمامي"
    )
  ) {
    if (side) return side === "L" ? "headlightL" : "headlightR";
    return null;
  }
  if (
    has(
      n,
      "taillight",
      "tail light",
      "rear light",
      "emissive_red",
      "red_emiss",
      "reflector_red",
      "ضوء خلفي",
      "مصباح خلفي"
    )
  ) {
    if (side) return side === "L" ? "taillightL" : "taillightR";
    return null;
  }
  if (has(n, "wheel", "tire", "tyre", "جنط", "عجلة", "إطار")) {
    if (side && fr) return `wheel${fr === "front" ? "F" : "R"}${side}` as PartRole;
    return null;
  }
  return null;
}

/**
 * Fallback when the name matches a category but has no side/front info
 * (e.g. Blender default names like "Door", "Door.001"): use world position.
 * Assumes the car front faces +Z and the left side is +X (after normalization).
 */
function fallbackRole(
  name: string,
  center: THREE.Vector3,
  carCenter: THREE.Vector3,
  carSize: THREE.Vector3
): PartRole | null {
  const n = name.toLowerCase();
  const side: "L" | "R" = center.x >= carCenter.x ? "L" : "R";
  const front = center.z >= carCenter.z;

  if (has(n, "door", "باب")) return `door${front ? "F" : "R"}${side}` as PartRole;
  if (has(n, "wheel", "tire", "tyre", "جنط", "عجلة", "إطار")) {
    // Only bind as a wheel if the mesh is actually near a wheel corner
    // (a single mesh containing all 4 wheels sits at the car center -> skip)
    const dx = Math.abs(center.x - carCenter.x);
    const dy = Math.abs(center.y - carCenter.y);
    const dz = Math.abs(center.z - carCenter.z);
    const isCorner =
      dy < carSize.y * 0.3 && dx > carSize.x * 0.26 && dz > carSize.z * 0.26;
    if (!isCorner) return null;
    return `wheel${front ? "F" : "R"}${side}` as PartRole;
  }
  if (has(n, "indicator", "turn signal", "turnsignal", "blinker", "amber", "غماز", "إشارة"))
    return side === "L" ? "indicatorL" : "indicatorR";
  if (
    has(
      n,
      "headlight",
      "headlamp",
      "front light",
      "reflector_white",
      "light_glass",
      "ضوء أمامي",
      "مصباح أمامي"
    )
  )
    return side === "L" ? "headlightL" : "headlightR";
  if (
    has(
      n,
      "taillight",
      "tail light",
      "rear light",
      "emissive_red",
      "red_emiss",
      "reflector_red",
      "ضوء خلفي",
      "مصباح خلفي"
    )
  )
    return side === "L" ? "taillightL" : "taillightR";
  return null;
}

/**
 * Classify a material as a light by name (and emissive color as a fallback).
 * Used for models where lamps share the body mesh via material groups.
 */
function lightCategoryFromMaterial(
  std: THREE.MeshStandardMaterial
): "headlight" | "taillight" | "indicator" | null {
  const n = (std.name || "").toLowerCase();
  if (has(n, "indicator", "amber", "turn", "blinker")) return "indicator";
  if (
    has(n, "headlight", "headlamp", "reflector_white", "reflactor", "light_glass", "front_light")
  )
    return "headlight";
  if (
    has(n, "taillight", "tail_light", "emissive_red", "red_emiss", "reflector_red", "rear_light")
  )
    return "taillight";
  if (
    std.emissive &&
    (std.emissive.r > 0.05 || std.emissive.g > 0.05 || std.emissive.b > 0.05)
  ) {
    const { r, g, b } = std.emissive;
    if (r > 0.4 && g < 0.35 && b < 0.35) return "taillight";
    if (r > 0.4 && g > 0.25 && b < 0.3) return "indicator";
    return "headlight";
  }
  return null;
}

/* ------------------------------------------------------------------ */
/*  Animator                                                           */
/* ------------------------------------------------------------------ */

const DOOR_MAX_ANGLE = 0.95;
const HOOD_MAX_ANGLE = 0.62;
const TRUNK_MAX_ANGLE = 0.55;
const WHEEL_SPIN_SPEED = 7;

interface LightMat {
  mat: THREE.MeshStandardMaterial;
  base: number;
  on: number;
}

interface Binding {
  role: PartRole;
  node: THREE.Object3D;
  pivotNode: THREE.Object3D;
  kind: "door" | "hood" | "trunk" | "light" | "wheel" | "body";
  side: "L" | "R" | null;
  flip: boolean;
  wheelAxis: "x" | "y" | "z";
  mats: LightMat[];
}

function kindOf(role: PartRole): Binding["kind"] {
  if (role.startsWith("door")) return "door";
  if (role === "hood") return "hood";
  if (role === "trunk") return "trunk";
  if (role === "body") return "body";
  if (role.startsWith("wheel")) return "wheel";
  return "light";
}

function sideOfRole(role: PartRole): "L" | "R" | null {
  if (role.endsWith("L")) return "L";
  if (role.endsWith("R")) return "R";
  return null;
}

const DEFAULT_EMISSIVE: Record<string, string> = {
  headlight: "#cfeaff",
  taillight: "#ff4455",
  indicator: "#ffaa22",
};

export class CarAnimator {
  private root: THREE.Object3D;
  private mapping: Mapping = {};
  private state: CarControlState = { ...DEFAULT_CAR_STATE };
  private bindings: Binding[] = [];
  private wrapped: { node: THREE.Object3D; wrapper: THREE.Group }[] = [];
  private nodeInfos: NodeInfo[] = [];
  private angles = new Map<string, number>();
  private carCenter = new THREE.Vector3();
  private carSize = new THREE.Vector3(1, 1, 1);
  private bodyMats: { mat: THREE.MeshStandardMaterial; original: THREE.Color }[] = [];
  private originalColors = new Map<string, THREE.Color>();

  constructor(root: THREE.Object3D) {
    this.root = root;
  }

  setMapping(m: Mapping) {
    this.mapping = m;
    this.rebind();
  }

  setState(s: CarControlState) {
    this.state = s;
  }

  getState(): CarControlState {
    return this.state;
  }

  getNodeInfos(): NodeInfo[] {
    return this.nodeInfos;
  }

  getAvailableRoles(): PartRole[] {
    return [...new Set(this.bindings.map((b) => b.role))];
  }

  getRoleCenter(role: PartRole): THREE.Vector3 | null {
    const bs = this.bindings.filter((b) => b.role === role);
    if (bs.length === 0) return null;
    const v = new THREE.Vector3();
    for (const b of bs) {
      const c = new THREE.Vector3();
      new THREE.Box3().setFromObject(b.node).getCenter(c);
      v.add(c);
    }
    return v.multiplyScalar(1 / bs.length);
  }

  /* ---------------- Body paint color ---------------- */

  setBodyColor(hex: string | null) {
    for (const e of this.bodyMats) {
      if (hex) e.mat.color.set(hex);
      else e.mat.color.copy(e.original);
    }
  }

  getBodyMaterialNames(): string[] {
    return [...new Set(this.bodyMats.map((e) => e.mat.name || "(بدون اسم)"))];
  }

  /* ---------------- Rebinding ---------------- */

  private unwrapAll() {
    for (const { node, wrapper } of this.wrapped) {
      const parent = wrapper.parent;
      if (parent) {
        parent.add(node);
        node.position.copy(wrapper.position).add(node.position);
      }
    }
    this.wrapped = [];
    this.bindings = [];
    this.bodyMats = [];
  }

  rebind() {
    this.unwrapAll();
    const infos: NodeInfo[] = [];
    const carBox = new THREE.Box3().setFromObject(this.root);
    this.carCenter = carBox.getCenter(new THREE.Vector3());
    this.carSize = carBox.getSize(new THREE.Vector3());

    const candidates: THREE.Object3D[] = [];
    this.root.traverse((obj) => {
      if (obj !== this.root && obj.name && obj.name.trim().length > 0) {
        candidates.push(obj);
      }
    });

    const lightMatCache = new Map<string, LightMat>();

    for (const node of candidates) {
      const name = node.name;
      const mapped = this.mapping[name];
      node.visible = !(mapped?.hidden);
      const auto = detectRole(name);
      let role: PartRole | null = mapped ? mapped.role : auto;
      if (!mapped && !role) {
        const c = new THREE.Box3().setFromObject(node).getCenter(new THREE.Vector3());
        role = fallbackRole(name, c, this.carCenter, this.carSize);
      }
      infos.push({ name, autoRole: auto, role });
      if (!role) continue;
      this.bindNode(node, role, mapped, lightMatCache);
    }

    // Geometric fallbacks for unnamed parts
    this.bindCornerWheels(infos);
    this.bindBodyFallback(infos);

    // Safety net: lights that only exist as materials on shared meshes
    this.scanMaterialLights(infos, lightMatCache);

    // Paint materials for color changing
    this.collectBodyMaterials();

    this.nodeInfos = infos;
  }

  private bindNode(
    node: THREE.Object3D,
    role: PartRole,
    mapped: NodeMapping | undefined,
    lightMatCache: Map<string, LightMat>
  ) {
    const kind = kindOf(role);
    const flip = mapped?.flip ?? false;
    const pivot = mapped?.pivot ?? ([0, 0, 0] as [number, number, number]);

    if (kind === "light") {
      const mats = this.collectLightMaterials(node, role, lightMatCache);
      // If the mesh spans both sides (e.g. one mesh with both lamps), bind L + R
      const center = new THREE.Box3().setFromObject(node).getCenter(new THREE.Vector3());
      const spansBoth =
        Math.abs(center.x - this.carCenter.x) < this.carSize.x * 0.12;
      const base = role.replace(/[LR]$/, "");
      if (spansBoth) {
        this.bindings.push({
          role: `${base}L` as PartRole,
          node,
          pivotNode: node,
          kind,
          side: "L",
          flip: false,
          wheelAxis: "x",
          mats,
        });
        this.bindings.push({
          role: `${base}R` as PartRole,
          node,
          pivotNode: node,
          kind,
          side: "R",
          flip: false,
          wheelAxis: "x",
          mats,
        });
      } else {
        this.bindings.push({
          role,
          node,
          pivotNode: node,
          kind,
          side: sideOfRole(role),
          flip: false,
          wheelAxis: "x",
          mats,
        });
      }
      return;
    }

    let pivotNode: THREE.Object3D = node;
    let wheelAxis: "x" | "y" | "z" = "x";

    if (kind === "door" || kind === "hood" || kind === "trunk") {
      const parent = node.parent;
      if (!parent) return;
      const wrapper = new THREE.Group();
      wrapper.position.copy(node.position);
      parent.add(wrapper);
      wrapper.add(node);
      node.position.set(-pivot[0], -pivot[1], -pivot[2]);
      this.wrapped.push({ node, wrapper });
      pivotNode = wrapper;
    } else if (kind === "wheel") {
      wheelAxis = this.detectWheelAxis(node);
    }

    this.bindings.push({
      role,
      node,
      pivotNode,
      kind,
      side: sideOfRole(role),
      flip,
      wheelAxis,
      mats: [],
    });
  }

  private prepareLightMaterial(
    std: THREE.MeshStandardMaterial,
    role: PartRole,
    cache: Map<string, LightMat>
  ): LightMat | null {
    if (!("emissive" in std)) return null;
    const cached = cache.get(std.uuid);
    if (cached) return cached;

    let entry: LightMat;
    if (std.userData.__partBound) {
      // Already cloned in a previous rebind — reuse stored levels
      entry = {
        mat: std,
        base: (std.userData.__lightBase as number) ?? 1,
        on: (std.userData.__lightOn as number) ?? 2.6,
      };
    } else {
      const category = role.startsWith("headlight")
        ? "headlight"
        : role.startsWith("taillight")
          ? "taillight"
          : "indicator";
      const cloned = std.clone();
      cloned.userData.__partBound = true;
      const hadEmissive =
        cloned.emissive &&
        (cloned.emissive.r > 0.02 ||
          cloned.emissive.g > 0.02 ||
          cloned.emissive.b > 0.02);
      let base: number;
      let on: number;
      if (hadEmissive) {
        base = cloned.emissiveIntensity || 1;
        on = Math.max(2.6, base * 1.8);
      } else {
        cloned.emissive.set(DEFAULT_EMISSIVE[category]);
        base = 0.12;
        on = 2.8;
      }
      cloned.userData.__lightBase = base;
      cloned.userData.__lightOn = on;
      entry = { mat: cloned, base, on };
    }
    cache.set(std.uuid, entry);
    return entry;
  }

  private collectLightMaterials(
    node: THREE.Object3D,
    role: PartRole,
    cache: Map<string, LightMat>
  ): LightMat[] {
    const out: LightMat[] = [];
    const seen = new Set<string>();
    node.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      const rawMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const nextMats = rawMats.map((m) => {
        const std = m as THREE.MeshStandardMaterial;
        if (!std || !("emissive" in std)) return m;
        const entry = this.prepareLightMaterial(std, role, cache);
        return entry ? entry.mat : m;
      });
      mesh.material = Array.isArray(mesh.material) ? nextMats : nextMats[0];
      for (const m of nextMats) {
        const std = m as THREE.MeshStandardMaterial;
        if (std && "emissive" in std && !seen.has(std.uuid)) {
          seen.add(std.uuid);
          const entry = cache.get(std.uuid);
          if (entry) out.push(entry);
        }
      }
    });
    return out;
  }

  private bindCornerWheels(infos: NodeInfo[]) {
    const have = new Set(
      this.bindings.filter((b) => b.kind === "wheel").map((b) => b.role)
    );
    if (have.size >= 4) return;
    const bound = new Set(this.bindings.map((b) => b.node.uuid));
    const c = this.carCenter;
    const s = this.carSize;

    this.root.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh || bound.has(obj.uuid)) return;
      const center = new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3());
      const dx = center.x - c.x;
      const dy = center.y - c.y;
      const dz = center.z - c.z;
      const isCorner =
        Math.abs(dy) < s.y * 0.3 &&
        Math.abs(dx) > s.x * 0.26 &&
        Math.abs(dz) > s.z * 0.26;
      if (!isCorner) return;
      const role = `wheel${dz >= 0 ? "F" : "R"}${dx >= 0 ? "L" : "R"}` as PartRole;
      if (have.has(role)) return;
      have.add(role);
      bound.add(obj.uuid);
      this.bindings.push({
        role,
        node: obj,
        pivotNode: obj,
        kind: "wheel",
        side: sideOfRole(role),
        flip: false,
        wheelAxis: this.detectWheelAxis(obj),
        mats: [],
      });
      const info = infos.find((i) => i.name === obj.name);
      if (info && !info.role) info.role = role;
    });
  }

  private bindBodyFallback(infos: NodeInfo[]) {
    if (this.bindings.some((b) => b.kind === "body")) return;
    const bound = new Set(this.bindings.map((b) => b.node.uuid));
    const best: { node: THREE.Object3D | null; tris: number } = { node: null, tris: -1 };

    this.root.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh || bound.has(obj.uuid)) return;
      const geo = (obj as THREE.Mesh).geometry;
      const pos = geo.attributes.position;
      if (!pos) return;
      const tris = geo.index ? geo.index.count / 3 : pos.count / 3;
      if (tris > best.tris) {
        best.tris = tris;
        best.node = obj;
      }
    });

    if (!best.node) return;
    const node = best.node;
    this.bindings.push({
      role: "body",
      node,
      pivotNode: node,
      kind: "body",
      side: null,
      flip: false,
      wheelAxis: "x",
      mats: [],
    });
    const info = infos.find((i) => i.name === node.name);
    if (info && !info.role) info.role = "body";
  }

  private scanMaterialLights(infos: NodeInfo[], cache: Map<string, LightMat>) {
    const lightBound = new Set(
      this.bindings.filter((b) => b.kind === "light").map((b) => b.node.uuid)
    );
    const wheelSubtree = new Set<string>();
    for (const b of this.bindings) {
      if (b.kind === "wheel") b.node.traverse((o) => wheelSubtree.add(o.uuid));
    }

    this.root.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      if (lightBound.has(obj.uuid) || wheelSubtree.has(obj.uuid)) return;
      const mesh = obj as THREE.Mesh;
      const rawMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];

      let category: "headlight" | "taillight" | "indicator" | null = null;
      for (const m of rawMats) {
        const std = m as THREE.MeshStandardMaterial;
        if (std && "emissive" in std) {
          category = lightCategoryFromMaterial(std);
          if (category) break;
        }
      }
      if (!category) return;

      const role = `${category}L` as PartRole;
      const nextMats = rawMats.map((m) => {
        const std = m as THREE.MeshStandardMaterial;
        if (!std || !("emissive" in std)) return m;
        if (lightCategoryFromMaterial(std) !== category) return m;
        const entry = this.prepareLightMaterial(std, role, cache);
        return entry ? entry.mat : m;
      });
      mesh.material = Array.isArray(mesh.material) ? nextMats : nextMats[0];

      const mats: LightMat[] = [];
      for (const m of nextMats) {
        const entry = cache.get((m as THREE.MeshStandardMaterial).uuid);
        if (entry && !mats.includes(entry)) mats.push(entry);
      }
      if (mats.length === 0) return;

      this.bindings.push({
        role: `${category}L` as PartRole,
        node: obj,
        pivotNode: obj,
        kind: "light",
        side: "L",
        flip: false,
        wheelAxis: "x",
        mats,
      });
      this.bindings.push({
        role: `${category}R` as PartRole,
        node: obj,
        pivotNode: obj,
        kind: "light",
        side: "R",
        flip: false,
        wheelAxis: "x",
        mats,
      });
      lightBound.add(obj.uuid);
      const info = infos.find((i) => i.name === obj.name);
      if (info && !info.role) info.role = `${category}L` as PartRole;
    });
  }

  private collectBodyMaterials() {
    this.bodyMats = [];
    const bodyNodes = this.bindings.filter((b) => b.kind === "body").map((b) => b.node);
    const seen = new Set<string>();

    const collect = (skipDecorative: boolean) => {
      for (const node of bodyNodes) {
        node.traverse((obj) => {
          if (!(obj as THREE.Mesh).isMesh) return;
          const mesh = obj as THREE.Mesh;
          const rawMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of rawMats) {
            const std = m as THREE.MeshStandardMaterial;
            if (!std || !("color" in std) || seen.has(std.uuid)) continue;
            const name = (std.name || "").toLowerCase();
            const decorative = has(
              name,
              "glass",
              "window",
              "زجاج",
              "light",
              "lamp",
              "reflector",
              "emissive",
              "chrome",
              "tire",
              "rubber"
            );
            const emissive =
              std.emissive &&
              (std.emissive.r > 0.02 || std.emissive.g > 0.02 || std.emissive.b > 0.02);
            if (skipDecorative && (decorative || emissive)) continue;
            seen.add(std.uuid);
            if (!this.originalColors.has(std.uuid)) {
              this.originalColors.set(std.uuid, std.color.clone());
            }
            this.bodyMats.push({
              mat: std,
              original: this.originalColors.get(std.uuid) as THREE.Color,
            });
          }
        });
      }
    };

    collect(true);
    if (this.bodyMats.length === 0) collect(false);
  }

  private detectWheelAxis(node: THREE.Object3D): "x" | "y" | "z" {
    const box = new THREE.Box3().setFromObject(node);
    const size = box.getSize(new THREE.Vector3());
    if (size.x <= size.y && size.x <= size.z) return "x";
    if (size.y <= size.x && size.y <= size.z) return "y";
    return "z";
  }

  update(dt: number, t: number) {
    const k = 1 - Math.exp(-4.5 * dt);
    const stateRec = this.state as unknown as Record<string, boolean>;

    for (const b of this.bindings) {
      if (b.kind === "door") {
        const open = Boolean(stateRec[b.role]);
        const key = b.node.uuid;
        const cur0 = this.angles.get(key) ?? 0;
        const cur = cur0 + ((open ? DOOR_MAX_ANGLE : 0) - cur0) * k;
        this.angles.set(key, cur);
        const sign = (b.side === "L" ? -1 : 1) * (b.flip ? -1 : 1);
        b.pivotNode.rotation.y = sign * cur;
      } else if (b.kind === "hood" || b.kind === "trunk") {
        const open = Boolean(stateRec[b.role]);
        const key = b.node.uuid;
        const max = b.kind === "hood" ? HOOD_MAX_ANGLE : TRUNK_MAX_ANGLE;
        const cur0 = this.angles.get(key) ?? 0;
        const cur = cur0 + ((open ? max : 0) - cur0) * k;
        this.angles.set(key, cur);
        const baseSign = b.kind === "hood" ? -1 : 1;
        b.pivotNode.rotation.x = baseSign * (b.flip ? -1 : 1) * cur;
      } else if (b.kind === "light") {
        const isHead = b.role.startsWith("headlight");
        const isTail = b.role.startsWith("taillight");
        const isInd = b.role.startsWith("indicator");
        const indActive =
          this.state.indicator === "hazard" ||
          (this.state.indicator === "left" && b.side === "L") ||
          (this.state.indicator === "right" && b.side === "R");
        const blinkOn = Math.sin(t * 7) > -0.25;

        for (const lm of b.mats) {
          let target = lm.base;
          if (isHead && this.state.headlights) target = lm.on;
          if (isTail && this.state.taillights) target = lm.on;
          if (isInd && indActive) target = blinkOn ? lm.on : lm.base * 0.35;
          const kk = isInd ? 1 - Math.exp(-20 * dt) : 1 - Math.exp(-8 * dt);
          lm.mat.emissiveIntensity += (target - lm.mat.emissiveIntensity) * kk;
        }
      } else if (b.kind === "wheel") {
        if (this.state.wheels) {
          b.node.rotation[b.wheelAxis] += WHEEL_SPIN_SPEED * dt;
        }
      }
      // "body" bindings need no per-frame update
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Horn synth (Web Audio, no asset needed)                            */
/* ------------------------------------------------------------------ */

export class HornSynth {
  private ctx: AudioContext | null = null;
  private oscs: OscillatorNode[] = [];
  private gain: GainNode | null = null;
  private startedAt = 0;

  start() {
    if (this.oscs.length > 0) return;
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return;
    this.ctx ??= new AC();
    const ctx = this.ctx;
    if (ctx.state === "suspended") void ctx.resume();

    this.gain = ctx.createGain();
    this.gain.gain.setValueAtTime(0, ctx.currentTime);
    this.gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.03);
    this.gain.connect(ctx.destination);

    const freqs = [392, 494]; // dual-tone car horn (G4 + B4)
    this.oscs = freqs.map((f) => {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 1800;
      o.connect(lp);
      lp.connect(this.gain as GainNode);
      o.start();
      return o;
    });
    this.startedAt = ctx.currentTime;
  }

  stop() {
    if (!this.ctx || !this.gain) return;
    const ctx = this.ctx;
    const t = Math.max(ctx.currentTime, this.startedAt + 0.12);
    this.gain.gain.setValueAtTime(this.gain.gain.value, t);
    this.gain.gain.linearRampToValueAtTime(0, t + 0.09);
    const oscs = this.oscs;
    this.oscs = [];
    for (const o of oscs) {
      try {
        o.stop(t + 0.12);
      } catch {
        /* already stopped */
      }
    }
    this.gain = null;
  }
}
