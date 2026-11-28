import surahsJson from "@/data/surahs.json";

export interface Surah {
  id: number;
  name: string;
  ar: string;
  arti: string;
  ayat: number;
  page: number;
}
export const SURAHS = surahsJson as Surah[];
export const TOTAL_PAGES = 604;
export const JUZ_PAGES = [1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582];

export function surahName(id: number): string {
  return SURAHS.find((s) => s.id === id)?.name ?? `Surah ${id}`;
}
export function juzOfPage(page: number): number {
  let j = 1;
  JUZ_PAGES.forEach((p, i) => {
    if (page >= p) j = i + 1;
  });
  return j;
}

export const QARIS = [
  { id: "Alafasy_128kbps", name: "Mishary Alafasy" },
  { id: "Husary_128kbps", name: "Mahmud Al-Husary" },
  { id: "Minshawy_Murattal_128kbps", name: "Al-Minshawi" },
  { id: "Abdul_Basit_Murattal_192kbps", name: "Abdul Basit" },
] as const;

export function ayahAudioUrl(key: string, qari: string = QARIS[0].id): string {
  const [s, a] = key.split(":");
  return `https://everyayah.com/data/${qari}/${String(s).padStart(3, "0")}${String(a).padStart(3, "0")}.mp3`;
}

export interface QWord {
  id: number;
  position: number;
  text: string;
  line: number;
  isEnd: boolean;
  arti: string;
}
export interface QVerse {
  key: string;
  surah: number;
  ayah: number;
  text: string;
  tajweed: string;
  page: number;
  juz: number;
  terjemah: string;
  words: QWord[];
}

interface ApiWord {
  id: number;
  position: number;
  char_type_name: string;
  text_uthmani: string;
  line_number: number;
  translation?: { text: string | null };
}
interface ApiVerse {
  verse_key: string;
  verse_number: number;
  text_uthmani: string;
  text_uthmani_tajweed?: string;
  page_number: number;
  juz_number: number;
  words: ApiWord[];
  translations?: { text: string }[];
}

const API = "https://api.quran.com/api/v4";
const FIELDS = "words=true&word_fields=text_uthmani,line_number&fields=text_uthmani,text_uthmani_tajweed&translations=33&language=id&per_page=50";

function mapVerse(v: ApiVerse): QVerse {
  const [s] = v.verse_key.split(":");
  return {
    key: v.verse_key,
    surah: Number(s),
    ayah: v.verse_number,
    text: v.text_uthmani.trim(),
    tajweed: v.text_uthmani_tajweed ?? "",
    page: v.page_number,
    juz: v.juz_number,
    terjemah: (v.translations?.[0]?.text ?? "").replace(/<sup[^>]*>.*?<\/sup>/g, "").replace(/<[^>]+>/g, ""),
    words: v.words.map((w) => ({
      id: w.id,
      position: w.position,
      text: w.text_uthmani,
      line: w.line_number,
      isEnd: w.char_type_name === "end",
      arti: w.translation?.text ?? "",
    })),
  };
}

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error("Gagal memuat data Al-Qur'an. Periksa koneksi internet Anda.");
  return (await r.json()) as T;
}

export async function fetchPage(page: number): Promise<QVerse[]> {
  const d = await getJson<{ verses: ApiVerse[] }>(`${API}/verses/by_page/${page}?${FIELDS}`);
  return d.verses.map(mapVerse);
}

export async function fetchRange(surah: number, from: number, to: number): Promise<QVerse[]> {
  const out: QVerse[] = [];
  const firstPage = Math.floor((from - 1) / 50) + 1;
  const lastPage = Math.floor((to - 1) / 50) + 1;
  for (let p = firstPage; p <= lastPage; p++) {
    const d = await getJson<{ verses: ApiVerse[] }>(`${API}/verses/by_chapter/${surah}?${FIELDS}&page=${p}`);
    out.push(...d.verses.map(mapVerse));
  }
  return out.filter((v) => v.ayah >= from && v.ayah <= to);
}

export async function fetchTafsir(surah: number): Promise<Record<number, string>> {
  const d = await getJson<{ data: { tafsir: { ayat: number; teks: string }[] } }>(`https://equran.id/api/v2/tafsir/${surah}`);
  const map: Record<number, string> = {};
  for (const t of d.data.tafsir) map[t.ayat] = t.teks;
  return map;
}

export interface TajweedSeg {
  text: string;
  rule: string | null;
}

/** Memecah teks tajwid berwarna per kata; null jika jumlah kata tidak cocok. */
export function tajweedWords(html: string, wordCount: number): TajweedSeg[][] | null {
  const body = html.replace(/<span class=end>.*?<\/span>/g, "").trim();
  const words: TajweedSeg[][] = [[]];
  let rule: string | null = null;
  const re = /<tajweed class=([a-z_]+)>|<\/tajweed>|([^<]+)/g;
  for (const m of body.matchAll(re)) {
    if (m[1]) rule = m[1];
    else if (m[0] === "</tajweed>") rule = null;
    else if (m[2]) {
      const parts = m[2].split(" ");
      parts.forEach((part, i) => {
        if (i > 0) words.push([]);
        if (part) words[words.length - 1]!.push({ text: part, rule });
      });
    }
  }
  const clean = words.filter((w) => w.length > 0);
  return clean.length === wordCount ? clean : null;
}

export const TAJWEED_COLORS: Record<string, { cls: string; label: string }> = {
  ghunnah: { cls: "text-khaisyum", label: "Ghunnah" },
  ikhafa: { cls: "text-khaisyum", label: "Ikhfa" },
  ikhafa_shafawi: { cls: "text-khaisyum", label: "Ikhfa Syafawi" },
  iqlab: { cls: "text-khaisyum", label: "Iqlab" },
  idgham_ghunnah: { cls: "text-halq", label: "Idgham Bighunnah" },
  idgham_shafawi: { cls: "text-halq", label: "Idgham Mimi" },
  idgham_wo_ghunnah: { cls: "text-halq", label: "Idgham Bilaghunnah" },
  qalaqah: { cls: "text-lisan", label: "Qalqalah" },
  madda_normal: { cls: "text-jauf", label: "Mad 2 harakat" },
  madda_permissible: { cls: "text-jauf", label: "Mad 2/4/6 harakat" },
  madda_necessary: { cls: "text-jauf", label: "Mad 6 harakat" },
  madda_obligatory: { cls: "text-jauf", label: "Mad 4–5 harakat" },
  laam_shamsiyah: { cls: "text-faint", label: "Lam Syamsiyah" },
  ham_wasl: { cls: "text-faint", label: "Hamzah Washal" },
  slnt: { cls: "text-faint", label: "Tidak dibaca" },
};
