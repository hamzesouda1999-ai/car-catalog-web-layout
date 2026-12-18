import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  createHologramMaterial,
  createHologramUniforms,
} from "../three/hologramShader";
import { createProceduralShowroomCar } from "../three/createProceduralCar";
import {
  Sparkles,
  Lock,
  Unlock,
  MousePointerClick,
  Upload,
  RotateCw,
  Cpu,
  BatteryCharging,
  Gauge,
  Wind,
} from "lucide-react";

export interface ModelStats {
  sourceName: string;
  isCustom: boolean;
  meshes: number;
  vertices: number;
  triangles: number;
}

export interface HologramThemePreset {
  id: string;
  label: string;
  primary: string;
  accent: string;
}

export const HOLOGRAM_THEMES: HologramThemePreset[] = [
  { id: "cyan", label: "أزرق هولوغرام BYD", primary: "#00e5ff", accent: "#38bdf8" },
  { id: "emerald", label: "أخضر نيون Blade", primary: "#10b981", accent: "#34d399" },
  { id: "amber", label: "برتقالي Cyber", primary: "#f97316", accent: "#facc15" },
  { id: "violet", label: "بنفسجي مستقبلي", primary: "#a855f7", accent: "#ec4899" },
];

interface HologramCarStageProps {
  customFile: File | null;
  onDropCustomFile: (file: File) => void;
  onStatsChange: (stats: ModelStats) => void;
  theme: HologramThemePreset;
  spinSpeed: number;
  wireframeIntensity: number;
  scanDensity: number;
  xrayMode: boolean;
  forceHologram: boolean;
  compactCardMode?: boolean;
}

interface StoredMaterialEntry {
  material: THREE.Material & {
    opacity: number;
    transparent: boolean;
    depthWrite: boolean;
  };
  baseOpacity: number;
  baseTransparent: boolean;
}

