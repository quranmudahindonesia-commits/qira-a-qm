import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Pause, Play, Repeat, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { RecordCheck } from "@/components/record-check";
import { supabase } from "@/integrations/supabase/client";
import { logActivity } from "@/hooks/use-profile";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAyahPlayer } from "@/hooks/use-ayah-player";
import { bookmarksQuery } from "@/lib/queries";
import { JUZ_PAGES, QARIS, SURAHS, TAJWEED_COLORS, TOTAL_PAGES, fetchPage, fetchTafsir, juzOfPage, surahName, tajweedWords, type QVerse } from "@/lib/quran";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/mushaf")({
  validateSearch: (s: Record<string, unknown>): { page: number } => {
    const n = Math.round(Number(s["page"]));
    return { page: Number.isFinite(n) && n >= 1 && n <= TOTAL_PAGES ? n : 1 };
  },
  head: () => ({ meta: [{ title: "Mushaf Utsmani Madinah — QIRA'A" }, { name: "description", content: "Pembaca Mushaf Utsmani Madinah 604 halaman." }] }),
  component: Mushaf,
});

const THEMES = [
  { id: "", label: "Terang" },
  { id: "mushaf-sepia", label: "Sepia" },
  { id: "mushaf-dark", label: "Gelap" },
];
const HIGHLIGHTS = [
  { id: "gold", cls: "bg-gold/35" },
  { id: "green", cls: "bg-halq/25" },
  { id: "pink", cls: "bg-jauf/20" },
];
const RATES = [0.75, 1, 1.25];
const BISMILLAH = "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ";

interface PageProps {
  page: number;
  verses: QVerse[] | undefined;
  scale: number;
  tajwid: boolean;
  activeKey: string | null;
  selectedKey: string | null;
  marks: Map<string, string | null>;
  onSelect: (v: QVerse) => void;
}

