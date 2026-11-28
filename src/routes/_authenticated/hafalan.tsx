import { useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarClock, Check, Eye, Mic, Pause, Play, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/brand";
import { RecordCheck } from "@/components/record-check";
import { supabase } from "@/integrations/supabase/client";
import { logActivity } from "@/hooks/use-profile";
import { useAyahPlayer } from "@/hooks/use-ayah-player";
import { hafalanQuery } from "@/lib/queries";
import { SURAHS, fetchRange, surahName, type QVerse } from "@/lib/quran";
import { nextReviewDate, toDateKey } from "@/lib/srs";
import { cn } from "@/lib/utils";

const MAX_AYAT = 15;

export const Route = createFileRoute("/_authenticated/hafalan")({
  validateSearch: (s: Record<string, unknown>): { surah: number; from: number; to: number } => {
    const n = (k: string, d: number) => {
      const v = Math.round(Number(s[k]));
      return Number.isFinite(v) && v >= 1 ? v : d;
    };
    const surah = Math.min(114, n("surah", 112));
    const max = SURAHS.find((x) => x.id === surah)?.ayat ?? 1;
    const from = Math.min(max, n("from", 1));
    const to = Math.min(max, from + MAX_AYAT - 1, Math.max(from, n("to", Math.min(max, from + 3))));
    return { surah, from, to };
  },
  head: () => ({ meta: [{ title: "Hafalan — QIRA'A" }, { name: "description", content: "Mode hafalan dan jadwal muraja'ah." }] }),
  component: Hafalan,
});

type Mode = "tampil" | "pertama" | "separuh" | "penuh";
const MODES: { id: Mode; label: string }[] = [
  { id: "tampil", label: "Tampilkan semua" },
  { id: "pertama", label: "Kata pertama saja" },
  { id: "separuh", label: "Blur 50% kata" },
  { id: "penuh", label: "Sembunyikan penuh" },
];

interface Question {
  word: string;
  answer: string;
  options: string[];
}

function buildQuiz(verses: QVerse[]): Question[] {
  const seen = new Set<string>();
  const pool = verses.flatMap((v) => v.words).filter((w) => {
    const arti = w.arti.trim().toLowerCase();
    if (w.isEnd || !arti || seen.has(arti)) return false;
    seen.add(arti);
    return true;
  });
  if (pool.length < 4) return [];
  const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);
  return shuffle(pool).slice(0, 5).map((w) => ({
    word: w.text,
    answer: w.arti,
    options: shuffle([w.arti, ...shuffle(pool.filter((p) => p.id !== w.id)).slice(0, 3).map((p) => p.arti)]),
  }));
}

