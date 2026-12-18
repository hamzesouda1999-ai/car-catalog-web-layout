import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader, GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createProceduralShowroomCar } from "../three/createProceduralCar";
import { CarAnimator, Mapping, NodeInfo } from "../three/partSystem";
// The artist's GLBs are bundled into the app (inlined as base64) so they always
// load, even when only the single index.html file is served.
import seal5Url from "../assets/byd-car.glb?url";
import seal6Url from "../assets/seal6.glb?url";

export type ShowroomCarId = "destroyer" | "seal6";

const BUNDLED_MODELS: Record<ShowroomCarId, { url: string; name: string }> = {
  destroyer: { url: seal5Url, name: "BYD Destroyer" },
  seal6: { url: seal6Url, name: "BYD Seal 6" },
};
import {
  deleteSavedModel,
  loadSavedModel,
  saveModel,
  SavedModel,
} from "../three/modelStorage";
import { RotateCw, Upload, MousePointer2, Box } from "lucide-react";

export interface ModelStats {
  sourceName: string;
  status: "loading" | "glb" | "procedural" | "custom" | "saved";
  meshes: number;
  vertices: number;
  triangles: number;
}

interface CarStage3DProps {
  selectedCar: ShowroomCarId;
  customFile: File | null;
  onDropCustomFile: (file: File) => void;
  onStatsChange?: (stats: ModelStats) => void;
  onNodesChange: (nodes: NodeInfo[]) => void;
  onAnimatorReady: (animator: CarAnimator | null) => void;
  onSavedModelState: (name: string | null) => void;
  mapping: Mapping;
}

interface Beams {
  group: THREE.Group;
  spots: THREE.SpotLight[];
  cones: THREE.Mesh<THREE.ConeGeometry, THREE.MeshBasicMaterial>[];
  tail: THREE.PointLight;
  frontGlows: THREE.Sprite[];
  rearGlow: THREE.Sprite;
  indGlows: { L: THREE.Sprite; R: THREE.Sprite };
  level: number;
  tailLevel: number;
}

let glowTextureCache: THREE.Texture | null = null;
function getGlowTexture(): THREE.Texture {
  if (glowTextureCache) return glowTextureCache;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.5)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTextureCache = new THREE.CanvasTexture(c);
  return glowTextureCache;
}

