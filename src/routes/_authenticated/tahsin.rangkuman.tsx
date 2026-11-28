import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { PageTitle } from "@/components/brand";
import { LESSONS, SIFAT_KHUSUS, groupOf } from "@/lib/tahsin";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/tahsin/rangkuman")({
  head: () => ({ meta: [{ title: "Rangkuman Semua Huruf — QIRA'A" }, { name: "description", content: "Tabel 28 huruf: makhraj dan sifat." }] }),
  component: Rangkuman,
});

const MAKHRAJ = [
  { id: "semua", label: "Semua makhraj" },
  { id: "halq", label: "Al-Halq" },
  { id: "lisan", label: "Al-Lisan" },
  { id: "syafatan", label: "Asy-Syafatan" },
];
const SIFAT = ["Semua sifat", "Jahr", "Hams", "Syiddah", "Tawassuth", "Rakhawah", "Isti'la", "Istifal", "Ithbaq", "Infitah", ...Object.keys(SIFAT_KHUSUS)];

function Rangkuman() {
  const [makhraj, setMakhraj] = useState("semua");
  const [sifat, setSifat] = useState("Semua sifat");
  const rows = LESSONS.filter((l) => l.sifat).filter((l) => makhraj === "semua" || l.group === makhraj).filter((l) => {
    if (sifat === "Semua sifat" || !l.sifat) return true;
    return [l.sifat.nafas, l.sifat.suara, l.sifat.pangkal, l.sifat.rongga, ...l.sifat.khusus].includes(sifat);
  });

  return (
    <div>
      <Link to="/tahsin" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Peta materi</Link>
      <PageTitle title="Rangkuman Semua Huruf" desc="Gunakan tabel ini untuk mengulang (muraja'ah) makhraj dan sifat setiap huruf." />
      <div className="mb-4 flex flex-wrap gap-3">
        <label className="grid gap-1 text-xs font-semibold text-muted-foreground">Makhraj
          <select value={makhraj} onChange={(e) => setMakhraj(e.target.value)} className="h-10 rounded-xl border border-input bg-card px-3 text-sm font-medium text-foreground">
            {MAKHRAJ.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold text-muted-foreground">Sifat
          <select value={sifat} onChange={(e) => setSifat(e.target.value)} className="h-10 rounded-xl border border-input bg-card px-3 text-sm font-medium text-foreground">
            {SIFAT.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <p className="self-end pb-2 text-sm text-muted-foreground">{rows.length} huruf</p>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-muted text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>{["Huruf", "Makhraj", "Nafas", "Suara", "Pangkal Lidah", "Rongga Mulut", "Sifat Khusus"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((l) => {
              const g = groupOf(l.group);
              const s = l.sifat;
              if (!s) return null;
              return (
                <tr key={l.id} className="border-t border-border">
                  <td className="px-4 py-2">
                    <Link to="/tahsin/$lessonId" params={{ lessonId: l.id }} className="flex items-center gap-3 font-semibold hover:underline">
                      <span className={cn("arabic grid size-10 place-items-center rounded-xl text-2xl leading-none text-on-color", g.bg)} lang="ar">{l.letter}</span>{l.name}
                    </Link>
                  </td>
                  <td className="px-4 py-2"><span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", g.soft, g.text)}>{l.sub}</span></td>
                  <td className="px-4 py-2">{s.nafas}</td>
                  <td className="px-4 py-2">{s.suara}</td>
                  <td className="px-4 py-2">{s.pangkal}</td>
                  <td className="px-4 py-2">{s.rongga}</td>
                  <td className="px-4 py-2">
                    {s.khusus.length ? s.khusus.map((k) => <span key={k} className="mr-1 inline-block rounded-full border border-badge-border bg-badge px-2.5 py-0.5 text-xs font-semibold text-badge-foreground">{k}</span>) : <span className="text-faint">–</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
