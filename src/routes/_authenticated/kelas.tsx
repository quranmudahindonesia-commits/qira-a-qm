import { useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, CheckCircle2, Crown, Lock, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { logActivity, useProfile } from "@/hooks/use-profile";
import { canWatchVideo } from "@/lib/membership";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/kelas")({
  head: () => ({ meta: [{ title: "Kelas Video — QIRA'A" }, { name: "description", content: "Kelas video tutorial khusus Member Pro." }] }),
  component: Kelas,
});

const SPEEDS = [0.75, 1, 1.25, 1.5];

interface Chapter {
  t: number;
  title: string;
}

function Kelas() {
  const { status } = useProfile();
  const pro = status ? canWatchVideo(status) : false;
  const qc = useQueryClient();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [speed, setSpeed] = useState(1);

  const { data } = useQuery({
    queryKey: ["kelas"],
    queryFn: async () => {
      const [c, l, p] = await Promise.all([
        supabase.from("video_courses").select("*").order("order_index"),
        supabase.from("video_lessons").select("*").order("order_index"),
        supabase.from("user_video_progress").select("*"),
      ]);
      if (c.error) throw c.error;
      if (l.error) throw l.error;
      if (p.error) throw p.error;
      return { courses: c.data, lessons: l.data, progress: p.data };
    },
  });
  const open = data?.lessons.find((l) => l.id === openId);
  const media = useQuery({
    queryKey: ["kelas-media", openId],
    enabled: pro && !!openId,
    queryFn: async () => {
      const { data: m, error } = await supabase.from("video_lesson_media").select("video_url").eq("lesson_id", openId ?? "").maybeSingle();
      if (error) throw error;
      return m?.video_url ?? null;
    },
  });
  const done = new Set((data?.progress ?? []).filter((p) => p.is_completed).map((p) => p.video_lesson_id));

  const complete = useMutation({
    mutationFn: async (lessonId: string) => {
      const watched = Math.round(videoRef.current?.currentTime ?? 0);
      const { error } = await supabase.from("user_video_progress").upsert({ video_lesson_id: lessonId, watched_seconds: watched, is_completed: true, updated_at: new Date().toISOString() });
      if (error) throw new Error(error.message);
      await logActivity("video", { duration: watched });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["kelas"] });
      toast.success("Materi ditandai selesai.");
    },
    onError: () => toast.error("Gagal menyimpan. Kelas Video hanya untuk Member Pro."),
  });

  const chapters = Array.isArray(open?.chapters) ? (open.chapters as unknown as Chapter[]) : [];
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div>
      <PageTitle title="Kelas Video" desc="Seri video tahsin, tajwid, dan strategi hafalan bersama pengajar." />

      {!pro && (
        <div data-testid="pro-gate" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-badge-border bg-badge p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-badge-foreground"><Lock className="size-4" /> Khusus Member Pro. Anda dapat melihat silabus di bawah.</p>
          <Button asChild className="rounded-full"><Link to="/membership"><Crown /> Upgrade ke Pro untuk Akses Kelas</Link></Button>
        </div>
      )}

      {pro && open && (
        <section className="mb-6 overflow-hidden rounded-2xl border border-border bg-card shadow-card" data-testid="player">
          {media.isLoading ? <div className="grid aspect-video place-items-center bg-muted text-sm text-muted-foreground">Memuat video…</div> : media.data ? (
            <video ref={videoRef} key={media.data} src={media.data} controls preload="metadata" className="aspect-video w-full bg-foreground" onLoadedMetadata={(e) => (e.currentTarget.playbackRate = speed)} />
          ) : (
            <div className="grid aspect-video place-items-center bg-muted p-6 text-center">
              <div><PlayCircle className="mx-auto size-10 text-faint" /><p className="mt-2 text-sm font-semibold">Video untuk materi ini belum diunggah</p><p className="text-xs text-muted-foreground">Materi akan tampil di sini begitu videonya tersedia.</p></div>
            </div>
          )}
          <div className="grid gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">{open.title}</h2>
              <div className="flex items-center gap-2">
                <div className="flex overflow-hidden rounded-xl border border-input" role="group" aria-label="Kecepatan">
                  {SPEEDS.map((s) => <button key={s} onClick={() => { setSpeed(s); if (videoRef.current) videoRef.current.playbackRate = s; }} className={cn("px-2.5 py-1.5 text-xs font-semibold", speed === s ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>{s}x</button>)}
                </div>
                <Button onClick={() => complete.mutate(open.id)} disabled={complete.isPending || done.has(open.id)} className="rounded-full"><Check /> {done.has(open.id) ? "Selesai" : "Tandai Selesai"}</Button>
              </div>
            </div>
            {chapters.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {chapters.map((c) => <li key={c.t}><button onClick={() => { if (videoRef.current) videoRef.current.currentTime = c.t; }} className="rounded-full bg-muted px-3 py-1 text-xs font-medium">{fmt(c.t)} · {c.title}</button></li>)}
              </ul>
            )}
            {open.notes ? <p className="rounded-xl bg-secondary px-3 py-2 text-sm text-secondary-foreground">Catatan: {open.notes}</p> : null}
          </div>
        </section>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        {(data?.courses ?? []).map((c) => {
          const lessons = (data?.lessons ?? []).filter((l) => l.course_id === c.id);
          const n = lessons.filter((l) => done.has(l.id)).length;
          return (
            <section key={c.id} className="rounded-2xl border border-border bg-card p-5 shadow-card">
              <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-secondary-foreground">{c.category}</span>
              <h2 className="mt-2 text-lg font-bold">{c.title}</h2>
              <p className="text-sm text-muted-foreground">{c.description}</p>
              <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-gold" style={{ width: `${lessons.length ? (n / lessons.length) * 100 : 0}%` }} /></div>
                {n}/{lessons.length} selesai
              </div>
              <ul className="mt-3 grid gap-1.5">
                {lessons.map((l, i) => (
                  <li key={l.id}>
                    <button disabled={!pro} onClick={() => { setOpenId(l.id); window.scrollTo({ top: 0, behavior: "smooth" }); }} className={cn("grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm", openId === l.id ? "bg-secondary" : "bg-muted", pro ? "hover:bg-secondary" : "cursor-not-allowed")}>
                      <span className="text-xs font-bold text-muted-foreground">{i + 1}</span>
                      <span className="truncate font-medium">{l.title}</span>
                      {!pro ? <span className="flex items-center gap-1 text-[11px] font-semibold text-badge-foreground"><Lock className="size-3.5" /> Khusus Member Pro</span> : done.has(l.id) ? <CheckCircle2 className="size-4 text-halq" /> : <PlayCircle className="size-4 text-muted-foreground" />}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
