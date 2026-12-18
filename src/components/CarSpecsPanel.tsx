import React from "react";
import {
  Zap,
  Fuel,
  Gauge,
  Timer,
  ParkingCircle,
  Bot,
  GalleryHorizontal,
  Refrigerator,
  Car,
  type LucideIcon,
} from "lucide-react";
import type { ShowroomCarId } from "./CarStage3D";

interface SpecFeature {
  icon: LucideIcon;
  title: string;
  value: string;
  sticker: string; // chip classes
  iconColor: string;
}

interface SpecGroup {
  category: string;
  items: SpecFeature[];
}

const SEAL06_GROUPS: SpecGroup[] = [
  {
    category: "الطاقة والأداء",
    items: [
      {
        icon: Zap,
        title: "المدى الكهربائي",
        value: "80 كم بتفويلة الكهرباء",
        sticker: "border-emerald-400/30 bg-emerald-500/15",
        iconColor: "text-emerald-300",
      },
      {
        icon: Fuel,
        title: "خزان البنزين",
        value: "20 لتر → مدى 440 كم بالبنزين",
        sticker: "border-orange-400/30 bg-orange-500/15",
        iconColor: "text-orange-300",
      },
      {
        icon: Gauge,
        title: "القوة الحصانية",
        value: "218 حصان",
        sticker: "border-rose-400/30 bg-rose-500/15",
        iconColor: "text-rose-300",
      },
      {
        icon: Timer,
        title: "التسارع 0 → 100 كم/س",
        value: "7.7 ثانية",
        sticker: "border-sky-400/30 bg-sky-500/15",
        iconColor: "text-sky-300",
      },
    ],
  },
  {
    category: "التكنولوجيا والراحة",
    items: [
      {
        icon: ParkingCircle,
        title: "Auto Parking",
        value: "ركن ذاتي للسيارة",
        sticker: "border-sky-400/30 bg-sky-500/15",
        iconColor: "text-sky-300",
      },
      {
        icon: Bot,
        title: "Auto Valet",
        value: "ركن آلي بدون سائق",
        sticker: "border-violet-400/30 bg-violet-500/15",
        iconColor: "text-violet-300",
      },
      {
        icon: GalleryHorizontal,
        title: "سقف بانوراميك",
        value: "فتحة سقف زجاجية بانورامية",
        sticker: "border-cyan-400/30 bg-cyan-500/15",
        iconColor: "text-cyan-300",
      },
      {
        icon: Refrigerator,
        title: "برّاد + سخّان",
        value: "ثلاجة تبريد وتسخين للمشروبات",
        sticker: "border-teal-400/30 bg-teal-500/15",
        iconColor: "text-teal-300",
      },
    ],
  },
];

const FeatureRow: React.FC<{ feature: SpecFeature }> = ({ feature }) => {
  const Icon = feature.icon;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-[#0a1019] p-3 transition-colors hover:border-white/20">
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${feature.sticker}`}
      >
        <Icon className={`h-5 w-5 ${feature.iconColor}`} />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] font-extrabold leading-tight text-white">
          {feature.title}
        </p>
        <p className="mt-0.5 text-xs leading-snug text-slate-400">
          {feature.value}
        </p>
      </div>
    </div>
  );
};

export const CarSpecsPanel: React.FC<{ carId: ShowroomCarId }> = ({ carId }) => {
  if (carId === "destroyer") {
    return (
      <section className="rounded-3xl border border-white/10 bg-[#0d1420]/95 p-5 shadow-xl">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-white">
          <Car className="h-4 w-4 text-sky-400" />
          مواصفات السيارة
        </h2>
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-white/15 bg-[#0a1019] px-4 py-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-500/15">
            <Car className="h-6 w-6 text-amber-300" />
          </span>
          <p className="text-sm font-extrabold text-white">BYD Destroyer</p>
          <p className="text-xs leading-relaxed text-slate-400">
            سيدان هايبرد DM-i — المواصفات التفصيلية ستُضاف قريباً
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-white/10 bg-[#0d1420]/95 p-5 shadow-xl">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
          <Car className="h-4 w-4 text-sky-400" />
          مواصفات السيارة
        </h2>
        <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-extrabold tracking-wider text-amber-300">
          BYD Seal 06
        </span>
      </div>

      <div className="space-y-4">
        {SEAL06_GROUPS.map((group) => (
          <div key={group.category}>
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-sky-400/90">
              {group.category}
            </p>
            <div className="space-y-2">
              {group.items.map((f) => (
                <FeatureRow key={f.title} feature={f} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
