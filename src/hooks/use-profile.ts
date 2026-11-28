import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { computeStatus, trialDaysLeft, type MembershipStatus } from "@/lib/membership";

export const profileQuery = {
  queryKey: ["profile"] as const,
  queryFn: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) throw new Error("Belum masuk");
    const { data, error } = await supabase.from("profiles").select("*").eq("id", u.user.id).single();
    if (error) throw error;
    return { ...data, email: u.user.email ?? "" };
  },
};

export function useProfile() {
  const q = useQuery({ ...profileQuery, refetchInterval: 60_000 });
  const status: MembershipStatus | null = q.data ? computeStatus(q.data) : null;
  const daysLeft = q.data ? trialDaysLeft(q.data) : 0;
  return { profile: q.data, status, daysLeft, isLoading: q.isLoading, error: q.error };
}

export async function logActivity(type: "tahsin" | "mushaf" | "tahfidz" | "video", opts: { duration?: number; score?: number; ayah?: number; lesson?: string } = {}) {
  const args: { _type: string; _duration?: number; _score?: number; _ayah?: number; _lesson?: string } = { _type: type };
  if (opts.duration !== undefined) args._duration = Math.round(opts.duration);
  if (opts.score !== undefined) args._score = Math.round(opts.score);
  if (opts.ayah !== undefined) args._ayah = opts.ayah;
  if (opts.lesson !== undefined) args._lesson = opts.lesson;
  const { error } = await supabase.rpc("log_activity", args);
  if (error) console.error(error.message);
}
