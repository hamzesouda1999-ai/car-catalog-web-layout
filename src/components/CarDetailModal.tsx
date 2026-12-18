import React, { useEffect, useState } from "react";
import {
  X,
  Upload,
  Pencil,
  Check,
  Sparkles,
  CalendarCheck,
  CarFront,
  Compass,
  Monitor,
  BatteryCharging,
  Armchair,
} from "lucide-react";
import { CarModel, SPOT_ORDER, SpotKey } from "../data/cars";

interface CarDetailModalProps {
  car: CarModel | null;
  onClose: () => void;
  onUpdateInterior: (carId: string, newUrl: string) => void;
  onUpdateDetails: (carId: string, price: string, notes: string) => void;
}

const SPOT_ICONS: Record<SpotKey, React.ReactNode> = {
  wheel: <Compass className="h-4 w-4 text-sky-400" />,
  screen: <Monitor className="h-4 w-4 text-sky-400" />,
  battery: <BatteryCharging className="h-4 w-4 text-sky-400" />,
  seats: <Armchair className="h-4 w-4 text-sky-400" />,
};

export const CarDetailModal: React.FC<CarDetailModalProps> = ({
  car,
  onClose,
  onUpdateInterior,
  onUpdateDetails,
}) => {
  const [currentSpot, setCurrentSpot] = useState<SpotKey>("wheel");
  const [viewMode, setViewMode] = useState<"interior" | "exterior">("interior");
  const [isEditing, setIsEditing] = useState(false);
  const [draftPrice, setDraftPrice] = useState("");
  const [draftNotes, setDraftNotes] = useState("");

  // Test drive booking mini-form state
  const [showBooking, setShowBooking] = useState(false);
  const [visitorName, setVisitorName] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [bookingConfirmed, setBookingConfirmed] = useState(false);

  useEffect(() => {
    if (car) {
      setCurrentSpot("wheel");
      setViewMode("interior");
      setIsEditing(false);
      setDraftPrice(car.price);
      setDraftNotes(car.notes);
      setShowBooking(false);
      setBookingConfirmed(false);
    }
  }, [car?.id]);

  useEffect(() => {
    if (!car) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [car, onClose]);

  if (!car) return null;

  const activeSpot = car.spots[currentSpot];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onUpdateInterior(car.id, url);
    setViewMode("interior");
    e.target.value = "";
  };

  const handleSaveDetails = () => {
    onUpdateDetails(
      car.id,
      draftPrice.trim() || car.price,
      draftNotes.trim() || car.notes
    );
    setIsEditing(false);
  };

  const handleBookTestDrive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorName.trim() || !visitorPhone.trim()) return;
    setBookingConfirmed(true);
    setVisitorName("");
    setVisitorPhone("");
  };

  return (
    <div
      id="modalBackdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5 backdrop-blur-sm"
    >
      <div className="max-h-[93vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-white/10 bg-[#111824] p-4 sm:p-6 shadow-2xl shadow-black/70">
        {/* Modal Header */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="text-xl font-extrabold text-white sm:text-2xl">
                {car.name} — {car.type}
              </h3>
              <span className="rounded-full border border-sky-400/30 bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-sky-300">
                {car.arabicCategory}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-[#1a2333] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-sky-400/50 hover:bg-[#212d42]">
              <Upload className="h-3.5 w-3.5 text-sky-400" />
              <span>تغيير صورة الداخلية</span>
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={handleFileUpload}
              />
            </label>

            <button
              type="button"
              onClick={() => {
                if (isEditing) {
                  handleSaveDetails();
                } else {
                  setDraftPrice(car.price);
                  setDraftNotes(car.notes);
                  setIsEditing(true);
                }
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                isEditing
                  ? "border-emerald-400/50 bg-emerald-500 text-white hover:bg-emerald-600"
                  : "border-white/10 bg-[#1a2333] text-slate-200 hover:border-white/25"
              }`}
            >
              {isEditing ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>حفظ التعديلات</span>
                </>
              ) : (
                <>
                  <Pencil className="h-3.5 w-3.5 text-slate-400" />
                  <span>تعديل السعر/الملاحظات</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-[#1a2333] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200"
            >
              <X className="h-3.5 w-3.5" />
              <span>إغلاق</span>
            </button>
          </div>
        </div>

        {/* Main 2-Column Stage + Info Grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_0.95fr]">
          {/* Left: Interactive Cabin Stage */}
          <div className="flex flex-col gap-3">
            {/* View Mode Toggle Bar */}
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border border-white/10 bg-[#0b1018] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("interior")}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    viewMode === "interior"
                      ? "bg-sky-500 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>المقصورة التفاعلية</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("exterior")}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    viewMode === "exterior"
                      ? "bg-sky-500 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <CarFront className="h-3.5 w-3.5" />
                  <span>الشكل الخارجي</span>
                </button>
              </div>

              {viewMode === "interior" && (
                <span className="text-xs text-slate-400">
                  اضغط على النقاط (1–4) لاستكشاف المقصورة
                </span>
              )}
            </div>

            {/* Image Stage */}
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#080c12]">
              <img
                src={viewMode === "interior" ? car.interior : car.exteriorImg}
                alt={
                  viewMode === "interior"
                    ? `داخلية ${car.name}`
                    : `خارجية ${car.name}`
                }
                className="h-full w-full object-cover transition-opacity duration-300"
              />

              {viewMode === "interior" &&
                SPOT_ORDER.map(({ key, number, label }) => {
                  const spot = car.spots[key];
                  const isActive = currentSpot === key;
                  return (
                    <React.Fragment key={key}>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          style={{ top: spot.top, left: spot.left }}
                          className="pin-ring pointer-events-none absolute h-9 w-9 rounded-full bg-orange-500/60"
                        />
                      )}
                      <button
                        type="button"
                        title={label}
                        aria-label={label}
                        onClick={() => setCurrentSpot(key)}
                        style={{ top: spot.top, left: spot.left }}
                        className={`absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 border-white text-xs font-extrabold text-white shadow-lg transition-transform duration-200 ${
                          isActive
                            ? "z-20 scale-115 bg-orange-500 shadow-orange-500/50"
                            : "z-10 bg-sky-500/95 hover:scale-110 hover:bg-sky-400"
                        }`}
                      >
                        {number}
                      </button>
                    </React.Fragment>
                  );
                })}
            </div>

            {/* Quick Spot Selector Pills */}
            {viewMode === "interior" && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {SPOT_ORDER.map(({ key, number, label }) => {
                  const active = currentSpot === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCurrentSpot(key)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition cursor-pointer ${
                        active
                          ? "border-orange-500/60 bg-orange-500/15 text-orange-300"
                          : "border-white/10 bg-[#0b1018] text-slate-400 hover:border-white/20 hover:text-slate-200"
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-extrabold ${
                          active
                            ? "bg-orange-500 text-white"
                            : "bg-white/10 text-slate-300"
                        }`}
                      >
                        {number}
                      </span>
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Specs & Active Spot Details */}
          <div className="flex flex-col gap-3">
            {/* 2x2 Key Specs */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-white/[0.07] bg-[#0b1018] p-3">
                <span className="block text-[11px] text-slate-400">البطارية</span>
                <strong className="text-sm font-extrabold text-sky-400 tabular-nums">
                  {car.battery}
                </strong>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-[#0b1018] p-3">
                <span className="block text-[11px] text-slate-400">المدى</span>
                <strong className="text-sm font-extrabold text-sky-400 tabular-nums">
                  {car.range}
                </strong>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-[#0b1018] p-3">
                <span className="block text-[11px] text-slate-400">الشحن</span>
                <strong className="text-sm font-extrabold text-sky-400 tabular-nums">
                  {car.charge}
                </strong>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-[#0b1018] p-3">
                <span className="block text-[11px] text-slate-400">السعر</span>
                {isEditing ? (
                  <input
                    type="text"
                    value={draftPrice}
                    onChange={(e) => setDraftPrice(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-sky-400/50 bg-[#131b29] px-2 py-1 text-xs font-bold text-white focus:outline-none"
                  />
                ) : (
                  <strong className="text-sm font-extrabold text-sky-400 tabular-nums">
                    {car.price}
                  </strong>
                )}
              </div>
            </div>

            {/* Secondary Performance Strip */}
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-[#0b1018]/70 px-3 py-2.5 text-center">
              <div>
                <span className="block text-[10px] text-slate-500">القوة</span>
                <strong className="text-xs font-bold text-slate-200 tabular-nums">
                  {car.power}
                </strong>
              </div>
              <div className="border-x border-white/10">
                <span className="block text-[10px] text-slate-500">
                  التسارع 0-100
                </span>
                <strong className="text-xs font-bold text-slate-200 tabular-nums">
                  {car.acceleration}
                </strong>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500">الدفع</span>
                <strong className="text-xs font-bold text-slate-200">
                  {car.drivetrain}
                </strong>
              </div>
            </div>

            {/* Active Hotspot Details Box */}
            <div className="rounded-2xl border border-sky-500/25 bg-[#0b1018] p-4">
              <div className="mb-2 flex items-center gap-2">
                {SPOT_ICONS[currentSpot]}
                <h4 className="text-sm font-extrabold text-white">
                  {activeSpot.title}
                </h4>
                <span className="mr-auto rounded-md bg-orange-500/15 px-2 py-0.5 text-[10px] font-bold text-orange-300">
                  نقطة {SPOT_ORDER.find((s) => s.key === currentSpot)?.number}
                </span>
              </div>
              <p className="mb-3 text-xs leading-relaxed text-slate-300">
                {activeSpot.desc}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeSpot.highlights.map((item) => (
                  <span
                    key={item}
                    className="rounded-lg border border-white/10 bg-[#141d2b] px-2.5 py-1 text-[11px] text-slate-300"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* Showroom Notes */}
            <div className="rounded-2xl border border-white/[0.07] bg-[#0b1018] p-4">
              <h4 className="mb-1.5 text-sm font-bold text-white">
                ملاحظات المعرض
              </h4>
              {isEditing ? (
                <textarea
                  rows={3}
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  className="w-full rounded-xl border border-sky-400/50 bg-[#131b29] p-2.5 text-xs leading-relaxed text-white focus:outline-none"
                />
              ) : (
                <p className="text-xs leading-relaxed text-slate-400">
                  {car.notes}
                </p>
              )}
            </div>

            {/* Test Drive Action */}
            {!showBooking ? (
              <button
                type="button"
                onClick={() => setShowBooking(true)}
                className="mt-auto flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-sky-500/20 transition hover:bg-sky-400"
              >
                <CalendarCheck className="h-4 w-4" />
                <span>احجز تجربة قيادة في المعرض</span>
              </button>
            ) : bookingConfirmed ? (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-center text-xs font-bold text-emerald-300">
                تم تسجيل طلب تجربة قيادة {car.name} بنجاح! سيتواصل معك مستشار المبيعات قريباً.
              </div>
            ) : (
              <form
                onSubmit={handleBookTestDrive}
                className="space-y-2 rounded-2xl border border-sky-500/30 bg-[#0b1018] p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">
                    حجز تجربة قيادة — {car.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowBooking(false)}
                    className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder="الاسم الكامل"
                    className="rounded-lg border border-white/10 bg-[#131b29] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                  <input
                    type="tel"
                    required
                    value={visitorPhone}
                    onChange={(e) => setVisitorPhone(e.target.value)}
                    placeholder="رقم الجوال (05xxxxxxxx)"
                    className="rounded-lg border border-white/10 bg-[#131b29] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full cursor-pointer rounded-lg bg-sky-500 py-2 text-xs font-bold text-white transition hover:bg-sky-400"
                >
                  تأكيد الحجز
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
