import { describe, expect, it } from "vitest";
import { TRIAL_DAYS, canLearn, canWatchVideo, computeStatus, trialDaysLeft } from "@/lib/membership";
import { nextReviewDate } from "@/lib/srs";
import { scoreRecitation } from "@/lib/recitation";

const now = new Date("2026-11-28T12:00:00Z");
const iso = (h: number) => new Date(now.getTime() + h * 3_600_000).toISOString();

describe("membership", () => {
  it("masa trial 3 hari", () => {
    expect(TRIAL_DAYS).toBe(3);
  });
  it("trial aktif selama belum lewat batas, lalu terkunci", () => {
    expect(computeStatus({ trial_ends_at: iso(72), pro_ends_at: null }, now)).toBe("trial_active");
    expect(trialDaysLeft({ trial_ends_at: iso(72), pro_ends_at: null }, now)).toBe(3);
    expect(computeStatus({ trial_ends_at: iso(-1), pro_ends_at: null }, now)).toBe("trial_expired");
    expect(trialDaysLeft({ trial_ends_at: iso(-1), pro_ends_at: null }, now)).toBe(0);
  });
  it("Pro aktif membuka kembali akses setelah trial berakhir, dan berakhir saat masa Pro habis", () => {
    expect(computeStatus({ trial_ends_at: iso(-100), pro_ends_at: iso(24) }, now)).toBe("pro_active");
    expect(computeStatus({ trial_ends_at: iso(-100), pro_ends_at: iso(-1) }, now)).toBe("trial_expired");
  });
  it("trial bisa belajar tapi kelas video hanya untuk Pro", () => {
    expect(canLearn("trial_active")).toBe(true);
    expect(canLearn("trial_expired")).toBe(false);
    expect(canWatchVideo("trial_active")).toBe(false);
    expect(canWatchVideo("trial_expired")).toBe(false);
    expect(canWatchVideo("pro_active")).toBe(true);
  });
});

describe("jadwal muraja'ah", () => {
  const d = new Date(2026, 10, 28);
  it("H+1, H+3, H+7", () => {
    expect(nextReviewDate(1, d)).toBe("2026-11-29");
    expect(nextReviewDate(2, d)).toBe("2026-12-01");
    expect(nextReviewDate(3, d)).toBe("2026-12-05");
    expect(nextReviewDate(9, d)).toBe("2026-12-05");
  });
});

describe("penilaian bacaan", () => {
  const ayat = "قُلْ هُوَ ٱللَّهُ أَحَدٌ";
  it("bacaan lengkap bernilai 100 walau tanpa harakat", () => {
    const r = scoreRecitation(ayat, "قل هو الله أحد");
    expect(r.score).toBe(100);
    expect(r.words.every((w) => w.ok)).toBe(true);
  });
  it("kata yang terlewat ditandai", () => {
    const r = scoreRecitation(ayat, "قل الله أحد");
    expect(r.score).toBe(75);
    expect(r.words.map((w) => w.ok)).toEqual([true, false, true, true]);
  });
  it("alif khanjariyah Utsmani disamakan dengan ejaan biasa", () => {
    expect(scoreRecitation("ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ", "الرحمان الرحيم").score).toBe(100);
  });
});
