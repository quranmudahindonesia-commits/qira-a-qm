import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check, Table2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/brand";
import { tahsinProgressQuery } from "@/lib/queries";
import { GROUPS, LESSONS, TOTAL_LESSONS } from "@/lib/tahsin";

export const Route = createFileRoute("/_authenticated/tahsin/")({
  head: () => ({ meta: [{ title: "Tahsin & Tajwid — QIRA'A" }, { name: "description", content: "Peta materi makharijul huruf." }] }),
  component: TahsinMap,
});

function TahsinMap() {
  const { data } = useQuery(tahsinProgressQuery);
  const byId = new Map((data ?? []).map((p) => [p.lesson_id, p]));
  const done = (data ?? []).filter((p) => p.status === "mastered").length;

  return (
    <div>
      <PageTitle title="Tahsin & Tajwid" desc="Lima kelompok makharijul huruf. Pilih huruf, lalu ikuti 4 langkah: gambar, sifat, kesalahan, latihan.">
        <Button asChild variant="outline" className="rounded-full"><Link to="/tahsin/rangkuman"><Table2 /> Rangkuman Semua Huruf</Link></Button>
      </PageTitle>

      <div className="mb-6 rounded-2xl border border-border bg-card p-4 shadow-card">
        <div className="flex items-center justify-between text-sm"><span className="font-semibold">Progres Tahsin</span><span className="text-muted-foreground">{done} / {TOTAL_LESSONS} materi lancar</span></div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-gold" style={{ width: `${(done / TOTAL_LESSONS) * 100}%` }} /></div>
      </div>

      <div className="grid gap-6">
        {GROUPS.map((g) => {
          const lessons = LESSONS.filter((l) => l.group === g.id);
          return (
            <section key={g.id} className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
              <header className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 ${g.bg} px-5 py-4 text-on-color`}>
                <span className="grid size-9 place-items-center rounded-full bg-on-color/20 text-sm font-bold">{g.no}</span>
                <div className="min-w-0">
                  <h2 className="text-lg font-extrabold leading-tight">{g.name}</h2>
                  <p className="truncate text-xs opacity-90">{g.place} · {g.desc}</p>
                </div>
                <span className="arabic text-3xl leading-none" lang="ar">{g.ar}</span>
              </header>
              <ul className="bg-grid-paper grid grid-cols-3 gap-3 p-4 sm:grid-cols-4 md:grid-cols-6">
                {lessons.map((l) => {
                  const p = byId.get(l.id);
                  return (
                    <li key={l.id}>
                      <Link to="/tahsin/$lessonId" params={{ lessonId: l.id }} className={`relative flex flex-col items-center rounded-2xl border bg-card p-3 text-center transition-shadow hover:shadow-card ${p?.status === "mastered" ? g.border : "border-border"}`}>
                        {p?.status === "mastered" ? <span className={`absolute right-2 top-2 grid size-5 place-items-center rounded-full ${g.bg}`}><Check className="size-3 text-on-color" /></span> : null}
                        <span className={`arabic text-4xl leading-tight ${g.text}`} lang="ar">{l.letter}</span>
                        <span className="mt-1 text-xs font-semibold">{l.name}</span>
                        <span className="text-[10px] text-muted-foreground">{p?.best_ai_score != null ? `Skor ${p.best_ai_score}%` : l.sub}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
