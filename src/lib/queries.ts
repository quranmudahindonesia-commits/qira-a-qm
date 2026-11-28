import { supabase } from "@/integrations/supabase/client";

export const tahsinProgressQuery = {
  queryKey: ["tahsin-progress"] as const,
  queryFn: async () => {
    const { data, error } = await supabase.from("user_tahsin_progress").select("*");
    if (error) throw error;
    return data;
  },
};

export const bookmarksQuery = {
  queryKey: ["bookmarks"] as const,
  queryFn: async () => {
    const { data, error } = await supabase.from("mushaf_bookmarks").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
};

export const hafalanQuery = {
  queryKey: ["hafalan"] as const,
  queryFn: async () => {
    const { data, error } = await supabase.from("user_hafalan_progress").select("*").order("next_review_at", { ascending: true });
    if (error) throw error;
    return data;
  },
};