export const HologramCarStage: React.FC<HologramCarStageProps> = ({
  customFile,
  onDropCustomFile,
  onStatsChange,
  theme,
  spinSpeed,
  wireframeIntensity,
  scanDensity,
  xrayMode,
  forceHologram,
  compactCardMode = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isHoveringCar, setIsHoveringCar] = useState(false);
  const [isLockedHologram, setIsLockedHologram] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Mutable live refs read inside 60fps requestAnimationFrame loop
  const stateRef = useRef({
    isHovering: false,
    isLocked: false,
    forceHologram: false,
    spinSpeed: 0.9,
    wireframeIntensity: 0.38,
    scanDensity: 58,
    xrayMode: true,
    holoMix: 0,
    currentSpinVel: 0,
    scanProgress: 0,
    glitchAmount: 0,
    pointerNdcX: 0,
    pointerNdcY: 0,
  });

  // Sync props & React states into stateRef
  useEffect(() => {
    stateRef.current.isHovering = isHoveringCar;
    stateRef.current.isLocked = isLockedHologram;
    stateRef.current.forceHologram = forceHologram;
    stateRef.current.spinSpeed = spinSpeed;
    stateRef.current.wireframeIntensity = wireframeIntensity;
    stateRef.current.scanDensity = scanDensity;
    stateRef.current.xrayMode = xrayMode;
  }, [
    isHoveringCar,
    isLockedHologram,
    forceHologram,
    spinSpeed,
    wireframeIntensity,
    scanDensity,
    xrayMode,
  ]);

  // Refs to Three.js scene objects needed across effects
  const threeCtxRef = useRef<{
    scene: THREE.Scene;
    turntable: THREE.Group;
    carSlot: THREE.Group;
    holoUniforms: ReturnType<typeof createHologramUniforms>;
    holoMaterial: THREE.ShaderMaterial;
    wireMaterial: THREE.MeshBasicMaterial;
    ringMatOuter: THREE.MeshBasicMaterial;
    ringMatInner: THREE.MeshBasicMaterial;
    scanRingMat: THREE.MeshBasicMaterial;
    particlesMat: THREE.PointsMaterial;
    studioMaterials: StoredMaterialEntry[];
    internalCoreMeshes: THREE.Mesh[];
    hitBox: THREE.Box3;
    triggerPulse: () => void;
    loadCarObject: (root: THREE.Object3D, sourceName: string, isCustom: boolean) => void;
  } | null>(null);

  // Update theme colors dynamically without rebuilding WebGL
  useEffect(() => {
    const ctx = threeCtxRef.current;
    if (!ctx) return;
    ctx.holoUniforms.uColor.value.set(theme.primary);
    ctx.holoUniforms.uAccentColor.value.set(theme.accent);
    ctx.wireMaterial.color.set(theme.primary);
    ctx.ringMatOuter.color.set(theme.primary);
    ctx.ringMatInner.color.set(theme.accent);
    ctx.scanRingMat.color.set(theme.primary);
    ctx.particlesMat.color.set(theme.primary);
  }, [theme]);

  // Core Three.js Initialization
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2("#060a10", 0.042);

    const camera = new THREE.PerspectiveCamera(
      38,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(4.15, 1.95, 4.55);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // Procedural Studio Reflections via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // OrbitControls for 360° user drag inspection
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 0.62, 0);
    controls.minDistance = 2.8;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI * 0.485; // keep above floor
    controls.minPolarAngle = Math.PI * 0.12;
    controls.enablePan = false;

    // Studio Lighting
    const ambientLight = new THREE.AmbientLight("#b9d5f2", 0.55);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight("#ffffff", 2.2);
    keyLight.position.set(5, 8, 5);
    scene.add(keyLight);

    const cyanRimLight = new THREE.DirectionalLight("#38bdf8", 1.65);
    cyanRimLight.position.set(-6, 4, -5);
    scene.add(cyanRimLight);

    const underGlowLight = new THREE.PointLight("#00e5ff", 0, 7.5);
    underGlowLight.position.set(0, 0.35, 0);
    scene.add(underGlowLight);

    // Showroom Pedestal & Hologram Emitter Platform
    const pedestalGroup = new THREE.Group();
    scene.add(pedestalGroup);

    const platformGeo = new THREE.CylinderGeometry(2.75, 2.92, 0.08, 72);
    const platformMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#0b111b"),
      metalness: 0.78,
      roughness: 0.28,
    });
    const platformMesh = new THREE.Mesh(platformGeo, platformMat);
    platformMesh.position.y = -0.042;
    pedestalGroup.add(platformMesh);

    // Subtle showroom floor grid
    const polarGrid = new THREE.PolarGridHelper(
      3.6,
      16,
      8,
      64,
      0x1e293b,
      0x0f172a
    );
    polarGrid.position.y = -0.002;
    pedestalGroup.add(polarGrid);

    // Holographic Projector Concentric Rings (illuminate & counter-rotate on hover/click)
    const ringMatOuter = new THREE.MeshBasicMaterial({
      color: new THREE.Color(theme.primary),
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const ringMatInner = new THREE.MeshBasicMaterial({
      color: new THREE.Color(theme.accent),
      transparent: true,
      opacity: 0.06,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const outerProjectorRing = new THREE.Mesh(
      new THREE.RingGeometry(2.42, 2.5, 96),
      ringMatOuter
    );
    outerProjectorRing.rotation.x = -Math.PI / 2;
    outerProjectorRing.position.y = 0.006;
    pedestalGroup.add(outerProjectorRing);

    // Segmented HUD degree ticks ring
    const tickGroup = new THREE.Group();
    tickGroup.position.y = 0.008;
    const tickGeo = new THREE.PlaneGeometry(0.035, 0.16);
    tickGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 36; i++) {
      const tick = new THREE.Mesh(tickGeo, ringMatInner);
      const angle = (i / 36) * Math.PI * 2;
      tick.position.set(Math.sin(angle) * 2.22, 0, Math.cos(angle) * 2.22);
      tick.rotation.y = angle;
      tickGroup.add(tick);
    }
    pedestalGroup.add(tickGroup);

    const innerProjectorRing = new THREE.Mesh(
      new THREE.RingGeometry(1.72, 1.76, 72),
      ringMatInner
    );
    innerProjectorRing.rotation.x = -Math.PI / 2;
    innerProjectorRing.position.y = 0.007;
    pedestalGroup.add(innerProjectorRing);

    // Vertical Sweeping Laser Scan Ring
    const scanRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(theme.primary),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const scanRingMesh = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.014, 12, 96),
      scanRingMat
    );
    scanRingMesh.rotation.x = Math.PI / 2;
    scanRingMesh.position.y = 0.02;
    scene.add(scanRingMesh);

    // Floating Rising Hologram Particles
    const particleCount = 160;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleSpeeds = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.75 + Math.random() * 1.75;
      particlePositions[i * 3] = Math.cos(angle) * radius;
      particlePositions[i * 3 + 1] = Math.random() * 1.8;
      particlePositions[i * 3 + 2] = Math.sin(angle) * radius;
      particleSpeeds[i] = 0.35 + Math.random() * 0.65;
    }
    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(particlePositions, 3)
    );
    const particlesMat = new THREE.PointsMaterial({
      color: new THREE.Color(theme.primary),
      size: 0.035,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particlesPoints = new THREE.Points(particlesGeo, particlesMat);
    scene.add(particlesPoints);

    // Rotating Turntable + Car Slot
    const turntable = new THREE.Group();
    turntable.rotation.y = -0.52; // Heroic 3/4 showroom angle
    scene.add(turntable);

    const carSlot = new THREE.Group();
    turntable.add(carSlot);

    // Shared Hologram Shader & Wireframe Materials
    const holoUniforms = createHologramUniforms(theme.primary, theme.accent);
    const holoMaterial = createHologramMaterial(holoUniforms);

    const wireMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(theme.primary),
      wireframe: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const studioMaterials: StoredMaterialEntry[] = [];
    const internalCoreMeshes: THREE.Mesh[] = [];
    const hitBox = new THREE.Box3(
      new THREE.Vector3(-1.15, 0, -2.4),
      new THREE.Vector3(1.15, 1.55, 2.4)
    );

    const disposeCarSlot = () => {
      carSlot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          if (!mesh.userData.isHoloOverlay && mesh.geometry) {
            mesh.geometry.dispose();
          }
          if (!mesh.userData.isHoloOverlay && mesh.material) {
            const mats = Array.isArray(mesh.material)
              ? mesh.material
              : [mesh.material];
            mats.forEach((m) => m.dispose());
          }
        }
      });
      carSlot.clear();
      studioMaterials.length = 0;
      internalCoreMeshes.length = 0;
    };

    const triggerPulse = () => {
      stateRef.current.scanProgress = 0.01;
      stateRef.current.glitchAmount = 1.0;
    };

    const loadCarObject = (
      rawRoot: THREE.Object3D,
      sourceName: string,
      isCustom: boolean
    ) => {
      disposeCarSlot();

      // Collect static list of original meshes BEFORE attaching overlays
      const originalMeshes: THREE.Mesh[] = [];
      rawRoot.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          originalMeshes.push(child as THREE.Mesh);
        }
      });

      // Normalize scale & center on pedestal (length ~ 4.52 units, resting on y = 0)
      rawRoot.updateMatrixWorld(true);
      const rawBox = new THREE.Box3().setFromObject(rawRoot);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
      const targetScale = 4.52 / maxDim;
      rawRoot.scale.multiplyScalar(targetScale);

      rawRoot.updateMatrixWorld(true);
      const scaledBox = new THREE.Box3().setFromObject(rawRoot);
      const center = scaledBox.getCenter(new THREE.Vector3());
      rawRoot.position.x -= center.x;
      rawRoot.position.z -= center.z;
      rawRoot.position.y -= scaledBox.min.y;

      // Update generous raycast hitBox
      rawRoot.updateMatrixWorld(true);
      const finalBox = new THREE.Box3().setFromObject(rawRoot);
      hitBox.copy(finalBox).expandByScalar(0.22);

      let vertexCount = 0;
      let triangleCount = 0;

      for (const mesh of originalMeshes) {
        const geo = mesh.geometry;
        if (!geo.attributes.normal) {
          geo.computeVertexNormals();
        }
        const posAttr = geo.attributes.position;
        if (posAttr) {
          vertexCount += posAttr.count;
          triangleCount += geo.index
            ? Math.round(geo.index.count / 3)
            : Math.round(posAttr.count / 3);
        }

        if (mesh.userData.isInternalCore) {
          internalCoreMeshes.push(mesh);
          // Add hologram shimmer onto internal battery cells too
          const coreHolo = new THREE.Mesh(geo, holoMaterial);
          coreHolo.userData.isHoloOverlay = true;
          coreHolo.raycast = () => {};
          mesh.add(coreHolo);
          continue;
        }

        // Clone / prepare original studio PBR material(s) so opacity cross-fades cleanly
        const prepareSingleMaterial = (mat: THREE.Material): THREE.Material => {
          const cloned = mat.clone() as THREE.Material & {
            opacity: number;
            transparent: boolean;
            depthWrite: boolean;
            metalness?: number;
            roughness?: number;
          };
          // Give untextured OBJ default materials sleek automotive metallic finish
          if (
            isCustom &&
            (cloned.type === "MeshPhongMaterial" ||
              cloned.type === "MeshLambertMaterial")
          ) {
            const std = new THREE.MeshStandardMaterial({
              color:
                (cloned as unknown as { color?: THREE.Color }).color ??
                new THREE.Color("#7b8fa6"),
              metalness: 0.78,
              roughness: 0.22,
            });
            studioMaterials.push({
              material: std,
              baseOpacity: 1,
              baseTransparent: false,
            });
            return std;
          }

          studioMaterials.push({
            material: cloned,
            baseOpacity: cloned.opacity ?? 1,
            baseTransparent: Boolean(cloned.transparent),
          });
          return cloned;
        };

        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map(prepareSingleMaterial);
        } else if (mesh.material) {
          mesh.material = prepareSingleMaterial(mesh.material);
        }

        // Attach Zero-Copy Hologram Shader Shell + Tech Wireframe Shell
        const holoShell = new THREE.Mesh(geo, holoMaterial);
        holoShell.userData.isHoloOverlay = true;
        holoShell.renderOrder = 4;
        holoShell.raycast = () => {};

        const wireShell = new THREE.Mesh(geo, wireMaterial);
        wireShell.userData.isHoloOverlay = true;
        wireShell.renderOrder = 5;
        wireShell.raycast = () => {};

        mesh.add(holoShell, wireShell);
      }

      carSlot.add(rawRoot);
      triggerPulse();

      onStatsChange({
        sourceName,
        isCustom,
        meshes: originalMeshes.length,
        vertices: vertexCount,
        triangles: triangleCount,
      });
    };

    // Load built-in sculpted procedural 3D car immediately
    const initialCar = createProceduralShowroomCar();
    loadCarObject(initialCar, "BYD Seal Concept (Procedural 3D)", false);

    threeCtxRef.current = {
      scene,
      turntable,
      carSlot,
      holoUniforms,
      holoMaterial,
      wireMaterial,
      ringMatOuter,
      ringMatInner,
      scanRingMat,
      particlesMat,
      studioMaterials,
      internalCoreMeshes,
      hitBox,
      triggerPulse,
      loadCarObject,
    };

    // Pointer Raycasting for Exact Car Hover & Click Detection
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const localRay = new THREE.Ray();
    const invTurntableMatrix = new THREE.Matrix4();
    let downPos = { x: 0, y: 0 };

    const checkRayHitsCar = (clientX: number, clientY: number): boolean => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return false;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      stateRef.current.pointerNdcX = pointerNdc.x;
      stateRef.current.pointerNdcY = pointerNdc.y;

      raycaster.setFromCamera(pointerNdc, camera);
      invTurntableMatrix.copy(turntable.matrixWorld).invert();
      localRay.copy(raycaster.ray).applyMatrix4(invTurntableMatrix);
      return localRay.intersectsBox(hitBox);
    };

    const onPointerMove = (e: PointerEvent) => {
      const hits = checkRayHitsCar(e.clientX, e.clientY);
      if (hits !== stateRef.current.isHovering) {
        if (hits && !stateRef.current.isLocked) {
          triggerPulse();
        }
        stateRef.current.isHovering = hits;
        setIsHoveringCar(hits);
      }
      renderer.domElement.style.cursor = hits ? "pointer" : "grab";
    };

    const onPointerLeave = () => {
      if (stateRef.current.isHovering) {
        stateRef.current.isHovering = false;
        setIsHoveringCar(false);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist < 6) {
        const hits = checkRayHitsCar(e.clientX, e.clientY);
        if (hits) {
          const nextLocked = !stateRef.current.isLocked;
          stateRef.current.isLocked = nextLocked;
          setIsLockedHologram(nextLocked);
          triggerPulse();
        }
      }
    };

    const domElem = renderer.domElement;
    domElem.addEventListener("pointermove", onPointerMove);
    domElem.addEventListener("pointerleave", onPointerLeave);
    domElem.addEventListener("pointerdown", onPointerDown);
    domElem.addEventListener("pointerup", onPointerUp);

    // Responsive ResizeObserver (handles smooth transition between Full Stage & Card Preview!)
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          renderer.setSize(width, height);
        }
      }
    });
    resizeObserver.observe(container);

    // 60 FPS Animation Loop
    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const st = stateRef.current;

      const targetHolo =
        st.isHovering || st.isLocked || st.forceHologram ? 1.0 : 0.0;
      st.holoMix = THREE.MathUtils.lerp(
        st.holoMix,
        targetHolo,
        1 - Math.exp(-5.5 * dt)
      );

      // Smooth 3D Car Rotation ("عم بتفتل ثري دي بتأثير الهولوغرام")
      const targetSpin = targetHolo > 0.5 ? st.spinSpeed : 0.0;
      st.currentSpinVel = THREE.MathUtils.lerp(
        st.currentSpinVel,
        targetSpin,
        1 - Math.exp(-3.8 * dt)
      );
      turntable.rotation.y += st.currentSpinVel * dt;

      // Subtle holographic anti-gravity levitation & mouse tilt
      const targetFloatY =
        st.holoMix * (0.045 + Math.sin(elapsed * 2.6) * 0.018);
      carSlot.position.y = THREE.MathUtils.lerp(
        carSlot.position.y,
        targetFloatY,
        0.1
      );
      carSlot.rotation.x = THREE.MathUtils.lerp(
        carSlot.rotation.x,
        st.pointerNdcY * 0.025 * st.holoMix,
        0.08
      );
      carSlot.rotation.z = THREE.MathUtils.lerp(
        carSlot.rotation.z,
        -st.pointerNdcX * 0.025 * st.holoMix,
        0.08
      );

      // Laser Sweep Wave Progression
      if (st.scanProgress > 0) {
        st.scanProgress += dt * 0.85;
        if (st.scanProgress > 1.35) {
          // Periodic gentle re-scan while hologram stays active
          st.scanProgress = targetHolo > 0.5 ? 0.01 : 0;
        }
      } else if (targetHolo > 0.5) {
        st.scanProgress = 0.01;
      }

      const scanY = -0.15 + st.scanProgress * 1.75;
      holoUniforms.uScanY.value = scanY;
      scanRingMesh.position.y = Math.max(0.01, Math.min(1.55, scanY));
      const scanFade =
        Math.sin(Math.min(1, st.scanProgress) * Math.PI) * st.holoMix;
      scanRingMat.opacity = scanFade * 0.72;
      const ringScale = 1.0 - Math.abs(scanY - 0.65) * 0.16;
      scanRingMesh.scale.setScalar(Math.max(0.65, ringScale));

      // Glitch pulse decay
      st.glitchAmount = Math.max(0, st.glitchAmount - dt * 2.6);

      // Update GLSL Uniforms
      holoUniforms.uTime.value = elapsed;
      holoUniforms.uMix.value = st.holoMix;
      holoUniforms.uScanDensity.value = st.scanDensity;
      holoUniforms.uGlitch.value = st.glitchAmount;

      // Wireframe overlay intensity
      wireMaterial.opacity = st.holoMix * st.wireframeIntensity * 0.36;

      // Cross-fade Studio PBR Materials into X-Ray Hologram
      const minStudioOpacity = st.xrayMode ? 0.11 : 0.52;
      const studioFactor = THREE.MathUtils.lerp(1.0, minStudioOpacity, st.holoMix);

      for (let i = 0; i < studioMaterials.length; i++) {
        const entry = studioMaterials[i];
        if (st.holoMix > 0.01) {
          entry.material.transparent = true;
          entry.material.opacity = entry.baseOpacity * studioFactor;
          entry.material.depthWrite = !st.xrayMode || st.holoMix < 0.35;
        } else {
          entry.material.transparent = entry.baseTransparent;
          entry.material.opacity = entry.baseOpacity;
          entry.material.depthWrite = true;
        }
      }

      // Internal Blade Battery Core visibility boosts in Hologram Mode
      for (let i = 0; i < internalCoreMeshes.length; i++) {
        internalCoreMeshes[i].visible = st.holoMix > 0.06 || !st.xrayMode;
      }

      // Dim studio key light slightly during hologram projection so neon glow pops
      keyLight.intensity = THREE.MathUtils.lerp(2.2, 0.55, st.holoMix);
      underGlowLight.intensity = st.holoMix * 3.4;

      // Animate Projector Floor Rings & Particles
      outerProjectorRing.rotation.z = elapsed * 0.25;
      tickGroup.rotation.y = -elapsed * 0.35;
      innerProjectorRing.rotation.z = -elapsed * 0.5;
      ringMatOuter.opacity = 0.08 + st.holoMix * 0.62;
      ringMatInner.opacity = 0.05 + st.holoMix * 0.45;

      particlesMat.opacity = st.holoMix * 0.78;
      if (st.holoMix > 0.02) {
        const posArr = particlesGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < particleCount; i++) {
          posArr[i * 3 + 1] += particleSpeeds[i] * dt * (0.5 + st.holoMix);
          if (posArr[i * 3 + 1] > 1.85) {
            posArr[i * 3 + 1] = 0.02;
          }
        }
        particlesGeo.attributes.position.needsUpdate = true;
        particlesPoints.rotation.y = elapsed * 0.18;
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      domElem.removeEventListener("pointermove", onPointerMove);
      domElem.removeEventListener("pointerleave", onPointerLeave);
      domElem.removeEventListener("pointerdown", onPointerDown);
      domElem.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      disposeCarSlot();
      holoMaterial.dispose();
      wireMaterial.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (domElem.parentNode === container) {
        container.removeChild(domElem);
      }
      threeCtxRef.current = null;
    };
  }, []);

  // Handle Custom 3D Artist File (.GLB / .GLTF / .OBJ) Loading
  useEffect(() => {
    const ctx = threeCtxRef.current;
    if (!ctx) return;

    if (!customFile) {
      setLoadError(null);
      const procCar = createProceduralShowroomCar();
      ctx.loadCarObject(procCar, "BYD Seal Concept (Procedural 3D)", false);
      return;
    }

    const ext = customFile.name.split(".").pop()?.toLowerCase() ?? "";
    const objectUrl = URL.createObjectURL(customFile);
    setIsLoadingModel(true);
    setLoadError(null);

    if (ext === "obj") {
      const objLoader = new OBJLoader();
      objLoader.load(
        objectUrl,
        (objGroup) => {
          ctx.loadCarObject(objGroup, customFile.name, true);
          setIsLoadingModel(false);
          URL.revokeObjectURL(objectUrl);
        },
        undefined,
        (err) => {
          console.error(err);
          setLoadError("تعذر قراءة ملف OBJ. تأكد من سلامة الملف.");
          setIsLoadingModel(false);
          URL.revokeObjectURL(objectUrl);
        }
      );
    } else if (ext === "glb" || ext === "gltf") {
      const gltfLoader = new GLTFLoader();
      const dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath(
        "https://www.gstatic.com/draco/versioned/decoders/1.5.7/"
      );
      gltfLoader.setDRACOLoader(dracoLoader);

      gltfLoader.load(
        objectUrl,
        (gltf) => {
          ctx.loadCarObject(gltf.scene, customFile.name, true);
          setIsLoadingModel(false);
          dracoLoader.dispose();
          URL.revokeObjectURL(objectUrl);
        },
        undefined,
        (err) => {
          console.error(err);
          setLoadError(
            "تعذر قراءة ملف GLB/GLTF. إذا كان بصيغة .gltf منفصلة، يُفضّل تصديره كملف .glb موحّد من Blender أو 3ds Max."
          );
          setIsLoadingModel(false);
          dracoLoader.dispose();
          URL.revokeObjectURL(objectUrl);
        }
      );
    } else {
      setLoadError("الصيغة غير مدعومة. الصيغ المدعومة هي: .GLB أو .GLTF أو .OBJ");
      setIsLoadingModel(false);
      URL.revokeObjectURL(objectUrl);
    }
  }, [customFile]);

  const isHologramActive = isHoveringCar || isLockedHologram || forceHologram;

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(true);
  };

  const handleDragLeave = () => {
    setIsDraggingFile(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onDropCustomFile(file);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onMouseEnter={() => {
        if (compactCardMode) {
          stateRef.current.isHovering = true;
          setIsHoveringCar(true);
          threeCtxRef.current?.triggerPulse();
        }
      }}
      onMouseLeave={() => {
        if (compactCardMode) {
          stateRef.current.isHovering = false;
          setIsHoveringCar(false);
        }
      }}
      className={`relative w-full overflow-hidden rounded-3xl border transition-all duration-500 ${
        compactCardMode ? "h-[340px]" : "h-[520px] sm:h-[600px]"
      } ${
        isHologramActive
          ? "border-sky-400/60 bg-gradient-to-b from-[#071422] via-[#060d18] to-[#04070d] shadow-[0_0_60px_-12px_rgba(14,165,233,0.42)]"
          : "border-white/10 bg-gradient-to-b from-[#101724] via-[#090e16] to-[#05080d] shadow-2xl shadow-black/60"
      }`}
    >
      {/* Subtle Holographic Scanline Screen Vignette when active */}
      <div
        className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-500 ${
          isHologramActive ? "opacity-100" : "opacity-0"
        }`}
        style={{
          background:
            "radial-gradient(circle at 50% 55%, transparent 45%, rgba(0, 229, 255, 0.07) 100%)",
        }}
      />

      {/* Top Interactive Status HUD */}
      <div className="pointer-events-none absolute inset-x-4 top-4 z-20 flex flex-wrap items-center justify-between gap-2">
        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold backdrop-blur-md transition-all duration-300 ${
            isHologramActive
              ? "border-sky-400/50 bg-sky-950/80 text-sky-200 shadow-lg shadow-sky-500/20"
              : "border-white/10 bg-black/55 text-slate-300"
          }`}
        >
          {isHologramActive ? (
            <>
              <RotateCw className="h-3.5 w-3.5 animate-spin text-sky-400" />
              <span>
                {isLockedHologram
                  ? "الهولوغرام مثبّت 360° — اسحب الماوس للتدوير من أي زاوية"
                  : "تأثير الهولوغرام نشط — السيارة تدور 3D مع حركة الماوس"}
              </span>
            </>
          ) : (
            <>
              <MousePointerClick className="h-3.5 w-3.5 text-sky-400" />
              <span>مرّر الماوس على السيارة أو اضغط عليها لتفعيل الهولوغرام 3D</span>
            </>
          )}
        </div>

        {/* Lock / Unlock Quick Action Pill */}
        <button
          type="button"
          onClick={() => {
            const next = !isLockedHologram;
            stateRef.current.isLocked = next;
            setIsLockedHologram(next);
            threeCtxRef.current?.triggerPulse();
          }}
          className={`pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold backdrop-blur-md transition ${
            isLockedHologram
              ? "border-orange-400/60 bg-orange-500/20 text-orange-200 hover:bg-orange-500/30"
              : "border-white/15 bg-black/55 text-slate-300 hover:border-sky-400/40 hover:text-white"
          }`}
        >
          {isLockedHologram ? (
            <>
              <Lock className="h-3.5 w-3.5 text-orange-400" />
              <span>مُثبّت (اضغط للإلغاء)</span>
            </>
          ) : (
            <>
              <Unlock className="h-3.5 w-3.5 text-slate-400" />
              <span>تثبيت وضع الهولوغرام</span>
            </>
          )}
        </button>
      </div>

      {/* Floating Sci-Fi Holographic Telemetry Callouts (appear during Hologram Scan in Full Stage) */}
      {!compactCardMode && (
        <div
          className={`pointer-events-none absolute inset-x-5 bottom-16 z-20 grid grid-cols-2 gap-2.5 sm:grid-cols-4 transition-all duration-500 ${
            isHologramActive
              ? "translate-y-0 opacity-100"
              : "translate-y-3 opacity-0"
          }`}
        >
          <div className="rounded-xl border border-sky-400/30 bg-[#061320]/80 p-2.5 backdrop-blur-md">
            <span className="flex items-center gap-1.5 text-[11px] text-sky-300/80">
              <BatteryCharging className="h-3.5 w-3.5 text-sky-400" />
              منظومة الطاقة X-Ray
            </span>
            <strong className="mt-0.5 block text-xs font-extrabold text-white tabular-nums">
              Blade Battery 82.5 kWh
            </strong>
          </div>

          <div className="rounded-xl border border-sky-400/30 bg-[#061320]/80 p-2.5 backdrop-blur-md">
            <span className="flex items-center gap-1.5 text-[11px] text-sky-300/80">
              <Cpu className="h-3.5 w-3.5 text-sky-400" />
              المحركات الكهربائية
            </span>
            <strong className="mt-0.5 block text-xs font-extrabold text-white tabular-nums">
              530 HP Dual AWD
            </strong>
          </div>

          <div className="rounded-xl border border-sky-400/30 bg-[#061320]/80 p-2.5 backdrop-blur-md">
            <span className="flex items-center gap-1.5 text-[11px] text-sky-300/80">
              <Gauge className="h-3.5 w-3.5 text-sky-400" />
              التسارع 0-100 كم/س
            </span>
            <strong className="mt-0.5 block text-xs font-extrabold text-white tabular-nums">
              3.8 ثانية
            </strong>
          </div>

          <div className="rounded-xl border border-sky-400/30 bg-[#061320]/80 p-2.5 backdrop-blur-md">
            <span className="flex items-center gap-1.5 text-[11px] text-sky-300/80">
              <Wind className="h-3.5 w-3.5 text-sky-400" />
              الانسيابية الهوائية
            </span>
            <strong className="mt-0.5 block text-xs font-extrabold text-white tabular-nums">
              0.219 Cd Aero
            </strong>
          </div>
        </div>
      )}

      {/* Bottom Helper Strip */}
      <div className="pointer-events-none absolute inset-x-4 bottom-3.5 z-20 flex items-center justify-between text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/50 px-2.5 py-1 backdrop-blur-sm">
          <Sparkles className="h-3 w-3 text-sky-400" />
          WebGL Custom Hologram Shader (GLSL)
        </span>
        <span className="hidden sm:inline-block rounded-lg bg-black/50 px-2.5 py-1 backdrop-blur-sm">
          اسحب ملف .GLB أو .OBJ مباشرة هنا لتجربة موديلك
        </span>
      </div>

      {/* Drag & Drop 3D File Overlay */}
      {isDraggingFile && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 border-2 border-dashed border-sky-400 bg-sky-950/80 backdrop-blur-md">
          <Upload className="h-12 w-12 animate-bounce text-sky-300" />
          <p className="text-lg font-extrabold text-white">
            أفلت ملف الـ 3D هنا (.GLB / .GLTF / .OBJ)
          </p>
          <p className="text-xs text-sky-200">
            سيتم ضبط المقياس والمركز وتطبيق شيدر الهولوغرام تلقائياً
          </p>
        </div>
      )}

      {/* Loading Indicator */}
      {isLoadingModel && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-black/70 backdrop-blur-sm">
          <RotateCw className="h-8 w-8 animate-spin text-sky-400" />
          <span className="text-sm font-bold text-white">
            جاري تجهيز مجسم الـ 3D وتوليد طبقات الهولوغرام...
          </span>
        </div>
      )}

      {/* Error Toast */}
      {loadError && (
        <div className="absolute inset-x-6 top-16 z-30 rounded-xl border border-rose-500/50 bg-rose-950/90 px-4 py-2.5 text-xs font-semibold text-rose-200">
          {loadError}
        </div>
      )}

      {/* Three.js WebGL Mount Container */}
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
};
