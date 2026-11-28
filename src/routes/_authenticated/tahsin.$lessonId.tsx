import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { RecordCheck } from "@/components/record-check";
import { TargetText } from "@/components/target-text";
import { supabase } from "@/integrations/supabase/client";
import { logActivity } from "@/hooks/use-profile";
import { ayahAudioUrl, surahName } from "@/lib/quran";
import { GHUNNAH_RULES, LESSONS, SIFAT_KHUSUS, SIFAT_ROWS, basicDrills, groupOf, lessonById } from "@/lib/tahsin";
import { cn } from "@/lib/utils";
import { tahsinProgressQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/tahsin/$lessonId")({
  loader: ({ params }) => {
    if (!lessonById(params.lessonId)) throw notFound();
    return null;
  },
  head: () => ({ meta: [{ title: "Belajar Huruf — QIRA'A" }, { name: "description", content: "Belajar makhraj, sifat, dan latihan huruf." }] }),
  component: LessonPage,
  notFoundComponent: () => <p className="py-20 text-center text-sm text-muted-foreground">Materi tidak ditemukan. <Link to="/tahsin" className="font-semibold text-primary">Kembali ke peta materi</Link></p>,
  errorComponent: () => <p role="alert" className="py-20 text-center text-sm text-target">Materi gagal dimuat.</p>,
});

const STEPS = ["Anatomi & Makhraj", "Sifatul Huruf", "Kesalahan Umum", "Latihan & Koreksi AI"];

function LessonPage() {
  const { lessonId } = Route.useParams();
  return <LessonView key={lessonId} lessonId={lessonId} />;
}

