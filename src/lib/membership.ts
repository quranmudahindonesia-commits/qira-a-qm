export const TRIAL_DAYS = 3;

export type MembershipStatus = "trial_active" | "trial_expired" | "pro_active";

export interface MembershipDates {
  trial_ends_at: string;
  pro_ends_at: string | null;
}

export function computeStatus(p: MembershipDates, now: Date = new Date()): MembershipStatus {
  if (p.pro_ends_at && new Date(p.pro_ends_at).getTime() > now.getTime()) return "pro_active";
  if (new Date(p.trial_ends_at).getTime() > now.getTime()) return "trial_active";
  return "trial_expired";
}

/** Sisa hari trial, dibulatkan ke atas; 0 jika sudah berakhir. */
export function trialDaysLeft(p: MembershipDates, now: Date = new Date()): number {
  const ms = new Date(p.trial_ends_at).getTime() - now.getTime();
  return ms <= 0 ? 0 : Math.ceil(ms / 86_400_000);
}

/** Fitur belajar & dashboard: trial aktif atau Pro. */
export function canLearn(s: MembershipStatus): boolean {
  return s !== "trial_expired";
}

/** Kelas video: hanya Pro. */
export function canWatchVideo(s: MembershipStatus): boolean {
  return s === "pro_active";
}
