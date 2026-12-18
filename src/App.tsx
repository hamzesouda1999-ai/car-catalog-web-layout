import { useEffect, useMemo, useRef, useState } from "react";
import { CarStage3D, ShowroomCarId } from "./components/CarStage3D";
import { CarSpecsPanel } from "./components/CarSpecsPanel";
import { MusicToggle } from "./components/MusicToggle";
import {
  CarAnimator,
  CarControlState,
  DEFAULT_CAR_STATE,
  HornSynth,
  Mapping,
  PartRole,
} from "./three/partSystem";
import { deleteSavedModel } from "./three/modelStorage";
import {
  Upload,
  RotateCcw,
  Lightbulb,
  Volume2,
  Disc3,
  Gamepad2,
  Flame,
  Bird,
  MousePointerClick,
  CheckCircle2,
} from "lucide-react";
// Bird horn sound — bundled into the app so it always plays
import birdHornUrl from "./assets/bird-horn.mp3";
// Car card photos — bundled into the app
import destroyerImg from "./assets/seal5.jpg";
import seal6Img from "./assets/seal6.jpg";

/* ------------------------------------------------------------------ */
/*  Showroom cars (cards)                                              */
/* ------------------------------------------------------------------ */

const SHOWROOM_CARS: {
  id: ShowroomCarId;
  name: string;
  desc: string;
  img: string;
  badge: string;
}[] = [
  { id: "destroyer", name: "BYD Destroyer", desc: "سيدان هايبرد DM-i", img: destroyerImg, badge: "HEV" },
  { id: "seal6", name: "BYD Seal 6", desc: "واغن هايبرد DM-i", img: seal6Img, badge: "HEV" },
];

/* ------------------------------------------------------------------ */
/*  Small toggle button used by the car controls                       */
/* ------------------------------------------------------------------ */

