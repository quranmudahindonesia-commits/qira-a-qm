// Pembanding bacaan: teks Utsmani yang diharapkan vs hasil transkripsi suara.
const MARKS = /[\u064B-\u065F\u06D6-\u06ED\u0640\u200C-\u200F]/g;

export function normalizeArabic(input: string): string {
  return input
    .replace(/\u0649\u0670/g, "\u0649") // ىٰ → ى
    .replace(/\u0648\u0670/g, "\u0627") // وٰ → ا (الصلوٰة)
    .replace(/\u0670/g, "\u0627") // alif khanjariyah → ا
    .replace(/\u0627\u06DF/g, "\u0627")
    .replace(MARKS, "")
    .replace(/[\u0671\u0622\u0623\u0625]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .replace(/\u0624/g, "\u0648")
    .replace(/\u0626/g, "\u064A")
    .replace(/\u0621/g, "")
    .replace(/[^\u0621-\u064A\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  const prev: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let last = prev[0] ?? 0;
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j] ?? 0;
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      prev[j] = Math.min((prev[j] ?? 0) + 1, (prev[j - 1] ?? 0) + 1, last + cost);
      last = tmp;
    }
  }
  return prev[b.length] ?? 0;
}

export function similarity(a: string, b: string): number {
  if (!a.length && !b.length) return 1;
  const max = Math.max(a.length, b.length);
  return 1 - levenshtein(a, b) / max;
}

export interface WordResult {
  text: string;
  /** 0..1 kemiripan dengan yang terdengar */
  match: number;
  ok: boolean;
}

export interface RecitationResult {
  score: number;
  words: WordResult[];
}

const OK_THRESHOLD = 0.75;

/** Menyelaraskan kata yang diharapkan dengan yang terdengar, berurutan. */
export function scoreRecitation(expected: string, heard: string): RecitationResult {
  const original = expected.split(/\s+/).filter((w) => normalizeArabic(w).length > 0);
  const exp = original.map(normalizeArabic);
  const got = normalizeArabic(heard).split(" ").filter(Boolean);
  const n = exp.length;
  const m = got.length;
  if (n === 0) return { score: 0, words: [] };
  // dp[i][j] = total kemiripan terbaik untuk exp[i..] dan got[j..]
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  const sim = (i: number, j: number) => similarity(exp[i] ?? "", got[j] ?? "");
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      const s = sim(i, j);
      const take = (s >= 0.5 ? s : 0) + (dp[i + 1]?.[j + 1] ?? 0);
      dp[i]![j] = Math.max(take, dp[i + 1]?.[j] ?? 0, dp[i]?.[j + 1] ?? 0);
    }
  }
  const matches = new Array<number>(n).fill(0);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    const s = sim(i, j);
    const take = (s >= 0.5 ? s : 0) + (dp[i + 1]?.[j + 1] ?? 0);
    if (s >= 0.5 && take >= (dp[i + 1]?.[j] ?? 0) && take >= (dp[i]?.[j + 1] ?? 0)) {
      matches[i] = s;
      i++;
      j++;
    } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) {
      i++;
    } else {
      j++;
    }
  }
  const words = original.map((text, k) => {
    const match = matches[k] ?? 0;
    return { text, match, ok: match >= OK_THRESHOLD };
  });
  const total = matches.reduce((a, b) => a + b, 0);
  return { score: Math.round((total / n) * 100), words };
}
