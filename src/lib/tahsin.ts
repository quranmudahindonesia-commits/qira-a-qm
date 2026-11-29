import lessonsJson from "@/data/tahsin-lessons.json";

export type GroupId = "jauf" | "halq" | "lisan" | "syafatan" | "khaisyum";

export interface Sifat {
  nafas: string;
  suara: string;
  pangkal: string;
  rongga: string;
  khusus: string[];
}
export interface DrillWord {
  text: string;
  ref: string;
}
export interface DrillVerse {
  ref: string;
  surah: string | null;
  ayah: number;
  text: string;
}
export interface Lesson {
  id: string;
  order: number;
  group: GroupId;
  letter: string;
  name: string;
  sub: string;
  makhraj: string;
  cara: string | null;
  sifat: Sifat | null;
  errors: string[];
  words: DrillWord[];
  verses: DrillVerse[];
  /** pola huruf target untuk disorot merah */
  target: string;
  image: string | null;
}

export interface GroupMeta {
  id: GroupId;
  no: number;
  name: string;
  ar: string;
  place: string;
  desc: string;
  /** kelas warna tema */
  bg: string;
  soft: string;
  text: string;
  border: string;
  cssVar: string;
}

export const GROUPS: GroupMeta[] = [
  { id: "jauf", no: 1, name: "Al-Jauf", ar: "الجوف", place: "Rongga Mulut & Tenggorokan", desc: "Tempat keluarnya huruf mad (bacaan panjang): alif, ya, dan wau yang dibaca panjang.", bg: "bg-jauf", soft: "bg-jauf-soft", text: "text-jauf", border: "border-jauf", cssVar: "var(--jauf)" },
  { id: "halq", no: 2, name: "Al-Halq", ar: "الحلق", place: "Tenggorokan", desc: "6 huruf keluar dari tenggorokan: bagian bawah, tengah, dan atas.", bg: "bg-halq", soft: "bg-halq-soft", text: "text-halq", border: "border-halq", cssVar: "var(--halq)" },
  { id: "lisan", no: 3, name: "Al-Lisan", ar: "اللسان", place: "Lidah", desc: "18 huruf keluar dari lidah: pangkal, tengah, tepi, dan ujung lidah.", bg: "bg-lisan", soft: "bg-lisan-soft", text: "text-lisan", border: "border-lisan", cssVar: "var(--lisan)" },
  { id: "syafatan", no: 4, name: "Asy-Syafatan", ar: "الشفتان", place: "Kedua Bibir", desc: "4 huruf keluar dari bibir.", bg: "bg-syafatan", soft: "bg-syafatan-soft", text: "text-syafatan", border: "border-syafatan", cssVar: "var(--syafatan)" },
  { id: "khaisyum", no: 5, name: "Al-Khaisyum", ar: "الخيشوم", place: "Rongga Hidung", desc: "Tempat keluarnya ghunnah (dengung), bukan tempat keluar huruf.", bg: "bg-khaisyum", soft: "bg-khaisyum-soft", text: "text-khaisyum", border: "border-khaisyum", cssVar: "var(--khaisyum)" },
];

export function groupOf(id: GroupId): GroupMeta {
  return GROUPS.find((g) => g.id === id) ?? GROUPS[0]!;
}

const MARKS = "\u064B-\u0652\u0670\u0653\u06E1\u06E2\u06E5\u06E6\u0654";

const GHUNNAH: Lesson = {
  id: "ghunnah",
  order: 32,
  group: "khaisyum",
  letter: "نّ مّ",
  name: "Ghunnah",
  sub: "Rongga Hidung",
  makhraj: "Tempat keluarnya sifat ghunnah (dengung) pada huruf nun dan mim dalam kondisi tasydid dan hukum-hukum tertentu.",
  cara: null,
  sifat: null,
  errors: [],
  words: [
    { text: "إِنَّ", ref: "Nun bertasydid" },
    { text: "ثُمَّ", ref: "Mim bertasydid" },
    { text: "مَن يَعْمَلْ", ref: "Idgham Bighunnah" },
    { text: "مِنۢ بَعْدِ", ref: "Iqlab" },
    { text: "مِن قَبْلُ", ref: "Ikhfa Haqiqi" },
    { text: "لَهُم مَّا", ref: "Idgham Mimi" },
    { text: "تَرْمِيهِم بِحِجَارَةٍ", ref: "Ikhfa Syafawi" },
    { text: "ٱلْجِنَّةِ", ref: "Nun bertasydid" },
    { text: "مِّن سِجِّيلٍ", ref: "Ikhfa Haqiqi" },
  ],
  verses: [
    { ref: "114:4", surah: "An-Nas", ayah: 4, text: "مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ" },
    { ref: "105:4", surah: "Al-Fiil", ayah: 4, text: "تَرْمِيهِم بِحِجَارَةٍ مِّن سِجِّيلٍ" },
    { ref: "114:6", surah: "An-Nas", ayah: 6, text: "مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ" },
  ],
  target: `[نم][\u064B-\u0650]?\u0651[${MARKS}]*|[نم](?=[\u06E2\\s])|[\u064B\u064C\u064D](?=\\s)`,
  image: null,
};