function MushafPage({ page, verses, scale, tajwid, activeKey, selectedKey, marks, onSelect }: PageProps) {
  const lines = useMemo(() => {
    const map = new Map<number, { type: "words" | "header" | "bismillah"; surah?: number; items: { v: QVerse; wi: number }[] }>();
    for (const v of verses ?? []) {
      v.words.forEach((w, wi) => {
        const l = map.get(w.line) ?? { type: "words" as const, items: [] };
        l.items.push({ v, wi });
        map.set(w.line, l);
      });
      if (v.ayah === 1) {
        const first = v.words[0]?.line ?? 1;
        const hasBismillah = v.surah !== 1 && v.surah !== 9;
        if (hasBismillah && first - 1 >= 1) map.set(first - 1, { type: "bismillah", items: [] });
        const h = first - (hasBismillah ? 2 : 1);
        if (h >= 1) map.set(h, { type: "header", surah: v.surah, items: [] });
      }
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [verses]);

  const tajweedByKey = useMemo(() => {
    const m = new Map<string, ReturnType<typeof tajweedWords>>();
    if (tajwid) for (const v of verses ?? []) m.set(v.key, tajweedWords(v.tajweed, v.words.filter((w) => !w.isEnd).length));
    return m;
  }, [verses, tajwid]);

  const first = verses?.[0];
  return (
    <article className="@container flex-1 rounded-2xl border border-mushaf-line bg-mushaf text-mushaf-foreground shadow-card" aria-label={`Halaman ${page}`}>
      <header className="flex items-center justify-between border-b border-mushaf-line px-4 py-2 text-[11px] font-medium opacity-70">
        <span>{first ? surahName(first.surah) : ""}</span>
        <span>Juz {juzOfPage(page)}</span>
      </header>
      <div className="mushaf-text flex min-h-[60cqw] flex-col justify-center gap-[0.9cqw] px-[4cqw] py-[4cqw]" style={{ fontSize: `${4.1 * scale}cqw`, lineHeight: 1.95 }} lang="ar">
        {!verses ? (
          <p className="py-24 text-center font-sans text-sm opacity-60" dir="ltr">Memuat halaman…</p>
        ) : (
          lines.map(([n, line]) =>
            line.type === "header" ? (
              <div key={n} className="rounded-lg border border-mushaf-line bg-gold/15 text-center">سُورَةُ {SURAHS.find((s) => s.id === line.surah)?.ar}</div>
            ) : line.type === "bismillah" ? (
              <div key={n} className="text-center">{BISMILLAH}</div>
            ) : (
              <div key={n} className={cn("flex flex-nowrap whitespace-nowrap", lines.length >= 12 ? "justify-between" : "justify-center gap-[1.6cqw]")}>
                {line.items.map(({ v, wi }) => {
                  const w = v.words[wi];
                  if (!w) return null;
                  const mark = marks.get(v.key);
                  const hl = HIGHLIGHTS.find((h) => h.id === mark)?.cls;
                  const segs = !w.isEnd ? tajweedByKey.get(v.key)?.[wi] : undefined;
                  return (
                    <span
                      key={w.id}
                      onClick={() => onSelect(v)}
                      className={cn("cursor-pointer rounded-md px-[0.3cqw] transition-colors", activeKey === v.key ? "bg-gold/45" : selectedKey === v.key ? "bg-lisan/20" : hl)}
                    >
                      {w.isEnd ? (
                        <span className="inline-grid size-[1.7em] place-items-center rounded-full border border-gold align-middle font-sans text-[0.42em] font-semibold leading-none">{w.text}</span>
                      ) : segs ? (
                        segs.map((s, i) => <span key={i} className={s.rule ? TAJWEED_COLORS[s.rule]?.cls : undefined}>{s.text}</span>)
                      ) : (
                        w.text
                      )}
                    </span>
                  );
                })}
              </div>
            ),
          )
        )}
      </div>
      <footer className="border-t border-mushaf-line py-1.5 text-center text-xs font-semibold opacity-70">{page}</footer>
    </article>
  );
}

function Mushaf() {
  const { page } = Route.useSearch();
  const navigate = Route.useNavigate();
  const qc = useQueryClient();
  const isMobile = useIsMobile();
  const player = useAyahPlayer();
  const [double, setDouble] = useState(true);
  const [theme, setTheme] = useState("mushaf-sepia");
  const [scale, setScale] = useState(1);
  const [tajwid, setTajwid] = useState(false);
  const [qari, setQari] = useState<string>(QARIS[0].id);
  const [rate, setRate] = useState(1);
  const [repeat, setRepeat] = useState(1);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selected, setSelected] = useState<QVerse | null>(null);
  const [showTafsir, setShowTafsir] = useState(false);
  const touchX = useRef<number | null>(null);

  const showDouble = double && !isMobile;
  const right = showDouble ? (page % 2 === 1 ? page : page - 1) : page;
  const left = showDouble && right + 1 <= TOTAL_PAGES ? right + 1 : null;
  const step = showDouble ? 2 : 1;

  const qRight = useQuery({ queryKey: ["mushaf-page", right], queryFn: () => fetchPage(right), staleTime: Infinity });
  const qLeft = useQuery({ queryKey: ["mushaf-page", left], queryFn: () => fetchPage(left ?? 1), staleTime: Infinity, enabled: left !== null });
  const { data: bookmarks } = useQuery(bookmarksQuery);
  const verses = useMemo(() => [...(qRight.data ?? []), ...(left !== null ? (qLeft.data ?? []) : [])], [qRight.data, qLeft.data, left]);
  const keys = verses.map((v) => v.key);
  const marks = useMemo(() => new Map((bookmarks ?? []).map((b) => [`${b.surah_id}:${b.ayah_number}`, b.highlight_color])), [bookmarks]);
  const selectedMark = selected ? bookmarks?.find((b) => b.surah_id === selected.surah && b.ayah_number === selected.ayah) : undefined;
  const [note, setNote] = useState("");
  useEffect(() => setNote(selectedMark?.note ?? ""), [selectedMark?.id, selectedMark?.note]);

  const tafsir = useQuery({ queryKey: ["tafsir", selected?.surah], queryFn: () => fetchTafsir(selected?.surah ?? 1), enabled: !!selected, staleTime: Infinity });

  const go = (p: number) => {
    player.stop();
    setFrom("");
    setTo("");
    void navigate({ search: { page: Math.min(TOTAL_PAGES, Math.max(1, p)) } });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === "ArrowLeft") void navigate({ search: { page: Math.min(TOTAL_PAGES, right + step) } });
      if (e.key === "ArrowRight") void navigate({ search: { page: Math.max(1, right - step) } });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate, right, step]);

  const count = verses.length;
  useEffect(() => {
    if (!count) return;
    const start = Date.now();
    return () => {
      const sec = (Date.now() - start) / 1000;
      if (sec >= 15) void logActivity("mushaf", { duration: Math.min(sec, 900), ayah: count });
    };
  }, [right, count]);

  const saveMark = useMutation({
    mutationFn: async (v: { verse: QVerse; color?: string | null; note?: string; remove?: boolean }) => {
      if (v.remove) {
        const { error } = await supabase.from("mushaf_bookmarks").delete().eq("surah_id", v.verse.surah).eq("ayah_number", v.verse.ayah);
        if (error) throw new Error(error.message);
        return;
      }
      const cur = bookmarks?.find((b) => b.surah_id === v.verse.surah && b.ayah_number === v.verse.ayah);
      const { error } = await supabase.from("mushaf_bookmarks").upsert(
        { page_number: v.verse.page, surah_id: v.verse.surah, ayah_number: v.verse.ayah, highlight_color: v.color === undefined ? (cur?.highlight_color ?? null) : v.color, note: v.note === undefined ? (cur?.note ?? null) : v.note },
        { onConflict: "user_id,surah_id,ayah_number" },
      );
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bookmarks"] }),
    onError: () => toast.error("Gagal menyimpan. Coba lagi."),
  });

  function playRange() {
    if (player.playing) return player.stop();
    const a = from ? keys.indexOf(from) : 0;
    const b = to ? keys.indexOf(to) : keys.length - 1;
    const range = keys.slice(Math.max(0, Math.min(a, b)), Math.max(a, b) + 1);
    player.play(range, { qari, rate, repeat });
  }

  const sel = "h-9 rounded-xl border border-input bg-card px-2 text-sm";
  const pageProps = { scale, tajwid, activeKey: player.current, selectedKey: selected?.key ?? null, marks, onSelect: (v: QVerse) => { setSelected(v); setShowTafsir(false); } };

  return (
    <div className={theme}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight"><span className="title-underline">Mushaf Utsmani Madinah</span></h1>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Surah" className={sel} value={qRight.data?.[0]?.surah ?? 1} onChange={(e) => go(SURAHS.find((s) => s.id === Number(e.target.value))?.page ?? 1)}>
            {SURAHS.map((s) => <option key={s.id} value={s.id}>{s.id}. {s.name}</option>)}
          </select>
          <select aria-label="Juz" className={sel} value={juzOfPage(right)} onChange={(e) => go(JUZ_PAGES[Number(e.target.value) - 1] ?? 1)}>
            {JUZ_PAGES.map((_, i) => <option key={i} value={i + 1}>Juz {i + 1}</option>)}
          </select>
          <form onSubmit={(e) => { e.preventDefault(); const v = Number(new FormData(e.currentTarget).get("p")); if (v) go(v); }} className="flex items-center gap-1">
            <input name="p" aria-label="Nomor halaman" type="number" min={1} max={TOTAL_PAGES} key={page} defaultValue={page} className={cn(sel, "w-20")} />
            <Button type="submit" variant="outline" size="sm">Buka</Button>
          </form>
        </div>
      </div>

      <div className="mb-3 grid gap-3 rounded-2xl border border-border bg-card p-3 shadow-card lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={playRange} disabled={!keys.length} className="rounded-full">{player.playing ? <><Pause /> Hentikan</> : <><Play /> Putar murottal</>}</Button>
          <select aria-label="Qari" className={sel} value={qari} onChange={(e) => setQari(e.target.value)}>{QARIS.map((q) => <option key={q.id} value={q.id}>{q.name}</option>)}</select>
          <span className="flex items-center gap-1 text-xs text-muted-foreground"><Repeat className="size-4" /> Ulang ayat</span>
          <select aria-label="Dari ayat" className={sel} value={from} onChange={(e) => setFrom(e.target.value)}><option value="">awal</option>{keys.map((k) => <option key={k} value={k}>{k}</option>)}</select>
          <span className="text-xs text-muted-foreground">s.d.</span>
          <select aria-label="Sampai ayat" className={sel} value={to} onChange={(e) => setTo(e.target.value)}><option value="">akhir</option>{keys.map((k) => <option key={k} value={k}>{k}</option>)}</select>
          <select aria-label="Jumlah pengulangan" className={sel} value={repeat} onChange={(e) => setRepeat(Number(e.target.value))}>{[1, 2, 3, 5, 10].map((n) => <option key={n} value={n}>{n}×</option>)}</select>
          <div className="flex overflow-hidden rounded-xl border border-input" role="group" aria-label="Kecepatan">
            {RATES.map((r) => <button key={r} onClick={() => { setRate(r); player.setRate(r); }} className={cn("px-2.5 py-1.5 text-xs font-semibold", rate === r ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground")}>{r}x</button>)}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium"><Switch checked={tajwid} onCheckedChange={setTajwid} /> Warna tajwid</label>
          {!isMobile && <label className="flex items-center gap-2 text-xs font-medium"><Switch checked={double} onCheckedChange={setDouble} /> Dua halaman</label>}
          <select aria-label="Mode baca" className={sel} value={theme} onChange={(e) => setTheme(e.target.value)}>{THEMES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select>
          <div className="flex overflow-hidden rounded-xl border border-input" role="group" aria-label="Ukuran huruf">
            <button aria-label="Perkecil huruf" onClick={() => setScale((s) => Math.max(0.8, +(s - 0.05).toFixed(2)))} className="px-3 py-1.5 text-xs font-bold">A−</button>
            <button aria-label="Perbesar huruf" onClick={() => setScale((s) => Math.min(1.1, +(s + 0.05).toFixed(2)))} className="border-l border-input px-3 py-1.5 text-sm font-bold">A+</button>
          </div>
        </div>
      </div>

      {tajwid && (
        <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {[["text-jauf", "Mad"], ["text-khaisyum", "Ghunnah · Ikhfa · Iqlab"], ["text-halq", "Idgham"], ["text-lisan", "Qalqalah"], ["text-faint", "Tidak dibaca"]].map(([c, l]) => <span key={l} className={cn("font-semibold", c)}>● {l}</span>)}
        </div>
      )}

      {(qRight.error || qLeft.error) && <p role="alert" className="mb-3 text-sm text-target">Halaman gagal dimuat. Periksa koneksi internet Anda.</p>}

      <div
        key={right}
        className="animate-in fade-in slide-in-from-left-6 flex items-stretch gap-3 duration-300"
        onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          const dx = (e.changedTouches[0]?.clientX ?? 0) - (touchX.current ?? 0);
          if (touchX.current !== null && Math.abs(dx) > 60) go(dx > 0 ? right + step : right - step);
          touchX.current = null;
        }}
      >
        {left !== null && <MushafPage page={left} verses={qLeft.data} {...pageProps} />}
        <MushafPage page={right} verses={qRight.data} {...pageProps} />
      </div>

      <div className="mt-4 flex items-center justify-between">
        <Button variant="outline" className="rounded-full" disabled={right + step > TOTAL_PAGES} onClick={() => go(right + step)}><ChevronLeft /> Halaman berikutnya</Button>
        <span className="text-sm text-muted-foreground">Halaman {left !== null ? `${right}–${left}` : right} dari {TOTAL_PAGES}</span>
        <Button variant="outline" className="rounded-full" disabled={right <= 1} onClick={() => go(right - step)}>Sebelumnya <ChevronRight /></Button>
      </div>

      {bookmarks && bookmarks.length > 0 && (
        <section className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-card">
          <h2 className="text-sm font-bold">Bookmark & catatan Anda</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {bookmarks.slice(0, 12).map((b) => (
              <li key={b.id}><Link to="/mushaf" search={{ page: b.page_number }} className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground"><Bookmark className="size-3" /> {surahName(b.surah_id)} {b.ayah_number} · hlm. {b.page_number}</Link></li>
            ))}
          </ul>
        </section>
      )}

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent side={isMobile ? "bottom" : "right"} className={cn("overflow-y-auto", isMobile ? "max-h-[85vh] rounded-t-3xl" : "w-full sm:max-w-md")}>
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle>{surahName(selected.surah)} : {selected.ayah}</SheetTitle>
                <SheetDescription>Halaman {selected.page} · Juz {selected.juz}</SheetDescription>
              </SheetHeader>
              <div className="grid gap-5 px-4 pb-8">
                <p className="mushaf-text text-3xl leading-loose" lang="ar">{selected.text}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="outline" className="rounded-full" onClick={() => player.play([selected.key], { qari, rate })}><Volume2 /> Putar ayat</Button>
                  <Button size="sm" variant={selectedMark ? "default" : "outline"} className="rounded-full" onClick={() => saveMark.mutate(selectedMark ? { verse: selected, remove: true } : { verse: selected })}>
                    {selectedMark ? <><BookmarkCheck /> Tersimpan</> : <><Bookmark /> Bookmark</>}
                  </Button>
                  <span className="flex items-center gap-1.5" role="group" aria-label="Warna highlight">
                    {HIGHLIGHTS.map((h) => <button key={h.id} aria-label={`Highlight ${h.id}`} onClick={() => saveMark.mutate({ verse: selected, color: selectedMark?.highlight_color === h.id ? null : h.id })} className={cn("size-7 rounded-full border-2", h.cls, selectedMark?.highlight_color === h.id ? "border-foreground" : "border-border")} />)}
                  </span>
                </div>
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Terjemahan</h3>
                  <p className="mt-1 text-sm leading-relaxed">{selected.terjemah}</p>
                </section>
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Arti per kata</h3>
                  <div className="mt-2 flex flex-wrap gap-2" dir="rtl">
                    {selected.words.filter((w) => !w.isEnd).map((w) => (
                      <span key={w.id} className="rounded-xl bg-muted px-2.5 py-1.5 text-center"><span className="mushaf-text block text-xl leading-relaxed" lang="ar">{w.text}</span><span className="block text-[11px] text-muted-foreground" dir="ltr">{w.arti}</span></span>
                    ))}
                  </div>
                </section>
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Tafsir (Kemenag)</h3>
                  {tafsir.isLoading ? <p className="mt-1 text-sm text-muted-foreground">Memuat tafsir…</p> : tafsir.data?.[selected.ayah] ? (
                    <>
                      <p className={cn("mt-1 whitespace-pre-line text-sm leading-relaxed", !showTafsir && "line-clamp-5")}>{tafsir.data[selected.ayah]}</p>
                      <button className="mt-1 text-xs font-semibold text-primary" onClick={() => setShowTafsir((v) => !v)}>{showTafsir ? "Ringkas" : "Baca selengkapnya"}</button>
                    </>
                  ) : <p className="mt-1 text-sm text-muted-foreground">Tafsir untuk ayat ini tidak tersedia.</p>}
                </section>
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Catatan pribadi</h3>
                  <Textarea className="mt-1" rows={2} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} placeholder="Tulis catatan untuk ayat ini" />
                  <Button size="sm" variant="outline" className="mt-2" onClick={() => saveMark.mutate({ verse: selected, note }, { onSuccess: () => toast.success("Catatan disimpan.") })}>Simpan catatan</Button>
                </section>
                <section>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Latih baca ayat ini (AI)</h3>
                  <RecordCheck expected={selected.text} qariKey={selected.key} onChecked={(score, duration) => void logActivity("mushaf", { duration, score, ayah: 1 })} />
                </section>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