function Hafalan() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const qc = useQueryClient();
  const player = useAyahPlayer();
  const started = useRef(Date.now());
  const [mode, setMode] = useState<Mode>("pertama");
  const [peek, setPeek] = useState<Set<string>>(new Set());
  const [setor, setSetor] = useState<string | null>(null);
  const [repeat, setRepeat] = useState(3);
  const [quiz, setQuiz] = useState<Question[] | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});

  const surah = SURAHS.find((s) => s.id === search.surah) ?? SURAHS[0]!;
  const { data: verses, isLoading, error } = useQuery({ queryKey: ["hafalan-verses", search.surah, search.from, search.to], queryFn: () => fetchRange(search.surah, search.from, search.to), staleTime: Infinity });
  const { data: progress } = useQuery(hafalanQuery);
  const today = toDateKey(new Date());
  const due = (progress ?? []).filter((p) => p.next_review_at && p.next_review_at <= today);
  const upcoming = (progress ?? []).filter((p) => p.next_review_at && p.next_review_at > today).slice(0, 5);
  const current = progress?.find((p) => p.surah_id === search.surah && p.ayah_start === search.from && p.ayah_end === search.to);
  const keys = useMemo(() => (verses ?? []).map((v) => v.key), [verses]);

  const set = (v: Partial<typeof search>) => {
    player.stop();
    setPeek(new Set());
    setSetor(null);
    setQuiz(null);
    started.current = Date.now();
    void navigate({ search: { ...search, ...v } });
  };

  const mark = useMutation({
    mutationFn: async () => {
      const level = (current?.mastery_level ?? 0) + 1;
      const { error: e } = await supabase.from("user_hafalan_progress").upsert(
        { surah_id: search.surah, ayah_start: search.from, ayah_end: search.to, mastery_level: level, next_review_at: nextReviewDate(level), last_reviewed_at: new Date().toISOString() },
        { onConflict: "user_id,surah_id,ayah_start,ayah_end" },
      );
      if (e) throw new Error(e.message);
      await logActivity("tahfidz", { duration: Math.min((Date.now() - started.current) / 1000, 3600), ayah: search.to - search.from + 1 });
      return level;
    },
    onSuccess: async (level) => {
      await qc.invalidateQueries({ queryKey: ["hafalan"] });
      await qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success(`Tersimpan. Diulang lagi pada ${new Date(nextReviewDate(level)).toLocaleDateString("id-ID", { day: "numeric", month: "long" })}.`);
      started.current = Date.now();
    },
    onError: () => toast.error("Gagal menyimpan hafalan."),
  });

  const hidden = (v: QVerse, i: number) => {
    if (mode === "tampil" || peek.has(v.key)) return false;
    if (mode === "pertama") return i > 0;
    if (mode === "separuh") return i % 2 === 1;
    return true;
  };
  const sel = "h-10 rounded-xl border border-input bg-card px-3 text-sm";
  const quizScore = quiz ? quiz.filter((q, i) => answers[i] === q.answer).length : 0;
  const quizDone = quiz ? Object.keys(answers).length === quiz.length : false;

  return (
    <div>
      <PageTitle title="Hafalan" desc="Pilih target, sembunyikan ayat bertahap, setor suara, lalu ikuti jadwal muraja'ah." />

      {(due.length > 0 || upcoming.length > 0) && (
        <section className="mb-5 rounded-2xl border border-border bg-card p-4 shadow-card">
          <h2 className="flex items-center gap-2 text-sm font-bold"><CalendarClock className="size-4" /> Jadwal muraja'ah</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {[...due, ...upcoming].map((p) => {
              const isDue = !!p.next_review_at && p.next_review_at <= today;
              return (
                <li key={p.id} className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl p-3", isDue ? "bg-badge" : "bg-muted")}>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{surahName(p.surah_id)} {p.ayah_start}–{p.ayah_end}</span>
                    <span className="block text-xs text-muted-foreground">{isDue ? "Ulang hari ini" : `Ulang ${new Date(p.next_review_at ?? today).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}`} · setoran ke-{p.mastery_level}</span>
                  </span>
                  <Button asChild size="sm" variant={isDue ? "default" : "outline"} className="rounded-full"><Link to="/hafalan" search={{ surah: p.surah_id, from: p.ayah_start, to: p.ayah_end }}>Ulang</Link></Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mb-4 grid gap-3 rounded-2xl border border-border bg-card p-4 shadow-card">
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-xs font-semibold text-muted-foreground">Surah
            <select className={sel} value={search.surah} onChange={(e) => set({ surah: Number(e.target.value), from: 1, to: 4 })}>{SURAHS.map((s) => <option key={s.id} value={s.id}>{s.id}. {s.name}</option>)}</select>
          </label>
          <label className="grid gap-1 text-xs font-semibold text-muted-foreground">Dari ayat
            <input type="number" min={1} max={surah.ayat} className={cn(sel, "w-24")} value={search.from} onChange={(e) => set({ from: Number(e.target.value) || 1, to: Math.max(Number(e.target.value) || 1, search.to) })} />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-muted-foreground">Sampai ayat
            <input type="number" min={search.from} max={surah.ayat} className={cn(sel, "w-24")} value={search.to} onChange={(e) => set({ to: Number(e.target.value) || search.from })} />
          </label>
          <p className="pb-2.5 text-xs text-muted-foreground">{surah.name} · {surah.ayat} ayat · maks. {MAX_AYAT} ayat per sesi</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Mode sembunyikan">
            {MODES.map((m) => <button key={m.id} aria-pressed={mode === m.id} onClick={() => { setMode(m.id); setPeek(new Set()); }} className={cn("rounded-full px-3 py-1.5 text-xs font-semibold", mode === m.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{m.label}</button>)}
          </div>
          <span className="ml-auto flex items-center gap-2">
            <select aria-label="Jumlah pengulangan" className="h-9 rounded-xl border border-input bg-card px-2 text-sm" value={repeat} onChange={(e) => setRepeat(Number(e.target.value))}>{[1, 3, 5, 10].map((n) => <option key={n} value={n}>Ulang {n}×</option>)}</select>
            <Button variant="outline" className="rounded-full" disabled={!keys.length} onClick={() => (player.playing ? player.stop() : player.play(keys, { repeat }))}>{player.playing ? <><Pause /> Hentikan</> : <><Play /> Dengarkan</>}</Button>
          </span>
        </div>
      </section>

      {isLoading && <p className="py-10 text-center text-sm text-muted-foreground">Memuat ayat…</p>}
      {error && <p role="alert" className="py-10 text-center text-sm text-target">Ayat gagal dimuat. Periksa koneksi internet Anda.</p>}

      <ol className="grid gap-3">
        {(verses ?? []).map((v) => (
          <li key={v.key} className={cn("rounded-2xl border bg-card p-4 shadow-card", player.current === v.key ? "border-gold" : "border-border")}>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full border border-badge-border bg-badge px-2.5 py-0.5 text-xs font-semibold text-badge-foreground">Ayat {v.ayah}</span>
              <span className="flex gap-1.5">
                <Button size="sm" variant="ghost" onClick={() => player.play([v.key], { repeat })} aria-label={`Putar ayat ${v.ayah}`}><Play /></Button>
                <Button size="sm" variant="ghost" onClick={() => setPeek((s) => { const n = new Set(s); if (n.has(v.key)) n.delete(v.key); else n.add(v.key); return n; })}><Eye /> {peek.has(v.key) ? "Tutup" : "Intip"}</Button>
                <Button size="sm" variant={setor === v.key ? "default" : "outline"} className="rounded-full" onClick={() => setSetor(setor === v.key ? null : v.key)}><Mic /> Setor</Button>
              </span>
            </div>
            <p className="mushaf-text mt-3 text-3xl leading-[2.2]" lang="ar">
              {v.words.filter((w) => !w.isEnd).map((w, i) => (
                <span key={w.id} className={cn("mx-0.5 inline-block rounded-md transition", hidden(v, i) && (mode === "separuh" ? "select-none blur-[7px]" : "select-none bg-muted text-transparent"))}>{w.text}</span>
              ))}
            </p>
            {(mode === "tampil" || peek.has(v.key)) && <p className="mt-2 text-sm text-muted-foreground">{v.terjemah}</p>}
            {setor === v.key && (
              <div className="mt-3">
                <p className="mb-2 text-xs text-muted-foreground">Lafalkan ayat ini tanpa melihat teks. Kata yang terlewat akan ditandai merah.</p>
                <RecordCheck expected={v.text} qariKey={v.key} onChecked={(score, duration) => void logActivity("tahfidz", { duration, score, ayah: 1 })} />
              </div>
            )}
          </li>
        ))}
      </ol>

      {verses && verses.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button onClick={() => mark.mutate()} disabled={mark.isPending} className="rounded-full"><Check /> {current ? "Tandai sudah diulang" : "Tandai sudah hafal"}</Button>
          <Button variant="outline" className="rounded-full" onClick={() => { setAnswers({}); setQuiz(buildQuiz(verses)); }}><Sparkles /> Kuis pemahaman</Button>
          {current?.next_review_at && <span className="text-xs text-muted-foreground">Jadwal ulang berikutnya: {new Date(current.next_review_at).toLocaleDateString("id-ID", { day: "numeric", month: "long" })}</span>}
        </div>
      )}

      {quiz && (
        <section className="mt-5 rounded-2xl border border-border bg-card p-5 shadow-card" data-testid="quiz">
          <h2 className="font-bold">Kuis pemahaman: arti kata</h2>
          {quiz.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Ayat yang dipilih terlalu pendek untuk dibuat kuis. Tambah rentang ayat.</p> : (
            <ol className="mt-4 grid gap-5">
              {quiz.map((q, i) => (
                <li key={i}>
                  <p className="text-sm text-muted-foreground">{i + 1}. Apa arti kata <span className="mushaf-text text-2xl text-foreground" lang="ar">{q.word}</span> ?</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {q.options.map((o) => {
                      const chosen = answers[i];
                      const state = !chosen ? "" : o === q.answer ? "border-halq bg-halq-soft" : chosen === o ? "border-target bg-khaisyum-soft" : "opacity-60";
                      return <button key={o} disabled={!!chosen} onClick={() => setAnswers((a) => ({ ...a, [i]: o }))} className={cn("rounded-xl border-2 border-border px-3 py-2 text-left text-sm font-medium", state)}>{o}</button>;
                    })}
                  </div>
                </li>
              ))}
            </ol>
          )}
          {quizDone && quiz.length > 0 && <p className="mt-5 rounded-xl bg-secondary px-4 py-3 text-sm font-semibold text-secondary-foreground">Skor Anda: {quizScore} dari {quiz.length}</p>}
        </section>
      )}
    </div>
  );
}
