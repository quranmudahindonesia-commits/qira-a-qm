/** Jadwal muraja'ah: H+1, H+3, H+7, lalu tiap 7 hari. */
export const REVIEW_INTERVALS = [1, 3, 7] as const;

export function reviewIntervalDays(masteryLevel: number): number {
  const i = Math.min(Math.max(masteryLevel, 1), REVIEW_INTERVALS.length) - 1;
  return REVIEW_INTERVALS[i] ?? 7;
}

export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Setelah setoran/ulang ke-N (masteryLevel baru), kapan harus diulang lagi. */
export function nextReviewDate(newMasteryLevel: number, from: Date = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  d.setDate(d.getDate() + reviewIntervalDays(newMasteryLevel));
  return toDateKey(d);
}
