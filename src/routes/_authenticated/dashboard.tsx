import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BookMarked, Crown, Flame, Mic, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/use-profile";
import { GROUPS, LESSONS, TOTAL_LESSONS, groupOf } from "@/lib/tahsin";
import { toDateKey } from "@/lib/srs";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — QIRA'A" }, { name: "description", content: "Ringkasan capaian belajar Anda." }] }),
  component: Dashboard,
});

const TOTAL_AYAT = 6236;

function Dashboard() {
  const { profile, status, daysLeft } = useProfile();
  const { data } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
      const [t, h, a] = await Promise.all([
        supabase.from("user_tahsin_progress").select("lesson_id,status,best_ai_score,attempts_count"),
        supabase.from("user_hafalan_progress").select("surah_id,ayah_start,ayah_end,mastery_level,next_review_at"),
        supabase.from("activity_logs").select("activity_type,duration_sec,score,ayah_count,created_at").gte("created_at", since).order("created_at", { ascending: false }).limit(1000),
      ]);
      if (t.error) throw t.error;
      if (h.error) throw h.error;
      if (a.error) throw a.error;
      return { tahsin: t.data, hafalan: h.data, logs: a.data };
    },
  });

  const tahsin = data?.tahsin ?? [];
  const mastered = new Set(tahsin.filter((t) => t.status === "mastered").map((t) => t.lesson_id));
  const hafalAyat = (data?.hafalan ?? []).filter((h) => h.mastery_level > 0).reduce((n, h) => n + (h.ayah_end - h.ayah_start + 1), 0);
  const scores = (data?.logs ?? []).map((l) => l.score).filter((s): s is number => s !== null);
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const today = toDateKey(new Date());
  const yesterday = toDateKey(new Date(Date.now() - 86_400_000));
  const streak = profile?.last_active_date === today || profile?.last_active_date === yesterday ? (profile?.daily_streak ?? 0) : 0;
  const due = (data?.hafalan ?? []).filter((h) => h.next_review_at && h.next_review_at <= today).length;

  const chart = GROUPS.map((g) => {
    const all = LESSONS.filter((l) => l.group === g.id);
    return { name: g.name, value: Math.round((all.filter((l) => mastered.has(l.id)).length / all.length) * 100), color: g.cssVar };
  });

  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (29 - i));
    return toDateKey(d);
  });
  const byDay = new Map<string, { min: number; ayat: number }>();
  for (const l of data?.logs ?? []) {
    const k = toDateKey(new Date(l.created_at));
    const cur = byDay.get(k) ?? { min: 0, ayat: 0 };
    byDay.set(k, { min: cur.min + l.duration_sec / 60, ayat: cur.ayat + l.ayah_count });
  }
  const heat = (min: number) => (min <= 0 ? "bg-muted" : min < 5 ? "bg-halq/30" : min < 15 ? "bg-halq/60" : "bg-halq");

  const attempted = tahsin.filter((t) => t.status !== "mastered" && t.best_ai_score !== null).sort((a, b) => (a.best_ai_score ?? 0) - (b.best_ai_score ?? 0));
  const seen = new Set(tahsin.map((t) => t.lesson_id));
  const recs = [
    ...attempted.map((t) => ({ lesson: LESSONS.find((l) => l.id === t.lesson_id), score: t.best_ai_score })),
    ...LESSONS.filter((l) => !seen.has(l.id)).map((lesson) => ({ lesson, score: null as number | null })),
  ].filter((r) => r.lesson).slice(0, 3);

  const kpis = [
    { icon: Flame, label: "Streak belajar", value: `${streak} hari`, sub: "berturut-turut", tone: "text-khaisyum bg-khaisyum-soft" },
    { icon: Mic, label: "Progres Tahsin", value: `${mastered.size} / ${TOTAL_LESSONS}`, sub: "materi lancar", tone: "text-lisan bg-lisan-soft" },
    { icon: BookMarked, label: "Total hafalan", value: `${hafalAyat} ayat`, sub: `${((hafalAyat / TOTAL_AYAT) * 100).toFixed(2)}% Al-Qur'an`, tone: "text-halq bg-halq-soft" },
    { icon: Target, label: "Rata-rata skor AI", value: avg === null ? "—" : `${avg}%`, sub: "30 hari terakhir", tone: "text-syafatan bg-syafatan-soft" },
  ];

  return (
    <div>
      <PageTitle title={`Assalamu'alaikum, ${profile?.name || "Sahabat"}`} desc="Ringkasan capaian belajar Anda." />

      <div data-testid="membership-banner" className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${status === "pro_active" ? "border-halq bg-halq-soft" : "border-badge-border bg-badge"}`}>
        {status === "pro_active" ? (
          <p className="flex items-center gap-2 text-sm font-semibold"><Crown className="size-4 text-halq" /> Member Pro Aktif</p>
        ) : (
          <>
            <p className="text-sm font-semibold text-badge-foreground">Sisa Masa Trial: {daysLeft} Hari Lagi</p>
            <Button asChild size="sm" className="rounded-full"><Link to="/membership">Upgrade ke Pro</Link></Button>
          </>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-border bg-card p-4 shadow-card">
            <span className={`grid size-9 place-items-center rounded-xl ${k.tone}`}><k.icon className="size-4.5" /></span>
            <p className="mt-3 text-xs font-medium text-muted-foreground">{k.label}</p>
            <p className="text-xl font-extrabold tracking-tight sm:text-2xl">{k.value}</p>
            <p className="text-xs text-muted-foreground">{k.sub}</p>
          </div>
        ))}
      </div>

      {due > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-secondary p-4">
          <p className="text-sm font-semibold text-secondary-foreground">{due} hafalan perlu diulang hari ini</p>
          <Button asChild size="sm" variant="outline" className="rounded-full"><Link to="/hafalan" search={{ surah: 112, from: 1, to: 4 }}>Mulai muraja'ah</Link></Button>
        </div>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
          <h2 className="font-bold">Penguasaan per makhraj</h2>
          <p className="text-xs text-muted-foreground">Persentase materi yang sudah ditandai lancar</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ left: -20, right: 4 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} interval={0} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} unit="%" />
                <Tooltip formatter={(v) => [`${String(v)}%`, "Lancar"]} cursor={{ fill: "var(--muted)" }} />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} minPointSize={3} isAnimationActive={false} background={{ fill: "var(--muted)", radius: 8 }}>
                  {chart.map((c) => <Cell key={c.name} fill={c.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
          <h2 className="font-bold">Aktivitas 30 hari terakhir</h2>
          <p className="text-xs text-muted-foreground">Semakin pekat, semakin lama belajar hari itu</p>
          <div className="mt-4 grid grid-cols-10 gap-1.5">
            {days.map((d) => {
              const v = byDay.get(d);
              const label = `${new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}: ${Math.round(v?.min ?? 0)} menit, ${v?.ayat ?? 0} ayat`;
              return <span key={d} title={label} aria-label={label} className={`aspect-square rounded-md ${heat(v?.min ?? 0)}`} />;
            })}
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            Sedikit <span className="size-3 rounded-sm bg-muted" /><span className="size-3 rounded-sm bg-halq/30" /><span className="size-3 rounded-sm bg-halq/60" /><span className="size-3 rounded-sm bg-halq" /> Banyak
          </div>
        </section>
      </div>

      <section className="mt-4 rounded-2xl border border-border bg-card p-5 shadow-card">
        <h2 className="font-bold">Rekomendasi latihan</h2>
        <p className="text-xs text-muted-foreground">Materi dengan skor terendah, atau materi berikutnya yang belum dimulai</p>
        <ul className="mt-4 grid gap-3 md:grid-cols-3">
          {recs.map(({ lesson, score }) => {
            if (!lesson) return null;
            const g = groupOf(lesson.group);
            return (
              <li key={lesson.id} className={`flex items-center gap-3 rounded-2xl ${g.soft} p-3`}>
                <span className={`arabic grid size-12 shrink-0 place-items-center rounded-xl ${g.bg} text-2xl leading-none text-on-color`} lang="ar">{lesson.letter.split(" ")[0]}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{lesson.name}</span>
                  <span className="block text-xs text-muted-foreground">{score === null ? "Belum dimulai" : `Skor terbaik ${score}%`}</span>
                </span>
                <Button asChild size="sm" variant="outline" className="shrink-0 rounded-full">
                  <Link to="/tahsin/$lessonId" params={{ lessonId: lesson.id }}>{score === null ? "Mulai" : "Latih Ulang"}</Link>
                </Button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