export const CarStage3D: React.FC<CarStage3DProps> = ({
  selectedCar,
  customFile,
  onDropCustomFile,
  onStatsChange,
  onNodesChange,
  onAnimatorReady,
  onSavedModelState,
  mapping,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animatorRef = useRef<CarAnimator | null>(null);
  const beamsRef = useRef<Beams | null>(null);
  const mappingRef = useRef<Mapping>(mapping);
  const selectedCarRef = useRef<ShowroomCarId>(selectedCar);
  selectedCarRef.current = selectedCar;
  const apiRef = useRef<{
    loadBundled: (carId: ShowroomCarId) => void;
    loadCustomObject: (root: THREE.Object3D, sourceName: string) => void;
  } | null>(null);
  const lastFileRef = useRef<File | null | undefined>(undefined);
  const firstRunRef = useRef(true);

  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isLoadingModel, setIsLoadingModel] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Keep mappingRef fresh for use inside the Three.js init effect
  useEffect(() => {
    mappingRef.current = mapping;
  }, [mapping]);

  // Re-apply manual part mapping whenever it changes
  useEffect(() => {
    const a = animatorRef.current;
    if (!a) return;
    a.setMapping(mapping);
    onNodesChange(a.getNodeInfos());
    onAnimatorReady(a);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapping]);

  // Core Three.js initialization (mount once)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let disposed = false;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2("#060a10", 0.035);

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

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 0.62, 0);
    controls.minDistance = 2.8;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minPolarAngle = Math.PI * 0.12;
    controls.enablePan = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.9;

    // Studio lighting
    scene.add(new THREE.AmbientLight("#b9d5f2", 0.55));
    const keyLight = new THREE.DirectionalLight("#ffffff", 2.2);
    keyLight.position.set(5, 8, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight("#38bdf8", 1.4);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    // Showroom pedestal
    const pedestal = new THREE.Group();
    scene.add(pedestal);
    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(2.75, 2.92, 0.08, 72),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color("#0b111b"),
        metalness: 0.78,
        roughness: 0.28,
      })
    );
    platform.position.y = -0.042;
    pedestal.add(platform);
    const polarGrid = new THREE.PolarGridHelper(3.6, 16, 8, 64, 0x1e293b, 0x0f172a);
    polarGrid.position.y = -0.002;
    pedestal.add(polarGrid);

    const turntable = new THREE.Group();
    turntable.rotation.y = -0.52;
    scene.add(turntable);
    const carSlot = new THREE.Group();
    turntable.add(carSlot);

    const disposeObject = (root: THREE.Object3D) => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m?.dispose());
        }
      });
    };

    const disposeCarSlot = () => {
      while (carSlot.children.length > 0) {
        const child = carSlot.children[0];
        carSlot.remove(child);
        disposeObject(child);
      }
      beamsRef.current = null;
      animatorRef.current = null;
    };

    const buildBeams = (animator: CarAnimator, size: THREE.Vector3) => {
      const group = new THREE.Group();
      group.name = "HeadlightBeams";
      carSlot.updateMatrixWorld(true);

      let frontSign = 1;
      const hc =
        animator.getRoleCenter("headlightL") ?? animator.getRoleCenter("headlightR");
      if (hc) {
        const local = carSlot.worldToLocal(hc.clone());
        frontSign = local.z >= 0 ? 1 : -1;
      }

      const frontZ = frontSign * (size.z / 2 + 0.06);
      const spots: THREE.SpotLight[] = [];
      const cones: THREE.Mesh<THREE.ConeGeometry, THREE.MeshBasicMaterial>[] = [];

      for (const sx of [-0.6, 0.6]) {
        const spot = new THREE.SpotLight("#d8f1ff", 0, 16, 0.46, 0.55, 1.1);
        spot.position.set(sx, 0.55, frontZ);
        const target = new THREE.Object3D();
        target.position.set(sx * 1.5, 0.02, frontZ + frontSign * 6);
        group.add(target);
        spot.target = target;
        group.add(spot);
        spots.push(spot);

        const coneGeo = new THREE.ConeGeometry(0.6, 5.5, 24, 1, true);
        const coneMat = new THREE.MeshBasicMaterial({
          color: "#9fdcff",
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const cone = new THREE.Mesh(coneGeo, coneMat);
        cone.rotation.x = -frontSign * (Math.PI / 2);
        cone.position.set(sx, 0.5, frontZ + frontSign * 2.75);
        group.add(cone);
        cones.push(cone);
      }

      const tail = new THREE.PointLight("#ff3b4e", 0, 4.5, 1.6);
      tail.position.set(0, 0.8, -frontZ);
      group.add(tail);

      // Glow sprites (work even when lamps are merged into the body mesh)
      const glowTex = getGlowTexture();
      const makeGlow = (color: string, scale: number, x: number, y: number, z: number) => {
        const mat = new THREE.SpriteMaterial({
          map: glowTex,
          color,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const spr = new THREE.Sprite(mat);
        spr.scale.set(scale, scale, 1);
        spr.position.set(x, y, z);
        group.add(spr);
        return spr;
      };
      const lampY = size.y * 0.42;
      const frontGlows = [
        makeGlow("#dff4ff", 0.62, -0.32 * size.x, lampY, frontZ),
        makeGlow("#dff4ff", 0.62, 0.32 * size.x, lampY, frontZ),
      ];
      const rearGlow = makeGlow("#ff4455", 0.72, 0, size.y * 0.5, -frontZ);
      const indGlows = {
        L: makeGlow("#ffb020", 0.5, 0.34 * size.x, lampY, frontZ),
        R: makeGlow("#ffb020", 0.5, -0.34 * size.x, lampY, frontZ),
      };

      carSlot.add(group);
      beamsRef.current = {
        group,
        spots,
        cones,
        tail,
        frontGlows,
        rearGlow,
        indGlows,
        level: 0,
        tailLevel: 0,
      };
    };

    const loadCarObject = (
      rawRoot: THREE.Object3D,
      sourceName: string,
      status: ModelStats["status"]
    ) => {
      disposeCarSlot();

      // Robust normalization: ignore outlier meshes (e.g. stray floating parts)
      // by building the fit box from the largest mesh expanded by 20%.
      rawRoot.updateMatrixWorld(true);
      const meshEntries: { box: THREE.Box3; tris: number }[] = [];
      rawRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          const pos = mesh.geometry.attributes.position;
          const tris = pos
            ? mesh.geometry.index
              ? mesh.geometry.index.count / 3
              : pos.count / 3
            : 0;
          meshEntries.push({ box: new THREE.Box3().setFromObject(mesh), tris });
        }
      });

      let normBox: THREE.Box3;
      if (meshEntries.length > 0) {
        let core = meshEntries[0].box.clone();
        let coreTris = meshEntries[0].tris;
        for (const e of meshEntries) {
          if (e.tris > coreTris) {
            coreTris = e.tris;
            core = e.box.clone();
          }
        }
        const coreSize = core.getSize(new THREE.Vector3());
        const expanded = core
          .clone()
          .expandByScalar(Math.max(coreSize.x, coreSize.y, coreSize.z) * 0.2);
        normBox = new THREE.Box3();
        let any = false;
        for (const e of meshEntries) {
          const c = e.box.getCenter(new THREE.Vector3());
          if (expanded.containsPoint(c)) {
            normBox.union(e.box);
            any = true;
          }
        }
        if (!any) normBox.copy(core);
      } else {
        normBox = new THREE.Box3().setFromObject(rawRoot);
      }

      const normSize = normBox.getSize(new THREE.Vector3());
      const maxDim = Math.max(normSize.x, normSize.y, normSize.z, 0.001);
      const scaleFactor = 4.52 / maxDim;
      rawRoot.scale.multiplyScalar(scaleFactor);

      const scaledNormBox = normBox
        .clone()
        .applyMatrix4(
          new THREE.Matrix4().makeScale(scaleFactor, scaleFactor, scaleFactor)
        );
      const scaledSize = scaledNormBox.getSize(new THREE.Vector3());
      const center = scaledNormBox.getCenter(new THREE.Vector3());
      rawRoot.position.x -= center.x;
      rawRoot.position.z -= center.z;
      rawRoot.position.y -= scaledNormBox.min.y;
      rawRoot.updateMatrixWorld(true);

      let meshes = 0;
      let vertices = 0;
      let triangles = 0;
      rawRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          meshes++;
          const geo = (obj as THREE.Mesh).geometry;
          const pos = geo.attributes.position;
          if (pos) {
            vertices += pos.count;
            triangles += geo.index ? geo.index.count / 3 : pos.count / 3;
          }
        }
      });

      const animator = new CarAnimator(rawRoot);
      animator.setMapping(mappingRef.current);
      animatorRef.current = animator;
      carSlot.add(rawRoot);
      buildBeams(animator, scaledSize);

      onStatsChange?.({
        sourceName,
        status,
        meshes,
        vertices: Math.round(vertices),
        triangles: Math.round(triangles),
      });
      onNodesChange(animator.getNodeInfos());
      onAnimatorReady(animator);
    };

    const loadBundled = (carId: ShowroomCarId) => {
      const model = BUNDLED_MODELS[carId];
      setIsLoadingModel(true);
      setLoadError(null);
      onStatsChange?.({
        sourceName: `جاري تحميل ${model.name}...`,
        status: "loading",
        meshes: 0,
        vertices: 0,
        triangles: 0,
      });

      let finished = false;
      const finish = () => {
        finished = true;
        setIsLoadingModel(false);
      };

      // Safety net: if the model load hangs, show the demo car instead of a blank screen
      const timeoutId = window.setTimeout(() => {
        if (!finished && !disposed) {
          loadCarObject(
            createProceduralShowroomCar(),
            "المجسم التجريبي المدمج",
            "procedural"
          );
          finish();
        }
      }, 25000);

      const gltfLoader = new GLTFLoader();
      const dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath(
        "https://www.gstatic.com/draco/versioned/decoders/1.5.7/"
      );
      gltfLoader.setDRACOLoader(dracoLoader);

      gltfLoader.load(
        model.url,
        (gltf) => {
          if (disposed) return;
          window.clearTimeout(timeoutId);
          loadCarObject(gltf.scene, `${model.name} (مدمج بالموقع)`, "glb");
          finish();
          dracoLoader.dispose();
        },
        undefined,
        () => {
          if (disposed) return;
          window.clearTimeout(timeoutId);
          // Bundled GLB failed -> fall back to built-in procedural demo car
          loadCarObject(
            createProceduralShowroomCar(),
            "المجسم التجريبي المدمج",
            "procedural"
          );
          finish();
          dracoLoader.dispose();
        }
      );
    };

    const loadSavedObject = (saved: SavedModel) => {
      setIsLoadingModel(true);
      setLoadError(null);
      onStatsChange?.({
        sourceName: `جاري تحميل الموديل المحفوظ (${saved.name})...`,
        status: "loading",
        meshes: 0,
        vertices: 0,
        triangles: 0,
      });

      const done = () => setIsLoadingModel(false);
      const fail = (msg: string) => {
        setLoadError(msg);
        done();
        loadBundled(selectedCarRef.current);
      };

      if (saved.ext === "obj") {
        try {
          const text = new TextDecoder().decode(saved.buffer);
          const obj = new OBJLoader().parse(text);
          if (!disposed) loadCarObject(obj, saved.name, "saved");
          done();
        } catch (e) {
          console.error(e);
          fail("تعذر قراءة الموديل المحفوظ (OBJ).");
        }
      } else if (saved.ext === "glb" || saved.ext === "gltf") {
        const gltfLoader = new GLTFLoader();
        const dracoLoader = new DRACOLoader();
        dracoLoader.setDecoderPath(
          "https://www.gstatic.com/draco/versioned/decoders/1.5.7/"
        );
        gltfLoader.setDRACOLoader(dracoLoader);
        const onLoad = (gltf: GLTF) => {
          if (!disposed) loadCarObject(gltf.scene, saved.name, "saved");
          dracoLoader.dispose();
          done();
        };
        const onErr = (err: unknown) => {
          console.error(err);
          dracoLoader.dispose();
          fail("تعذر قراءة الموديل المحفوظ (GLB/GLTF).");
        };
        if (saved.ext === "glb") {
          gltfLoader.parse(saved.buffer, "", onLoad, onErr);
        } else {
          try {
            const json = JSON.parse(new TextDecoder().decode(saved.buffer));
            gltfLoader.parse(json, "", onLoad, onErr);
          } catch (e) {
            console.error(e);
            fail("ملف GLTF المحفوظ تالف.");
          }
        }
      } else {
        fail("صيغة الموديل المحفوظ غير مدعومة.");
      }
    };

    apiRef.current = {
      loadBundled,
      loadCustomObject: (root, sourceName) => loadCarObject(root, sourceName, "custom"),
    };

    // Startup priority: browser-saved model -> selected bundled car -> procedural demo
    loadSavedModel()
      .then((saved) => {
        if (disposed) return;
        if (lastFileRef.current) return; // user already uploaded a file
        if (saved) {
          onSavedModelState(saved.name);
          loadSavedObject(saved);
        } else {
          loadBundled(selectedCarRef.current);
        }
      })
      .catch(() => {
        if (!disposed) loadBundled(selectedCarRef.current);
      });

    // Responsive resize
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

    // Animation loop
    const clock = new THREE.Clock();
    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      const animator = animatorRef.current;
      if (animator) animator.update(dt, elapsed);

      const beams = beamsRef.current;
      const st = animator?.getState();
      if (beams && st) {
        const target = st.headlights ? 1 : 0;
        beams.level = THREE.MathUtils.lerp(
          beams.level,
          target,
          1 - Math.exp(-6 * dt)
        );
        beams.spots.forEach((s) => (s.intensity = beams.level * 55));
        beams.cones.forEach((c) => (c.material.opacity = beams.level * 0.13));

        const tailTarget = st.taillights ? 1 : 0;
        beams.tailLevel = THREE.MathUtils.lerp(
          beams.tailLevel,
          tailTarget,
          1 - Math.exp(-8 * dt)
        );
        beams.tail.intensity = beams.tailLevel * 5;

        // Glow sprites
        beams.frontGlows.forEach((s) => (s.material.opacity = beams.level * 0.9));
        beams.rearGlow.material.opacity = beams.tailLevel * 0.85;
        const blink = Math.sin(elapsed * 7) > -0.25 ? 1 : 0.08;
        const ind = st.indicator;
        beams.indGlows.L.material.opacity =
          ind === "hazard" || ind === "left" ? blink * 0.95 : 0;
        beams.indGlows.R.material.opacity =
          ind === "hazard" || ind === "right" ? blink * 0.95 : 0;
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      disposeCarSlot();
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle card selection + custom file uploads
  useEffect(() => {
    if (firstRunRef.current) {
      firstRunRef.current = false;
      lastFileRef.current = customFile;
      return;
    }

    if (!customFile) {
      // Card selected or reset: clear any saved upload and show the selected bundled car
      lastFileRef.current = null;
      deleteSavedModel()
        .then(() => onSavedModelState(null))
        .catch(() => onSavedModelState(null));
      apiRef.current?.loadBundled(selectedCar);
      return;
    }

    if (customFile === lastFileRef.current) return;
    lastFileRef.current = customFile;

    // Persist the uploaded model in the browser so it stays fixed
    saveModel(customFile)
      .then(() => onSavedModelState(customFile.name))
      .catch((e) => console.error("Could not persist model:", e));

    const ext = customFile.name.split(".").pop()?.toLowerCase() ?? "";
    const objectUrl = URL.createObjectURL(customFile);
    setIsLoadingModel(true);
    setLoadError(null);

    const finish = () => {
      setIsLoadingModel(false);
      URL.revokeObjectURL(objectUrl);
    };

    if (ext === "obj") {
      new OBJLoader().load(
        objectUrl,
        (objGroup) => {
          apiRef.current?.loadCustomObject(objGroup, customFile.name);
          finish();
        },
        undefined,
        (err) => {
          console.error(err);
          setLoadError("تعذر قراءة ملف OBJ. تأكد من سلامة الملف.");
          finish();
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
          apiRef.current?.loadCustomObject(gltf.scene, customFile.name);
          dracoLoader.dispose();
          finish();
        },
        undefined,
        (err) => {
          console.error(err);
          setLoadError(
            "تعذر قراءة ملف GLB/GLTF. إذا كان بصيغة .gltf منفصلة، يُفضّل تصديره كملف .glb موحّد من Blender أو 3ds Max."
          );
          dracoLoader.dispose();
          finish();
        }
      );
    } else {
      setLoadError("الصيغة غير مدعومة. الصيغ المدعومة هي: .GLB أو .GLTF أو .OBJ");
      finish();
    }
  }, [selectedCar, customFile]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(true);
  };
  const handleDragLeave = () => setIsDraggingFile(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onDropCustomFile(file);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative h-[560px] w-full overflow-hidden rounded-3xl border bg-gradient-to-b from-[#101724] via-[#090e16] to-[#05080d] shadow-2xl shadow-black/60 transition-colors duration-300 sm:h-[620px] ${
        isDraggingFile ? "border-sky-400/70" : "border-white/10"
      }`}
    >
      {/* Top HUD */}
      <div className="pointer-events-none absolute inset-x-4 top-4 z-20 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/55 px-3.5 py-1.5 text-xs font-bold text-slate-200 backdrop-blur-md">
          <Box className="h-3.5 w-3.5 text-sky-400" />
          <span className="max-w-[260px] truncate sm:max-w-none">
            {isLoadingModel ? "جاري تجهيز المجسم ثلاثي الأبعاد..." : "اسحب للتدوير 360° • عجلة الماوس للتقريب"}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/55 px-3 py-1.5 text-[11px] text-slate-400 backdrop-blur-md">
          <MousePointer2 className="h-3 w-3 text-sky-400" />
          WebGL 3D Interactive
        </span>
      </div>

      {/* Bottom strip */}
      <div className="pointer-events-none absolute inset-x-4 bottom-3.5 z-20 flex items-center justify-between text-[11px] text-slate-400">
        <span className="rounded-lg bg-black/50 px-2.5 py-1 backdrop-blur-sm">
          جرّب من اللوحة الجانبية: الأضواء • الزمور • مزمور للعصفور
        </span>
        <span className="hidden rounded-lg bg-black/50 px-2.5 py-1 backdrop-blur-sm sm:inline-block">
          اسحب ملف .GLB أو .OBJ هنا — سيُحفظ في متصفحك تلقائياً
        </span>
      </div>

      {/* Drag & drop overlay */}
      {isDraggingFile && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 border-2 border-dashed border-sky-400 bg-sky-950/80 backdrop-blur-md">
          <Upload className="h-12 w-12 animate-bounce text-sky-300" />
          <p className="text-lg font-extrabold text-white">
            أفلت ملف الـ 3D هنا (.GLB / .GLTF / .OBJ)
          </p>
          <p className="text-xs text-sky-200">
            سيُحفظ في متصفحك ويُحمّل تلقائياً في الزيارات القادمة
          </p>
        </div>
      )}

      {/* Loading overlay */}
      {isLoadingModel && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-black/70 backdrop-blur-sm">
          <RotateCw className="h-8 w-8 animate-spin text-sky-400" />
          <span className="text-sm font-bold text-white">
            جاري تجهيز مجسم الـ 3D وكشف القطع التفاعلية...
          </span>
        </div>
      )}

      {/* Error toast */}
      {loadError && (
        <div className="absolute inset-x-6 top-16 z-30 rounded-xl border border-rose-500/50 bg-rose-950/90 px-4 py-2.5 text-xs font-semibold text-rose-200">
          {loadError}
        </div>
      )}

      {/* Three.js mount */}
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
};
