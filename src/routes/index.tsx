import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Brain, ChartNoAxesColumn, GraduationCap, Mic, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo, Star8 } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { GROUPS } from "@/lib/tahsin";
import { TRIAL_DAYS } from "@/lib/membership";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "QIRA'A — Belajar Al-Qur'an Mandiri: Tahsin, Hafalan, Pemahaman" },
      { name: "description", content: "Belajar tahsin per huruf dengan koreksi bacaan AI, Mushaf Utsmani Madinah 604 halaman, mode hafalan, dan dashboard capaian. Coba gratis 3 hari." },
      { property: "og:title", content: "QIRA'A — Belajar Al-Qur'an Mandiri" },
      { property: "og:description", content: "Tahsin per huruf dengan koreksi AI, Mushaf Utsmani Madinah, hafalan, dan dashboard capaian." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const PILLARS = [
  { icon: Mic, title: "Tahsin & Tajwid", desc: "31 huruf dan ghunnah dalam 5 kelompok makhraj. Lihat gambarnya, pahami sifatnya, kenali kesalahannya, lalu rekam bacaan dan dapatkan koreksi." },
  { icon: Brain, title: "Hafalan", desc: "Sembunyikan ayat bertahap, ulang murottal ayat per ayat, setor suara, dan ikuti jadwal muraja'ah H+1, H+3, H+7." },
  { icon: BookOpen, title: "Pemahaman", desc: "Terjemahan Indonesia, arti per kata, tafsir, dan kuis singkat setelah sesi baca atau hafalan." },
];
const EXTRAS = [
  { icon: BookOpen, title: "Mushaf Utsmani Madinah", desc: "604 halaman, 15 baris, satu atau dua halaman, dengan murottal yang mengikuti ayat." },
  { icon: ChartNoAxesColumn, title: "Dashboard Capaian", desc: "Streak harian, progres tahsin, hafalan, dan huruf yang perlu dilatih ulang." },
  { icon: PlayCircle, title: "Kelas Video Pro", desc: "Seri video tahsin, tajwid, dan strategi hafalan khusus Member Pro." },
];

function Index() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);
  const cta = signedIn ? { to: "/dashboard" as const, label: "Buka Dashboard" } : { to: "/auth" as const, label: `Coba Gratis ${TRIAL_DAYS} Hari` };

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Logo />
        <Button asChild variant="outline" className="rounded-full">
          <Link to={cta.to}>{signedIn ? "Dashboard" : "Masuk"}</Link>
        </Button>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <Star8 className="pointer-events-none absolute -right-24 -top-16 size-96 text-gold opacity-10" />
          <Star8 className="pointer-events-none absolute -left-20 bottom-0 size-64 text-primary opacity-5" />
          <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-badge-border bg-badge px-3 py-1 text-xs font-semibold text-badge-foreground">
                <GraduationCap className="size-4" /> Belajar mandiri, kapan saja
              </span>
              <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Bisa benar, <span className="title-underline">bisa fasih</span> membaca Al-Qur'an
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted-foreground">
                QIRA'A menuntun Anda dari makhraj huruf sampai hafalan: rekam bacaan, lihat kata mana yang perlu diperbaiki, dan pantau capaian setiap hari.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" className="rounded-full px-7">
                  <Link to={cta.to}>{cta.label}</Link>
                </Button>
                <span className="text-sm text-muted-foreground">Tanpa kartu kredit</span>
              </div>
            </div>
            <div className="bg-grid-paper rounded-3xl border border-border p-5 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">5 kelompok makharijul huruf</p>
              <ul className="mt-3 grid gap-2.5">
                {GROUPS.map((g) => (
                  <li key={g.id} className={`flex items-center gap-3 rounded-2xl ${g.soft} p-3`}>
                    <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${g.bg} text-sm font-bold text-on-color`}>{g.no}</span>
                    <span className="min-w-0 flex-1">
                      <span className={`block font-bold ${g.text}`}>{g.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{g.place}</span>
                    </span>
                    <span className={`arabic text-2xl ${g.text}`} lang="ar">{g.ar}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl"><span className="title-underline">Tiga pilar belajar</span></h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {PILLARS.map((p) => (
              <article key={p.title} className="rounded-2xl border border-border bg-card p-6 shadow-card">
                <p.icon className="size-7 text-primary" />
                <h3 className="mt-4 text-lg font-bold">{p.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{p.desc}</p>
              </article>
            ))}
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {EXTRAS.map((p) => (
              <article key={p.title} className="rounded-2xl bg-secondary p-6">
                <p.icon className="size-6 text-secondary-foreground" />
                <h3 className="mt-3 font-bold text-secondary-foreground">{p.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{p.desc}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-10 text-center sm:px-12">
            <Star8 className="pointer-events-none absolute -right-10 -top-10 size-48 text-gold opacity-20" />
            <h2 className="text-2xl font-extrabold text-primary-foreground sm:text-3xl">Mulai dengan trial {TRIAL_DAYS} hari</h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-primary-foreground/80">Akses penuh ke Tahsin, Mushaf, Hafalan, dan Dashboard selama trial. Lanjutkan dengan Membership Pro untuk membuka Kelas Video.</p>
            <Button asChild size="lg" variant="secondary" className="mt-6 rounded-full px-7">
              <Link to={cta.to}>{cta.label}</Link>
            </Button>
          </div>
        </section>
      </main>
      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">QIRA'A by quranmudah.id</footer>
    </div>
  );
}