function LessonView({ lessonId }: { lessonId: string }) {
  const lesson = lessonById(lessonId) ?? LESSONS[0]!;
  const g = groupOf(lesson.group);
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const [pick, setPick] = useState<{ text: string; key?: string }>(() => {
    const v = lesson.verses[0];
    return v ? { text: v.text, key: v.ref } : { text: lesson.words[0]?.text ?? "" };
  });
  const { data } = useQuery(tahsinProgressQuery);
  const progress = data?.find((p) => p.lesson_id === lesson.id);
  const idx = LESSONS.findIndex((l) => l.id === lesson.id);
  const next = LESSONS[idx + 1];

  const save = useMutation({
    mutationFn: async (v: { score?: number; mastered?: boolean }) => {
      const best = v.score === undefined ? (progress?.best_ai_score ?? null) : Math.max(progress?.best_ai_score ?? 0, v.score);
      const { error } = await supabase.from("user_tahsin_progress").upsert({
        lesson_id: lesson.id,
        status: v.mastered || progress?.status === "mastered" ? "mastered" : "in_progress",
        best_ai_score: best,
        attempts_count: (progress?.attempts_count ?? 0) + (v.score === undefined ? 0 : 1),
        updated_at: new Date().toISOString(),
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: async (_d, v) => {
      await qc.invalidateQueries({ queryKey: ["tahsin-progress"] });
      await qc.invalidateQueries({ queryKey: ["dashboard"] });
      if (v.mastered) toast.success(`${lesson.name} ditandai lancar.`);
    },
    onError: () => toast.error("Progres gagal disimpan."),
  });

  const pickCls = (active: boolean) => cn("rounded-2xl border-2 bg-card p-3 text-center transition-colors", active ? g.border : "border-border hover:border-dash");

  return (
    <TooltipProvider delayDuration={100}>
      <Link to="/tahsin" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Peta materi</Link>

      <header className={`grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl ${g.bg} p-4 text-on-color sm:p-5`}>
        <span className="arabic grid size-16 place-items-center rounded-2xl bg-on-color/20 text-4xl leading-none sm:size-20 sm:text-5xl" lang="ar">{lesson.letter}</span>
        <div className="min-w-0">
          <p className="text-xs font-semibold opacity-90">{g.name} · {lesson.sub}</p>
          <h1 className="truncate text-2xl font-extrabold tracking-tight sm:text-3xl">{lesson.name}</h1>
          {progress?.status === "mastered" ? <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-on-color/20 px-2 py-0.5 text-xs font-semibold"><Check className="size-3" /> Lancar</span> : null}
        </div>
      </header>

      <div className="mt-4 grid grid-cols-4 gap-1.5" role="tablist" aria-label="Langkah belajar">
        {STEPS.map((s, i) => (
          <button key={s} role="tab" aria-selected={step === i} onClick={() => setStep(i)} className={cn("rounded-xl px-2 py-2 text-left text-xs font-semibold transition-colors sm:px-3", step === i ? `${g.soft} ${g.text}` : "bg-muted text-muted-foreground")}>
            <span className="block text-[10px] opacity-70">Langkah {i + 1}</span>
            <span className="block truncate">{s}</span>
          </button>
        ))}
      </div>

      <div className="mt-4" role="tabpanel">
        {step === 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
              {lesson.image ? (
                <img src={lesson.image} alt={`Penampang mulut: tempat keluar huruf ${lesson.name}`} width={640} height={640} className="mx-auto aspect-square w-full max-w-sm rounded-xl object-contain" />
              ) : (
                <ul className="grid gap-2">
                  {GHUNNAH_RULES.map((r) => (
                    <li key={r.title} className={`rounded-xl ${g.soft} p-3`}>
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0"><p className={`text-sm font-bold ${g.text}`}>{r.title}</p><p className="text-[11px] text-muted-foreground">{r.group}</p></div>
                        <TargetText text={r.example} pattern={lesson.target} className="shrink-0 text-2xl" />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{r.desc}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="grid content-start gap-4">
              <div className={`rounded-2xl ${g.soft} p-5`}>
                <p className={`text-xs font-bold uppercase tracking-wide ${g.text}`}>Tempat keluar (makhraj)</p>
                <p className="mt-2 text-base font-medium leading-relaxed">{lesson.makhraj}</p>
              </div>
              {lesson.cara ? (
                <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Cara mengucapkan</p>
                  <p className="mt-2 text-sm leading-relaxed">{lesson.cara}</p>
                </div>
              ) : null}
              {lesson.verses[0] ? (
                <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Dengarkan qari membaca ayat contoh</p>
                  <TargetText text={lesson.verses[0].text} pattern={lesson.target} className="mt-2 block text-3xl" />
                  <Button variant="outline" size="sm" className="mt-3 rounded-full" onClick={() => { const v = lesson.verses[0]; if (v) void new Audio(ayahAudioUrl(v.ref)).play(); }}><Volume2 /> Putar audio qari</Button>
                </div>
              ) : null}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
            {lesson.sifat ? (
              <>
                <p className="text-sm text-muted-foreground">Kotak berwarna = sifat yang dimiliki huruf {lesson.name}. Ketuk kotak untuk melihat penjelasannya.</p>
                <div className="mt-4 grid gap-3">
                  {SIFAT_ROWS.map((row) => (
                    <div key={row.key} className="grid items-center gap-2 sm:grid-cols-[120px_minmax(0,1fr)]">
                      <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{row.label}</p>
                      <div className="flex flex-wrap gap-2">
                        {row.options.map((o) => {
                          const active = lesson.sifat?.[row.key] === o.name;
                          return (
                            <Tooltip key={o.name}>
                              <TooltipTrigger asChild>
                                <button className={cn("flex min-w-28 flex-1 items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2.5 text-sm font-semibold", active ? `${g.bg} ${g.border} text-on-color` : "border-dashed border-dash text-faint")}>
                                  {active ? <Check className="size-4" /> : null} {o.name}
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>{o.desc}</TooltipContent>
                            </Tooltip>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                {lesson.sifat.khusus.length > 0 && (
                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Sifat khusus</p>
                    {lesson.sifat.khusus.map((k) => (
                      <Tooltip key={k}>
                        <TooltipTrigger asChild><button className="rounded-full border border-badge-border bg-badge px-3 py-1 text-sm font-semibold text-badge-foreground">{k}</button></TooltipTrigger>
                        <TooltipContent>{SIFAT_KHUSUS[k] ?? k}</TooltipContent>
                      </Tooltip>
                    ))}
                  </div>
                )}
              </>
            ) : lesson.id === "ghunnah" ? (
              <div>
                <span className="rounded-full border border-badge-border bg-badge px-3 py-1 text-sm font-semibold text-badge-foreground">Ghunnah · Dengung dari hidung</span>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Ghunnah adalah sifat, bukan huruf. Ia melekat pada nun dan mim, dan paling jelas terdengar saat keduanya bertasydid atau saat berlaku hukum idgham bighunnah, iqlab, dan ikhfa.</p>
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">Huruf mad tidak memiliki matriks sifat tersendiri di modul. Yang perlu dijaga adalah panjangnya: 2 harakat, dengan bentuk mulut yang tetap dari awal sampai akhir. {lesson.cara}</p>
            )}
          </div>
        )}

        {step === 2 && (
          <ol className="grid gap-3">
            {lesson.errors.length === 0 && <li className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground shadow-card">Kesalahan paling umum pada ghunnah: dengung terlalu singkat, dengung keluar dari mulut bukan dari hidung, dan ikhfa yang dibaca jelas seperti izhar.</li>}
            {lesson.errors.map((e, i) => (
              <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl border border-border bg-card p-4 shadow-card">
                <span className={`grid size-8 place-items-center rounded-full ${g.bg} text-sm font-bold text-on-color`}>{i + 1}</span>
                <p className="text-sm leading-relaxed">{e}</p>
              </li>
            ))}
            {lesson.words[0] ? (
              <li className={`rounded-2xl ${g.soft} p-4`}>
                <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Bandingkan dengan bacaan qari</p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {lesson.verses.slice(0, 2).map((v) => (
                    <button key={v.ref} onClick={() => void new Audio(ayahAudioUrl(v.ref)).play()} className="flex items-center gap-2 rounded-xl bg-card px-3 py-2 shadow-card">
                      <Volume2 className="size-4 text-muted-foreground" /><TargetText text={v.text} pattern={lesson.target} className="text-2xl" />
                    </button>
                  ))}
                </div>
              </li>
            ) : null}
          </ol>
        )}

        {step === 3 && (
          <div className="bg-grid-paper grid gap-5 rounded-2xl border border-border p-4 sm:p-5">
            <section>
              <h2 className="text-sm font-bold">Latihan membaca dasar <span className="font-normal text-muted-foreground">· baca dari kanan ←</span></h2>
              <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-4" dir="rtl">
                {basicDrills(lesson).map((d) => (
                  <div key={d} className="rounded-2xl border border-border bg-card p-3 text-center shadow-card"><TargetText text={d} pattern={lesson.id.endsWith("mad") || lesson.id === "ghunnah" ? lesson.target : `[${lesson.letter}أإ][\u064B-\u0652]*`} className="text-3xl" /></div>
                ))}
              </div>
            </section>
            <section>
              <h2 className="text-sm font-bold">Latihan kata <span className="font-normal text-muted-foreground">· huruf merah = {lesson.name} · ketuk untuk dilatih</span></h2>
              <div className="mt-2 grid grid-cols-3 gap-3" dir="rtl">
                {lesson.words.map((w) => (
                  <button key={w.text + w.ref} onClick={() => setPick({ text: w.text })} className={pickCls(pick.text === w.text)}><TargetText text={w.text} pattern={lesson.target} className="text-2xl sm:text-3xl" /></button>
                ))}
              </div>
            </section>
            <section>
              <h2 className="text-sm font-bold">Latihan ayat</h2>
              <div className="mt-2 grid gap-3">
                {lesson.verses.map((v) => (
                  <button key={v.ref} onClick={() => setPick({ text: v.text, key: v.ref })} className={cn(pickCls(pick.key === v.ref), "grid gap-1 text-right")}>
                    <span className="justify-self-start rounded-full border border-badge-border bg-badge px-2.5 py-0.5 text-xs font-semibold text-badge-foreground">{v.surah ?? surahName(Number(v.ref.split(":")[0]))}: {v.ayah}</span>
                    <TargetText text={v.text} pattern={lesson.target} className="text-2xl sm:text-3xl" />
                  </button>
                ))}
              </div>
            </section>
            <section>
              <h2 className="text-sm font-bold">Rekam bacaan Anda</h2>
              <p className="mb-2 text-xs text-muted-foreground">Sedang dilatih: <TargetText text={pick.text} pattern={lesson.target} className="text-xl text-foreground" /></p>
              <RecordCheck
                expected={pick.text}
                qariKey={pick.key}
                onChecked={(score, duration) => {
                  save.mutate({ score });
                  void logActivity("tahsin", { duration, score, lesson: lesson.id, ayah: pick.key ? 1 : 0 });
                }}
              />
            </section>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button onClick={() => save.mutate({ mastered: true })} disabled={save.isPending || progress?.status === "mastered"} className="rounded-full">
                <Check /> {progress?.status === "mastered" ? "Sudah Lancar" : "Tandai Lancar"}
              </Button>
              {next ? <Button asChild variant="outline" className="rounded-full"><Link to="/tahsin/$lessonId" params={{ lessonId: next.id }}>Lanjut: {next.name} <ArrowRight /></Link></Button> : null}
            </div>
          </div>
        )}
      </div>

      {step < 3 && (
        <div className="mt-5 flex justify-end"><Button onClick={() => setStep(step + 1)} className="rounded-full">Langkah berikutnya <ArrowRight /></Button></div>
      )}
    </TooltipProvider>
  );
}