export const GHUNNAH_RULES = [
  { title: "Nun & Mim Bertasydid", group: "Selalu dibaca dengung", desc: "Setiap nun atau mim yang bertasydid selalu dibaca dengung.", example: "إِنَّ · ثُمَّ" },
  { title: "Idgham Bighunnah", group: "Hukum Nun Sukun & Tanwin", desc: "Nun sukun atau tanwin bertemu ي ن م و: dilebur dengan dengung.", example: "مَن يَعْمَلْ" },
  { title: "Iqlab", group: "Hukum Nun Sukun & Tanwin", desc: "Nun sukun atau tanwin bertemu ب: berubah menjadi mim dan didengungkan.", example: "مِنۢ بَعْدِ" },
  { title: "Ikhfa Haqiqi", group: "Hukum Nun Sukun & Tanwin", desc: "Nun sukun atau tanwin bertemu 15 huruf ikhfa: disamarkan dengan dengung.", example: "مِن قَبْلُ" },
  { title: "Idgham Mimi", group: "Hukum Mim Sukun", desc: "Mim sukun bertemu mim: dilebur dengan dengung.", example: "لَهُم مَّا" },
  { title: "Ikhfa Syafawi", group: "Hukum Mim Sukun", desc: "Mim sukun bertemu ب: disamarkan di bibir dengan dengung.", example: "تَرْمِيهِم بِحِجَارَةٍ" },
];

/** Kesalahan umum huruf mad: tidak ada di modul, disusun untuk aplikasi. */
const MAD_ERRORS = [
  "Membaca mad terlalu pendek, kurang dari 2 harakat, sehingga terdengar seperti tidak ada mad.",
  "Membaca mad terlalu panjang, melebihi 2 harakat, padahal tidak ada sebab yang memanjangkannya.",
  "Mengubah bentuk mulut di tengah bacaan panjang sehingga bunyi vokalnya bergeser.",
];

export const LESSONS: Lesson[] = [
  ...(lessonsJson as unknown as Lesson[]).map((l) => (l.group === "jauf" ? { ...l, errors: MAD_ERRORS } : l)),
  GHUNNAH,
];

export const TOTAL_LESSONS = LESSONS.length;

export function lessonById(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}

export const SIFAT_ROWS: { key: keyof Omit<Sifat, "khusus">; label: string; options: { name: string; desc: string }[] }[] = [
  { key: "nafas", label: "Nafas", options: [{ name: "Jahr", desc: "Tertahan nafas" }, { name: "Hams", desc: "Mengalir nafas" }] },
  { key: "suara", label: "Suara", options: [{ name: "Syiddah", desc: "Tertahan suara" }, { name: "Tawassuth", desc: "Pertengahan suara" }, { name: "Rakhawah", desc: "Mengalir suara" }] },
  { key: "pangkal", label: "Pangkal Lidah", options: [{ name: "Isti'la", desc: "Pangkal lidah naik" }, { name: "Istifal", desc: "Pangkal lidah turun" }] },
  { key: "rongga", label: "Rongga Mulut", options: [{ name: "Ithbaq", desc: "Tertutup rongga mulut" }, { name: "Infitah", desc: "Terbuka rongga mulut" }] },
];

export const SIFAT_KHUSUS: Record<string, string> = {
  Qolqolah: "Memantul",
  Shofir: "Berdesis",
  Lin: "Pengucapan lembut",
  Inhiraf: "Menyimpang aliran suara",
  Takrir: "Bergetar tidak berlebihan",
  Tafasysyi: "Menyebar angin",
  Istithalah: "Memanjangkan suara",
  Ghunnah: "Dengung dari hidung",
};

/** Empat kartu latihan dasar: fathah, kasrah, dhammah, sukun, tasydid. */
export function basicDrills(l: Lesson): string[] {
  if (l.id === "alif-mad") return ["بَا", "تَا", "سَا", "مَا"];
  if (l.id === "ya-mad") return ["بِي", "تِي", "سِي", "مِي"];
  if (l.id === "wau-mad") return ["بُو", "تُو", "سُو", "مُو"];
  if (l.id === "ghunnah") return ["أَنَّ", "أَمَّ", "إِنَّ", "ثُمَّ"];
  const c = l.id === "hamzah" ? "أ" : l.letter;
  const k = l.id === "hamzah" ? "إ" : l.letter;
  const s = l.id === "hamzah" ? "أْ" : `${l.letter}ْ`;
  return [`${c}َ ${k}ِ ${c}ُ`, `أَ${s} إِ${s} أُ${s}`, `${c}َّ ${k}ِّ ${c}ُّ`, `${c}َا ${k}ِي ${c}ُو`];
}

export interface Segment {
  text: string;
  hit: boolean;
}

/** Memecah teks menjadi bagian biasa dan bagian huruf target. */
export function splitTarget(text: string, pattern: string): Segment[] {
  let re: RegExp;
  try {
    re = new RegExp(pattern, "g");
  } catch {
    return [{ text, hit: false }];
  }
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const i = m.index ?? 0;
    if (m[0].length === 0) continue;
    if (i > last) out.push({ text: text.slice(last, i), hit: false });
    out.push({ text: m[0], hit: true });
    last = i + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), hit: false });
  return out;
}
