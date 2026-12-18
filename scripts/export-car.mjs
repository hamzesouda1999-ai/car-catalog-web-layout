/**
 * Exports the procedural demo car (with named, separable parts) as a real
 * GLB file into public/models/byd-car.glb so the site loads it by default.
 *
 * Run:  node_modules/.bin/esbuild src/three/createProceduralCar.ts --bundle --format=esm --platform=node --external:three --outfile=.tmp/car.mjs
 *       node scripts/export-car.mjs
 */
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { createProceduralShowroomCar } from "../.tmp/car.mjs";
import fs from "node:fs";
import path from "node:path";

// Minimal FileReader polyfill for Node (GLTFExporter uses it for buffers)
globalThis.FileReader = class {
  result = null;
  onloadend = null;
  readAsArrayBuffer(blob) {
    blob
      .arrayBuffer()
      .then((buf) => {
        this.result = buf;
        if (this.onloadend) this.onloadend();
      })
      .catch(() => {});
  }
  readAsDataURL(blob) {
    blob
      .arrayBuffer()
      .then((buf) => {
        const b64 = Buffer.from(buf).toString("base64");
        this.result = `data:${blob.type || "application/octet-stream"};base64,${b64}`;
        if (this.onloadend) this.onloadend();
      })
      .catch(() => {});
  }
};

const car = createProceduralShowroomCar();
const exporter = new GLTFExporter();

const glb = await new Promise((resolve, reject) => {
  exporter.parse(car, resolve, reject, { binary: true });
});

const outDir = path.resolve("src/assets");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "byd-car.glb"), Buffer.from(glb));

console.log(
  "Exported src/assets/byd-car.glb —",
  (glb.byteLength / 1024).toFixed(1),
  "KB"
);
