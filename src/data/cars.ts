export type PowertrainType = "EV" | "PHEV";

export type SpotKey = "wheel" | "screen" | "battery" | "seats";

export interface CabinSpot {
  title: string;
  desc: string;
  highlights: string[];
  top: string;
  left: string;
}

export interface CarModel {
  id: string;
  name: string;
  arabicCategory: string;
  type: PowertrainType;
  price: string;
  battery: string;
  range: string;
  charge: string;
  power: string;
  acceleration: string;
  drivetrain: string;
  notes: string;
  exteriorImg: string;
  interior: string;
  spots: Record<SpotKey, CabinSpot>;
}

export const SPOT_ORDER: { key: SpotKey; number: number; label: string }[] = [
  { key: "wheel", number: 1, label: "المقود والعداد" },
  { key: "screen", number: 2, label: "الشاشة الوسطية" },
  { key: "battery", number: 3, label: "الكونسول والبطارية" },
  { key: "seats", number: 4, label: "المقاعد" },
];

export const INITIAL_CARS: CarModel[] = [
  {
    id: "seal",
    name: "BYD Seal",
    arabicCategory: "سيدان رياضية كهربائية",
    type: "EV",
    price: "189,900 ر.س",
    battery: "82.5 kWh",
    range: "570 كم",
    charge: "30→80% ~26 د",
    power: "530 حصان",
    acceleration: "3.8 ثانية",
    drivetrain: "دفع رباعي AWD",
    notes: "سيدان رياضية ببطارية Blade ومقصورة تركّز على السائق، مع هيكل CTB فائق الصلابة.",
    exteriorImg: "/images/seal-ext.jpg",
    interior: "/images/cabin-seal.jpg",
    spots: {
      wheel: {
        title: "المقود والعداد",
        desc: "شاشة عدادات رقمية واضحة بقياس 10.25 بوصة وعرض رأسي HUD مع أنظمة مساعدة قيادة ذكية.",
        highlights: ["عداد رقمي 10.25 بوصة", "مثبت سرعة متكيف", "تنبيه النقطة العمياء"],
        top: "43%",
        left: "29%",
      },
      screen: {
        title: "الشاشة الوسطية",
        desc: "شاشة لمس دوارة كهربائياً بقياس 15.6 بوصة للملاحة والوسائط وإعدادات القيادة باللغتين العربية والإنجليزية.",
        highlights: ["دوران كهربائي 15.6 بوصة", "Apple CarPlay & Android Auto", "كاميرا محيطية 360°"],
        top: "36%",
        left: "50%",
      },
      battery: {
        title: "الكونسول والبطارية",
        desc: "كونسول بتصميم كريستالي مع شاحن لاسلكي مزدوج ووضعيات قيادة متعددة، مدعوم بمنظومة Blade Battery الآمنة.",
        highlights: ["شحن لاسلكي مزدوج", "مبدل سرعة كريستالي", "بطارية Blade CTB"],
        top: "64%",
        left: "50%",
      },
      seats: {
        title: "المقاعد",
        desc: "مقاعد رياضية مريحة مكسوة بالجلد الفاخر مع ضبط كهربائي وتبريد وتدفئة أمامية.",
        highlights: ["جلد رياضي مخرّم", "تهوية وتدفئة أمامية", "ذاكرة وضعية السائق"],
        top: "80%",
        left: "72%",
      },
    },
  },
  {
    id: "atto3",
    name: "BYD Atto 3",
    arabicCategory: "SUV مدمجة كهربائية",
    type: "EV",
    price: "139,900 ر.س",
    battery: "60.5 kWh",
    range: "420 كم",
    charge: "30→80% ~29 د",
    power: "204 حصان",
    acceleration: "7.3 ثانية",
    drivetrain: "دفع أمامي FWD",
    notes: "SUV مدمجة عملية للمدينة والعائلة مع مساحة داخلية جيدة وتصميم شبابي متكامل على منصة e-Platform 3.0.",
    exteriorImg: "/images/atto3-ext.jpg",
    interior: "/images/cabin-suv.jpg",
    spots: {
      wheel: {
        title: "المقود والعداد",
        desc: "تحكم سهل بأزرار مدمجة مع رؤية أمامية واسعة وشاشة سائق عالية الوضوح.",
        highlights: ["مقود متعدد الوظائف", "مساعد الحفاظ على المسار", "رؤية أمامية مرتفعة"],
        top: "43%",
        left: "27%",
      },
      screen: {
        title: "الشاشة الوسطية",
        desc: "نظام ترفيه وملاحة سريع الاستجابة بشاشة دوارة تدعم الأوامر الصوتية.",
        highlights: ["شاشة دوارة 12.8/15.6 بوصة", "تحكم صوتي ذكي", "تحديثات هوائية OTA"],
        top: "35%",
        left: "50%",
      },
      battery: {
        title: "الكونسول والبطارية",
        desc: "منافذ شحن وتخزين عملي مع مقبض قيادة مستوحى من الطيران وبطارية Blade عالية الأمان.",
        highlights: ["منافذ USB-C سريعة", "شاحن لاسلكي", "تقنية V2L لتشغيل الأجهزة"],
        top: "62%",
        left: "50%",
      },
      seats: {
        title: "المقاعد",
        desc: "مقاعد مريحة للرحلات اليومية بكسوة جلدية ثنائية اللون وسقف بانورامي واسع.",
        highlights: ["ضبط كهربائي أمامي", "مقاعد خلفية رحبة 60:40", "فتحة سقف بانورامية"],
        top: "79%",
        left: "73%",
      },
    },
  },
  {
    id: "song-plus",
    name: "BYD Song Plus",
    arabicCategory: "SUV عائلية هايبرد DM-i",
    type: "PHEV",
    price: "149,500 ر.س",
    battery: "18.3 kWh",
    range: "حتى 1100 كم كلي",
    charge: "شحن سريع/منزلي",
    power: "235 حصان",
    acceleration: "7.9 ثانية",
    drivetrain: "دفع أمامي DM-i",
    notes: "خيار مثالي للّي يجمع بين التنقل الكهربائي اليومي داخل المدينة والرحلات الطويلة بدون قلق الشحن.",
    exteriorImg: "/images/song-plus-ext.jpg",
    interior: "/images/cabin-suv.jpg",
    spots: {
      wheel: {
        title: "المقود والعداد",
        desc: "لوحة معلومات واضحة تعرض استهلاك الطاقة وأنماط القيادة EV وHEV بسلاسة تامة.",
        highlights: ["عرض تدفق الطاقة الهجينة", "تحكم بأنماط القيادة", "تنبيه الخروج عن المسار"],
        top: "43%",
        left: "27%",
      },
      screen: {
        title: "الشاشة الوسطية",
        desc: "تحكم كامل بالطاقة والملاحة والكاميرات المحيطية عبر شاشة BYD الذكية.",
        highlights: ["إدارة استهلاك الوقود والبطارية", "كاميرا شفافة أسفل السيارة", "نظام صوتي Infinity"],
        top: "35%",
        left: "50%",
      },
      battery: {
        title: "الكونسول والبطارية",
        desc: "تبديل سلس بين الوضع الكهربائي والهايبرد مع بطارية Blade الهجينة وشحن سريع DC.",
        highlights: ["وضع EV / HEV", "مدى كهربائي صافي ~110 كم", "كفاءة وقود عالية"],
        top: "62%",
        left: "50%",
      },
      seats: {
        title: "المقاعد",
        desc: "رحابة ممتازة للصف الأمامي والخلفي مع عزل صوتي متطور لراحة العائلة في السفر.",
        highlights: ["زجاج مزدوج عازل للصوت", "تكييف خلفي مستقل", "مساحة أمتعة واسعة"],
        top: "79%",
        left: "73%",
      },
    },
  },
  {
    id: "han",
    name: "BYD Han",
    arabicCategory: "سيدان تنفيذية فاخرة",
    type: "EV",
    price: "234,000 ر.س",
    battery: "85.4 kWh",
    range: "521 كم",
    charge: "30→80% ~30 د",
    power: "517 حصان",
    acceleration: "3.9 ثانية",
    drivetrain: "دفع رباعي AWD",
    notes: "أيقونة الفخامة والأداء من BYD بمواد مقصورة راقية من جلد النابا ونظام صوتي Dynaudio.",
    exteriorImg: "/images/han-ext.jpg",
    interior: "/images/cabin-seal.jpg",
    spots: {
      wheel: {
        title: "المقود والعداد",
        desc: "مقود مكسو بجلد فاخر مع عدادات رقمية ثلاثية الأبعاد وأنظمة مساعدة قيادة متقدمة DiPilot.",
        highlights: ["حزمة DiPilot المتقدمة", "عرض رأسي على الزجاج", "تحكم ذكي بالإضاءة"],
        top: "43%",
        left: "29%",
      },
      screen: {
        title: "الشاشة الوسطية",
        desc: "شاشة 15.6 بوصة فائقة الوضوح مع نظام Dynaudio بـ 12 مكبر صوت وإضاءة محيطية متفاعلة.",
        highlights: ["نظام صوت Dynaudio", "إضاءة محيطية 31 لون", "تحكم كامل بالمقصورة"],
        top: "36%",
        left: "50%",
      },
      battery: {
        title: "الكونسول والبطارية",
        desc: "تفاصيل فاخرة من الألمنيوم والخشب مع شاحن لاسلكي وبطارية Blade بسعة 85.4 kWh.",
        highlights: ["تعليق متكيف DiSus-C", "كبح رياضي Brembo", "بطارية Blade فائقة الأمان"],
        top: "64%",
        left: "50%",
      },
      seats: {
        title: "المقاعد",
        desc: "مقاعد جلد نابا بتطريز ماسي وتدليك وتهوية مع تحكم خلفي للمسند الوسطي.",
        highlights: ["جلد Nappa فاخر", "تدفئة وتبريد أمامي وخلفي", "مسند ذراع خلفي بشاشة"],
        top: "80%",
        left: "72%",
      },
    },
  },
  {
    id: "dolphin",
    name: "BYD Dolphin",
    arabicCategory: "هاتشباك كهربائية ذكية",
    type: "EV",
    price: "109,900 ر.س",
    battery: "44.9 kWh",
    range: "340 كم",
    charge: "30→80% ~29 د",
    power: "177 حصان",
    acceleration: "7.5 ثانية",
    drivetrain: "دفع أمامي FWD",
    notes: "سيارة مدينة رشيقة واقتصادية بتكلفة تشغيل منخفضة جداً وتصميم مستوحى من عالم المحيطات.",
    exteriorImg: "/images/dolphin-ext.jpg",
    interior: "/images/cabin-suv.jpg",
    spots: {
      wheel: {
        title: "المقود والعداد",
        desc: "تصميم عصري مستوحى من الأمواج مع شاشة عدادات مدمجة ورؤية واضحة للمناورة داخل المدينة.",
        highlights: ["قطر التفاف مدمج", "حساسات ركن متكاملة", "أنظمة أمان 6 وسائد هوائية"],
        top: "43%",
        left: "27%",
      },
      screen: {
        title: "الشاشة الوسطية",
        desc: "شاشة لمس دوارة بقياس 12.8 بوصة تدعم التطبيقات والملاحة وكاميرا 360 درجة.",
        highlights: ["شاشة دوارة 12.8 بوصة", "ربط لاسلكي للهاتف", "مساعد صوتي ذكي"],
        top: "35%",
        left: "50%",
      },
      battery: {
        title: "الكونسول والبطارية",
        desc: "توزيع ذكي للمساحات السفلية مع مبدل سرعة مدمج وبطارية Blade اقتصادية عالية الاعتمادية.",
        highlights: ["مساحات تخزين ذكية", "مضخة حرارية قياسية", "كفاءة طاقة عالية"],
        top: "62%",
        left: "50%",
      },
      seats: {
        title: "المقاعد",
        desc: "مقاعد مريحة بتفاصيل لونية عصرية ومساحة أرجل خلفية مفاجئة بفضل الأرضية المسطحة.",
        highlights: ["أرضية خلفية مسطحة", "كسوة جلد نباتي ناعم", "منافذ شحن خلفية"],
        top: "79%",
        left: "73%",
      },
    },
  },
  {
    id: "seal-u",
    name: "BYD Seal U DM-i",
    arabicCategory: "SUV عائلية بلج إن هايبرد",
    type: "PHEV",
    price: "162,900 ر.س",
    battery: "18.3 kWh",
    range: "1080 كم كلي",
    charge: "18 kW DC / منزلي",
    power: "324 حصان",
    acceleration: "5.9 ثانية",
    drivetrain: "دفع رباعي AWD",
    notes: "الجيل الأحدث من سيارات SUV الهجينة القابلة للشحن، بتصميم Ocean Aesthetics وعزم دفع رباعي قوي.",
    exteriorImg: "/images/seal-u-ext.jpg",
    interior: "/images/cabin-seal.jpg",
    spots: {
      wheel: {
        title: "المقود والعداد",
        desc: "تجربة قيادة هادئة ومستقرة مع شاشة معلومات أمامية HUD ونظام مراقبة السائق.",
        highlights: ["شاشة عرض أمامية HUD", "أنماط قيادة للرمال والثلج", "نظام فرملة طوارئ تلقائي"],
        top: "43%",
        left: "29%",
      },
      screen: {
        title: "الشاشة الوسطية",
        desc: "شاشة 15.6 بوصة دوارة بنظام تشغيل BYD الأحدث وإدارة ذكية لوضعيات الهايبرد والكهرباء.",
        highlights: ["واجهة عربية متكاملة", "نظام صوت Infinity 10 سماعات", "تتبع حالة البطارية والوقود"],
        top: "36%",
        left: "50%",
      },
      battery: {
        title: "الكونسول والبطارية",
        desc: "شحن لاسلكي سريع مزدوج ومقبض كريستالي أنيق، مع بطارية تدعم الشحن السريع والمنزلي.",
        highlights: ["مقبض قيادة كريستالي", "شحن لاسلكي 15W x2", "قدرة V2L للرحلات"],
        top: "64%",
        left: "50%",
      },
      seats: {
        title: "المقاعد",
        desc: "مقصورة رحبة لعائلة من 5 أشخاص مع تهوية وتدفئة أمامية وباب خلفي كهربائي.",
        highlights: ["تهوية وتدفئة المقاعد", "مقعد خلفي قابل للإمالة", "سقف بانورامي قابل للفتح"],
        top: "80%",
        left: "72%",
      },
    },
  },
];