function ToggleBtn({
  active,
  disabled,
  onClick,
  icon: Icon,
  label,
  hint,
}: {
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      title={disabled ? hint : undefined}
      className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
        disabled
          ? "cursor-not-allowed border-white/5 bg-white/[0.02] text-slate-600"
          : active
            ? "border-sky-400/60 bg-sky-500/20 text-sky-200 shadow-md shadow-sky-500/10"
            : "cursor-pointer border-white/10 bg-[#0a1019] text-slate-300 hover:border-white/25 hover:text-white"
      }`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="truncate">{label}</span>
      {active && <span className="mr-auto h-2 w-2 shrink-0 rounded-full bg-sky-400" />}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Main App                                                           */
/* ------------------------------------------------------------------ */

export function App() {
  const [selectedCar, setSelectedCar] = useState<ShowroomCarId>("seal6");
  const [customFile, setCustomFile] = useState<File | null>(null);
  const [savedModelName, setSavedModelName] = useState<string | null>(null);
  const [animator, setAnimator] = useState<CarAnimator | null>(null);
  const [availableRoles, setAvailableRoles] = useState<PartRole[]>([]);
  const [carState, setCarState] = useState<CarControlState>(DEFAULT_CAR_STATE);
  const hornRef = useRef<HornSynth | null>(null);
  const birdAudioRef = useRef<HTMLAudioElement | null>(null);

  const getHorn = () => (hornRef.current ??= new HornSynth());
  const emptyMapping = useMemo<Mapping>(() => ({}), []);

  const playBirdHorn = () => {
    if (!birdAudioRef.current) {
      birdAudioRef.current = new Audio(birdHornUrl);
    }
    const audio = birdAudioRef.current;
    audio.currentTime = 0;
    void audio.play();
  };

  useEffect(() => {
    animator?.setState(carState);
  }, [animator, carState]);

  const toggle = (key: keyof CarControlState) =>
    setCarState((s) => ({ ...s, [key]: !s[key] }));

  const has = (r: PartRole) => availableRoles.includes(r);
  const missingHint = "القطعة غير موجودة في الموديل";

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setCustomFile(file);
    e.target.value = "";
  };

  const handleSelectCar = (id: ShowroomCarId) => {
    setSelectedCar(id);
    setCustomFile(null);
    setCarState(DEFAULT_CAR_STATE);
    deleteSavedModel()
      .then(() => setSavedModelName(null))
      .catch(() => setSavedModelName(null));
  };

  const handleReset = () => {
    setCarState(DEFAULT_CAR_STATE);
    setCustomFile(null); // stage clears the saved model + loads selected car
  };

  return (
    <div className="min-h-screen bg-[#060a10] text-[#f3f6fa]">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-96 bg-gradient-to-b from-sky-500/[0.08] via-sky-500/[0.02] to-transparent" />

      <main className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-6 flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0d1420]/90 p-5 shadow-2xl shadow-black/50 backdrop-blur-md lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/40 bg-orange-500/15 px-3 py-1 text-xs font-bold tracking-[0.18em] text-orange-300">
                <Flame className="h-3.5 w-3.5 text-orange-400" />
                DRAGON MOTORS · 3D SHOWROOM
              </span>
              <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-extrabold tracking-wider text-emerald-300">
                HEV · DM-i
              </span>
            </div>
            <h1 className="flex items-center gap-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-rose-600 shadow-lg shadow-orange-500/30 sm:h-12 sm:w-12">
                <Flame className="h-6 w-6 text-white sm:h-7 sm:w-7" />
              </span>
              <span>
                DRAGON{" "}
                <span className="bg-gradient-to-l from-sky-400 to-cyan-300 bg-clip-text text-transparent">
                  MOTORS
                </span>
              </span>
            </h1>
            <p className="text-xs text-slate-400 sm:text-sm">
              معرض دراغون موتورز التفاعلي — اختر سيارة من البطاقات لعرضها بتقنية الـ 3D، وشغّل الأضواء والزمور ومزمور العصفور
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-l from-sky-500 to-cyan-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-sky-500/25 transition hover:brightness-110">
              <Upload className="h-4 w-4" />
              <span>ارفع موديلك (.GLB / .OBJ)</span>
              <input type="file" accept=".glb,.gltf,.obj" hidden onChange={handleFileInput} />
            </label>
            {(customFile || savedModelName) && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#141e2e] px-3 py-2.5 text-xs font-bold text-slate-200 transition hover:border-white/30 hover:bg-[#1a273b]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>حذف المحفوظ والعودة للافتراضي</span>
              </button>
            )}
          </div>
        </header>

        {/* Car cards */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {SHOWROOM_CARS.map((car) => {
            const active = selectedCar === car.id && !customFile;
            return (
              <button
                key={car.id}
                type="button"
                onClick={() => handleSelectCar(car.id)}
                className={`group cursor-pointer overflow-hidden rounded-3xl border text-right transition-all duration-300 ${
                  active
                    ? "border-sky-400/70 shadow-2xl shadow-sky-500/15 ring-2 ring-sky-400/30"
                    : "border-white/10 hover:-translate-y-1 hover:border-white/30"
                } bg-[#0d1420]`}
              >
                <div className="relative aspect-[16/8] w-full overflow-hidden">
                  <img
                    src={car.img}
                    alt={car.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d1420] via-transparent to-black/20" />
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-950/80 px-2.5 py-1 text-[11px] font-extrabold tracking-wider text-amber-300 backdrop-blur-md">
                    {car.badge}
                  </span>
                  {active && (
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-sky-500 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-lg">
                      <CheckCircle2 className="h-3 w-3" />
                      المعروضة الآن
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3 p-4">
                  <div>
                    <h3 className="text-lg font-extrabold text-white">{car.name}</h3>
                    <p className="text-xs text-slate-400">{car.desc}</p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                      active
                        ? "bg-sky-500 text-white"
                        : "bg-white/10 text-slate-200 group-hover:bg-sky-500 group-hover:text-white"
                    }`}
                  >
                    <MousePointerClick className="h-3.5 w-3.5" />
                    عرض 3D تفاعلي
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Workspace: 3D stage + controls */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
          {/* 3D Stage */}
          <div>
            <CarStage3D
              selectedCar={selectedCar}
              customFile={customFile}
              onDropCustomFile={(f) => setCustomFile(f)}
              onNodesChange={() => {}}
              onAnimatorReady={(a) => {
                setAnimator(a);
                setAvailableRoles(a ? a.getAvailableRoles() : []);
              }}
              onSavedModelState={setSavedModelName}
              mapping={emptyMapping}
            />
          </div>

          {/* Control sidebar */}
          <aside className="flex flex-col gap-4">
            {/* Car controls */}
            <section className="rounded-3xl border border-white/10 bg-[#0d1420]/95 p-5 shadow-xl">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                  <Gamepad2 className="h-4 w-4 text-sky-400" />
                  تحكم السيارة
                </h2>
                <button
                  type="button"
                  onClick={() => setCarState(DEFAULT_CAR_STATE)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-bold text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  إعادة ضبط
                </button>
              </div>

              <div className="space-y-4">
                {/* Lights */}
                <div>
                  <span className="mb-2 block text-xs font-bold text-slate-300">الأضواء</span>
                  <ToggleBtn icon={Lightbulb} label="الأضواء الأمامية" active={carState.headlights} disabled={!has("headlightL") && !has("headlightR")} onClick={() => toggle("headlights")} hint={missingHint} />
                </div>

                {/* Wheels */}
                <div>
                  <span className="mb-2 block text-xs font-bold text-slate-300">العجلات</span>
                  <ToggleBtn icon={Disc3} label="تدوير العجلات" active={carState.wheels} disabled={!availableRoles.some((r) => r.startsWith("wheel"))} onClick={() => toggle("wheels")} hint={missingHint} />
                </div>

                {/* Horns */}
                <div>
                  <span className="mb-2 block text-xs font-bold text-slate-300">الأصوات</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onPointerDown={() => getHorn().start()}
                      onPointerUp={() => getHorn().stop()}
                      onPointerLeave={() => getHorn().stop()}
                      onContextMenu={(e) => e.preventDefault()}
                      className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-orange-400/50 bg-orange-500/15 px-3 py-2.5 text-xs font-extrabold text-orange-200 transition hover:bg-orange-500/25 active:scale-[0.98]"
                    >
                      <Volume2 className="h-4 w-4" />
                      <span>الزمور</span>
                    </button>
                    <button
                      type="button"
                      onClick={playBirdHorn}
                      className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-2.5 text-xs font-extrabold text-amber-200 transition hover:bg-amber-500/25 active:scale-[0.98]"
                    >
                      <Bird className="h-4 w-4" />
                      <span>مزمور للعصفور</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Car specifications (replaces mesh/vertex/triangle stats) */}
            <CarSpecsPanel carId={selectedCar} />
          </aside>
        </div>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-slate-500">
          <span className="font-extrabold tracking-wider text-slate-400">DRAGON MOTORS — Destroyer &amp; Seal 6 3D Showroom</span>
          <span>اضغط على أي بطاقة لعرض سيارتها بتقنية الـ 3D التفاعلية</span>
        </footer>
      </main>

      {/* Light generative background music */}
      <MusicToggle />
    </div>
  );
}

export default App;
