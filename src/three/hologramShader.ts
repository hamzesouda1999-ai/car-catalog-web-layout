import * as THREE from "three";

export interface HologramUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTime: THREE.IUniform<number>;
  uMix: THREE.IUniform<number>;
  uColor: THREE.IUniform<THREE.Color>;
  uAccentColor: THREE.IUniform<THREE.Color>;
  uScanY: THREE.IUniform<number>;
  uScanDensity: THREE.IUniform<number>;
  uGlitch: THREE.IUniform<number>;
  uFresnelPower: THREE.IUniform<number>;
}

const HOLOGRAM_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uMix;
  uniform float uGlitch;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
  }

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);

    // Subtle sci-fi horizontal holographic interference jitter on scan/click
    float band = floor(worldPos.y * 18.0 + uTime * 22.0);
    float noise = hash11(band);
    float jitterMask = step(0.86, noise) * uGlitch * uMix;
    worldPos.x += (noise - 0.5) * 0.08 * jitterMask;
    worldPos.z += (hash11(band + 7.1) - 0.5) * 0.05 * jitterMask;

    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const HOLOGRAM_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uMix;
  uniform vec3 uColor;
  uniform vec3 uAccentColor;
  uniform float uScanY;
  uniform float uScanDensity;
  uniform float uGlitch;
  uniform float uFresnelPower;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    if (uMix <= 0.001) discard;

    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);

    // Volumetric 3D Fresnel silhouette glow (double-sided safe via abs)
    float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, uFresnelPower);

    // Fine horizontal hologram scanlines moving upward in world space
    float fineScan = sin(vWorldPos.y * uScanDensity - uTime * 7.5) * 0.5 + 0.5;
    fineScan = pow(fineScan, 2.2);

    // Secondary slow interference wave along car length (Z) and height (Y)
    float waveBand = sin(vWorldPos.y * 8.0 + vWorldPos.z * 2.4 - uTime * 3.2) * 0.5 + 0.5;

    // Active vertical laser sweep ring passing across the vehicle
    float sweepDist = abs(vWorldPos.y - uScanY);
    float sweepBeam = smoothstep(0.24, 0.0, sweepDist);
    float sweepCore = smoothstep(0.045, 0.0, sweepDist);

    // Subtle 3D world-space holographic tech grid
    vec3 gridCell = abs(fract(vWorldPos * 7.5) - 0.5);
    float techGrid = smoothstep(0.46, 0.5, max(gridCell.x, max(gridCell.y, gridCell.z)));

    // Flicker shimmer
    float flicker = 0.92 + 0.08 * sin(uTime * 31.0 + vWorldPos.y * 12.0);

    // Color composition
    vec3 baseHolo = mix(uColor, uAccentColor, waveBand * 0.28 + sweepBeam * 0.65);
    vec3 finalColor = baseHolo * (0.22 + fresnel * 1.45 + fineScan * 0.32 + techGrid * 0.22);
    finalColor += vec3(0.85, 0.98, 1.0) * sweepCore * 1.15;
    finalColor *= flicker;

    float alpha = (0.14 + fresnel * 0.72 + fineScan * 0.16 + sweepBeam * 0.55 + techGrid * 0.12) * uMix;
    alpha = clamp(alpha + uGlitch * 0.15 * uMix, 0.0, 0.96);

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

export function createHologramUniforms(
  primaryHex = "#00e5ff",
  accentHex = "#38bdf8"
): HologramUniforms {
  return {
    uTime: { value: 0 },
    uMix: { value: 0 },
    uColor: { value: new THREE.Color(primaryHex) },
    uAccentColor: { value: new THREE.Color(accentHex) },
    uScanY: { value: -0.4 },
    uScanDensity: { value: 58.0 },
    uGlitch: { value: 0 },
    uFresnelPower: { value: 2.35 },
  };
}

export function createHologramMaterial(
  uniforms: HologramUniforms
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: HOLOGRAM_VERTEX_SHADER,
    fragmentShader: HOLOGRAM_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}
