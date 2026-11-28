import { createServerFn } from "@tanstack/react-start";
import { GatewayError, transcribeAudio } from "@lovable.dev/ai-gateway";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { scoreRecitation, type WordResult } from "./recitation";

export interface CheckResult {
  ok: boolean;
  error?: string;
  transcript: string;
  score: number;
  words: WordResult[];
}

const MAX_BYTES = 6 * 1024 * 1024;

export const checkRecitation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => {
    if (!(d instanceof FormData)) throw new Error("Data tidak valid");
    const file = d.get("audio");
    const expected = d.get("expected");
    if (!(file instanceof Blob) || file.size === 0) throw new Error("Rekaman kosong");
    if (file.size > MAX_BYTES) throw new Error("Rekaman terlalu panjang");
    if (typeof expected !== "string" || expected.length === 0 || expected.length > 3000) throw new Error("Teks tidak valid");
    return { file, expected };
  })
  .handler(async ({ data, context }): Promise<CheckResult> => {
    const fail = (error: string): CheckResult => ({ ok: false, error, transcript: "", score: 0, words: [] });
    const { data: allowed } = await context.supabase.rpc("has_access");
    if (!allowed) return fail("Akses terkunci. Aktifkan Membership Pro untuk melanjutkan.");
    try {
      const name = data.file.type.includes("mp4") ? "bacaan.mp4" : data.file.type.includes("ogg") ? "bacaan.ogg" : "bacaan.webm";
      const res = await transcribeAudio({
        model: "openai/gpt-transcribe",
        file: new File([data.file], name, { type: data.file.type || "audio/webm" }),
        language: "ar",
        response_format: "json",
      });
      const transcript = typeof res === "string" ? res : res.text;
      const r = scoreRecitation(data.expected, transcript);
      return { ok: true, transcript, score: r.score, words: r.words };
    } catch (e) {
      if (e instanceof GatewayError) {
        console.error("recitation gateway error", e.code, e.httpStatus);
        if (e.httpStatus === 402) return fail("Kredit AI habis. Tambah kredit untuk memakai koreksi bacaan.");
        if (e.httpStatus === 429) return fail("Terlalu banyak permintaan. Coba lagi sebentar lagi.");
        return fail("Koreksi AI sedang tidak tersedia. Coba lagi nanti.");
      }
      throw e;
    }
  });
