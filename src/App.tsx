import { useState } from "react";
import {
  HologramCarStage,
  HOLOGRAM_THEMES,
  HologramThemePreset,
  ModelStats,
} from "./components/HologramCarStage";
import { CarDetailModal } from "./components/CarDetailModal";
import { INITIAL_CARS, CarModel } from "./data/cars";
import {
  Box,
  Upload,
  RotateCcw,
  Sliders,
  Layers,
  MonitorPlay,
  LayoutGrid,
  Sparkles,
  CheckCircle2,
  Eye,
  Zap,
  BatteryCharging,
  Gauge,
} from "lucide-react";

export function App() {
  const [customFile, setCustomFile] = useState<File | null>(null);
  const [layoutMode, setLayoutMode] = useState<"stage" | "card">("stage");
  const [theme, setTheme] = useState<HologramThemePreset>(HOLOGRAM_THEMES[0]);
  const [spinSpeed, setSpinSpeed] = useState<number>(0.95);
  const [wireframeIntensity, setWireframeIntensity] = useState<number>(0.42);
  const [scanDensity, setScanDensity] = useState<number>(58);
  const [xrayMode, setXrayMode] = useState<boolean>(true);
  const [forceHologram, setForceHologram] = useState<boolean>(false);

  const [modelStats, setModelStats] = useState<ModelStats>({
    sourceName: "BYD Seal Concept (Procedural 3D)",
    isCustom: false,
    meshes: 0,
    vertices: 0,
    triangles: 0,
  });

  // Optional interior cabin modal if tested from Customer Card Preview
  const [demoCar, setDemoCar] = useState<CarModel>(INITIAL_CARS[0]);
  const [isCabinOpen, setIsCabinOpen] = useState(false);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCustomFile(file);
    }
    e.target.value = "";
  };

  return (
    <div className="min-h-screen bg-[#060a10] text-[#f3f6fa]">
      {/* Ambient Cyan Showroom Top Glow */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-96 opacity-60 transition-colors duration-500"
        style={{
          background: `radial-gradient(ellipse at 50% 0%, ${theme.primary}1f 0%, transparent 70%)`,
        }}
      />

      <main className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Top Header */}
        <header className="mb-6 flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0d1420]/90 p-5 shadow-2xl shadow-black/50 backdrop-blur-md lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-500/15 px-3 py-1 text-xs font-bold tracking-wider text-sky-300">
                <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                BYD 3D HOLOGRAM LAB
              </span>
              <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                WebGL + GLB/OBJ Ready
              </span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              اختبار الهولوغرام التفاعلي للسيارة 3D
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              قرّب الماوس على السيارة أو اضغط عليها لتتحول إلى هولوغرام ثلاثي الأبعاد وتلفّ 360° — ويمكنك رفع موديل الـ 3D الخاص بك فوراً
            </p>
          </div>

          {/* Layout Mode Switcher + Upload CTA */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-xl border border-white/10 bg-[#080d15] p-1">
              <button
                type="button"
                onClick={() => setLayoutMode("stage")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition ${
                  layoutMode === "stage"
                    ? "bg-sky-500 text-white shadow-md shadow-sky-500/25"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <MonitorPlay className="h-3.5 w-3.5" />
                <span>منصة العرض الكاملة</span>
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode("card")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition ${
                  layoutMode === "card"
                    ? "bg-sky-500 text-white shadow-md shadow-sky-500/25"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>معاينة بطاقة الزبون</span>
              </button>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-l from-sky-500 to-cyan-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-sky-500/25 transition hover:brightness-110">
              <Upload className="h-4 w-4" />
              <span>ارفع موديلك (.GLB / .OBJ)</span>
              <input
                type="file"
                accept=".glb,.gltf,.obj"
                hidden
                onChange={handleFileInput}
              />
            </label>

            {customFile && (
              <button
                type="button"
                onClick={() => setCustomFile(null)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#141e2e] px-3 py-2.5 text-xs font-bold text-slate-200 transition hover:border-white/30 hover:bg-[#1a273b]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>المجسم التجريبي</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Workspace Grid: Stage + 3D Artist Controls */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
          {/* Stage Area */}
          <div className="flex flex-col justify-center">
            {layoutMode === "stage" ? (
              <HologramCarStage
                customFile={customFile}
                onDropCustomFile={(f) => setCustomFile(f)}
                onStatsChange={setModelStats}
                theme={theme}
                spinSpeed={spinSpeed}
                wireframeIntensity={wireframeIntensity}
                scanDensity={scanDensity}
                xrayMode={xrayMode}
                forceHologram={forceHologram}
                compactCardMode={false}
              />
            ) : (
              /* Customer Website Card Preview Mode */
              <div className="mx-auto w-full max-w-md">
                <div className="mb-3 text-center">
                  <span className="inline-block rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
                    هكذا تظهر البطاقة للزبون في الكتالوج — مرّر الماوس على البطاقة أو اضغط على السيارة
                  </span>
                </div>

                <article className="overflow-hidden rounded-3xl border border-white/10 bg-[#0f1623] p-3 shadow-2xl shadow-black/60 transition hover:border-sky-400/50">
                  <HologramCarStage
                    customFile={customFile}
                    onDropCustomFile={(f) => setCustomFile(f)}
                    onStatsChange={setModelStats}
                    theme={theme}
                    spinSpeed={spinSpeed}
                    wireframeIntensity={wireframeIntensity}
                    scanDensity={scanDensity}
                    xrayMode={xrayMode}
                    forceHologram={forceHologram}
                    compactCardMode={true}
                  />

                  <div className="space-y-3.5 p-3 pt-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-400">
                          <Zap className="h-3 w-3" />
                          كهربائية بالكامل EV — عرض 3D هولوغرام
                        </span>
                        <h2 className="text-xl font-extrabold text-white">
                          {customFile
                            ? customFile.name.replace(/\.[^.]+$/, "")
                            : demoCar.name}
                        </h2>
                      </div>
                      <span className="rounded-xl border border-sky-500/25 bg-sky-500/10 px-3 py-1 text-xs font-extrabold text-sky-300 tabular-nums">
                        {demoCar.price}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-xl border border-white/[0.06] bg-[#090e17] p-2.5 text-center">
                        <span className="mb-0.5 flex items-center justify-center gap-1 text-[11px] text-slate-400">
                          <BatteryCharging className="h-3 w-3 text-sky-400" />
                          البطارية
                        </span>
                        <strong className="text-xs font-bold text-white tabular-nums">
                          {demoCar.battery}
                        </strong>
                      </div>
                      <div className="rounded-xl border border-white/[0.06] bg-[#090e17] p-2.5 text-center">
                        <span className="mb-0.5 flex items-center justify-center gap-1 text-[11px] text-slate-400">
                          <Gauge className="h-3 w-3 text-sky-400" />
                          المدى
                        </span>
                        <strong className="text-xs font-bold text-white tabular-nums">
                          {demoCar.range}
                        </strong>
                      </div>
                      <div className="rounded-xl border border-white/[0.06] bg-[#090e17] p-2.5 text-center">
                        <span className="mb-0.5 flex items-center justify-center gap-1 text-[11px] text-slate-400">
                          <Zap className="h-3 w-3 text-sky-400" />
                          الشحن
                        </span>
                        <strong className="text-xs font-bold text-white tabular-nums">
                          {demoCar.charge}
                        </strong>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsCabinOpen(true)}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-sky-500 hover:text-white"
                    >
                      <Eye className="h-4 w-4" />
                      <span>عرض المقصورة الداخلية التفاعلية</span>
                    </button>
                  </div>
                </article>
              </div>
            )}
          </div>

          {/* 3D Artist Studio Sidebar */}
          <aside className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-[#0d1420]/95 p-5 shadow-xl">
            {/* Active 3D Mesh Telemetry */}
            <div className="rounded-2xl border border-white/10 bg-[#080d15] p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white">
                  <Box className="h-4 w-4 text-sky-400" />
                  بيانات المجسم النشط (3D Stats)
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                    modelStats.isCustom
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-sky-500/20 text-sky-300"
                  }`}
                >
                  {modelStats.isCustom ? "موديل خارجي" : "مجسم مدمج"}
                </span>
              </div>

              <p
                className="mb-3 truncate text-xs font-semibold text-slate-300"
                title={modelStats.sourceName}
              >
                {modelStats.sourceName}
              </p>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-white/5 bg-[#0d1522] p-2">
                  <span className="block text-[10px] text-slate-400">Meshes</span>
                  <strong className="text-xs font-extrabold text-sky-300 tabular-nums">
                    {modelStats.meshes.toLocaleString()}
                  </strong>
                </div>
                <div className="rounded-xl border border-white/5 bg-[#0d1522] p-2">
                  <span className="block text-[10px] text-slate-400">Vertices</span>
                  <strong className="text-xs font-extrabold text-sky-300 tabular-nums">
                    {modelStats.vertices.toLocaleString()}
                  </strong>
                </div>
                <div className="rounded-xl border border-white/5 bg-[#0d1522] p-2">
                  <span className="block text-[10px] text-slate-400">Triangles</span>
                  <strong className="text-xs font-extrabold text-sky-300 tabular-nums">
                    {modelStats.triangles.toLocaleString()}
                  </strong>
                </div>
              </div>
            </div>

            {/* Hologram Color Palette */}
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-extrabold text-slate-200">
                <Layers className="h-3.5 w-3.5 text-sky-400" />
                لون شعاع الهولوغرام
              </label>
              <div className="grid grid-cols-2 gap-2">
                {HOLOGRAM_THEMES.map((preset) => {
                  const active = theme.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setTheme(preset)}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        active
                          ? "border-white/40 bg-white/10 text-white"
                          : "border-white/10 bg-[#080d15] text-slate-400 hover:border-white/20 hover:text-slate-200"
                      }`}
                    >
                      <span
                        className="h-3 w-3 shrink-0 rounded-full shadow-sm"
                        style={{ backgroundColor: preset.primary }}
                      />
                      <span className="truncate">{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Shader & Rotation Sliders */}
            <div className="space-y-3.5 rounded-2xl border border-white/10 bg-[#080d15] p-4">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                <Sliders className="h-3.5 w-3.5 text-sky-400" />
                ضبط الشيدر والدوران (Artist Controls)
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-400">سرعة دوران الـ 3D</span>
                  <span className="font-bold text-sky-300 tabular-nums">
                    {spinSpeed.toFixed(2)} rad/s
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2.4}
                  step={0.05}
                  value={spinSpeed}
                  onChange={(e) => setSpinSpeed(parseFloat(e.target.value))}
                  className="w-full accent-sky-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-400">وضوح الشبكة (Wireframe)</span>
                  <span className="font-bold text-sky-300 tabular-nums">
                    {Math.round(wireframeIntensity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={wireframeIntensity}
                  onChange={(e) =>
                    setWireframeIntensity(parseFloat(e.target.value))
                  }
                  className="w-full accent-sky-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-400">كثافة خطوط الليزر</span>
                  <span className="font-bold text-sky-300 tabular-nums">
                    {scanDensity}
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={110}
                  step={2}
                  value={scanDensity}
                  onChange={(e) => setScanDensity(parseFloat(e.target.value))}
                  className="w-full accent-sky-400 cursor-pointer"
                />
              </div>

              <div className="space-y-2 border-t border-white/10 pt-3">
                <label className="flex cursor-pointer items-center justify-between gap-2 text-xs">
                  <span className="text-slate-300">
                    شفافية X-Ray كاملة (رؤية ما بداخل الهيكل)
                  </span>
                  <input
                    type="checkbox"
                    checked={xrayMode}
                    onChange={(e) => setXrayMode(e.target.checked)}
                    className="h-4 w-4 rounded accent-sky-500 cursor-pointer"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-2 text-xs">
                  <span className="text-slate-300">
                    تشغيل الهولوغرام دائماً بدون ماوس
                  </span>
                  <input
                    type="checkbox"
                    checked={forceHologram}
                    onChange={(e) => setForceHologram(e.target.checked)}
                    className="h-4 w-4 rounded accent-sky-500 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            {/* 3D Artist Export Tips */}
            <div className="mt-auto rounded-2xl border border-sky-500/20 bg-sky-500/[0.06] p-3.5 text-xs">
              <div className="mb-2 flex items-center gap-1.5 font-extrabold text-sky-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>جاهز لموديلك من Blender / 3ds Max / Maya</span>
              </div>
              <ul className="space-y-1.5 text-[11px] leading-relaxed text-slate-300">
                <li>
                  • الصيغة الأفضل للويب: <strong>.GLB</strong> (يدعم ضغط Draco والماتيريال PBR تلقائياً).
                </li>
                <li>
                  • لا تقلق بشأن المقاس أو نقطة الارتكاز (Pivot)؛ النظام يضبط الحجم ويضع الإطارات على المنصة تلقائياً.
                </li>
                <li>
                  • كل قطع السيارة (الهيكل، الجنوط، الزجاج) تأخذ شيدر الهولوغرام تلقائياً عند مرور الماوس أو النقر.
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </main>

      {/* Optional Cabin Inspector Modal when triggered from Customer Card mode */}
      <CarDetailModal
        car={isCabinOpen ? demoCar : null}
        onClose={() => setIsCabinOpen(false)}
        onUpdateInterior={(_id, newUrl) =>
          setDemoCar((prev) => ({ ...prev, interior: newUrl }))
        }
        onUpdateDetails={(_id, price, notes) =>
          setDemoCar((prev) => ({ ...prev, price, notes }))
        }
      />
    </div>
  );
}

export default App;
