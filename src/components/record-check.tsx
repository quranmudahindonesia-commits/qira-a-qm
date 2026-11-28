import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, Mic, Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { checkRecitation, type CheckResult } from "@/lib/recitation.functions";
import { ayahAudioUrl } from "@/lib/quran";
import { cn } from "@/lib/utils";

const BARS = 56;

async function peaksOf(buf: ArrayBuffer): Promise<number[]> {
  const ctx = new AudioContext();
  try {
    const audio = await ctx.decodeAudioData(buf.slice(0));
    const data = audio.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / BARS));
    const out: number[] = [];
    for (let i = 0; i < BARS; i++) {
      let max = 0;
      for (let j = i * step; j < Math.min(data.length, (i + 1) * step); j += 8) max = Math.max(max, Math.abs(data[j] ?? 0));
      out.push(max);
    }
    const top = Math.max(...out, 0.01);
    return out.map((v) => v / top);
  } finally {
    void ctx.close();
  }
}

function Waveform({ peaks, className, label }: { peaks: number[] | null; className: string; label: string }) {
  return (
    <div>
      <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="flex h-12 items-center gap-[2px] rounded-lg bg-muted px-2">
        {peaks
          ? peaks.map((p, i) => <span key={i} className={cn("w-full rounded-full", className)} style={{ height: `${Math.max(6, p * 100)}%` }} />)
          : <span className="text-xs text-faint">Belum ada</span>}
      </div>
    </div>
  );
}

interface Props {
  expected: string;
  /** kunci ayat (mis. 112:1) untuk audio qari pembanding */
  qariKey?: string | undefined;
  onChecked?: (score: number, durationSec: number) => void;
}

export function RecordCheck({ expected, qariKey, onChecked }: Props) {
  const check = useServerFn(checkRecitation);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const startedAt = useRef(0);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [userUrl, setUserUrl] = useState<string | null>(null);
  const [userPeaks, setUserPeaks] = useState<number[] | null>(null);
  const [qariPeaks, setQariPeaks] = useState<number[] | null>(null);

  useEffect(() => {
    setResult(null);
    setError(null);
    setUserPeaks(null);
    setUserUrl(null);
    setQariPeaks(null);
    if (!qariKey) return;
    let alive = true;
    fetch(ayahAudioUrl(qariKey))
      .then((r) => r.arrayBuffer())
      .then(peaksOf)
      .then((p) => alive && setQariPeaks(p))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [expected, qariKey]);

  useEffect(() => () => recRef.current?.stream.getTracks().forEach((t) => t.stop()), []);

  async function start() {
    setError(null);
    setResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const rec = new MediaRecorder(stream, { mimeType: mime });
      chunks.current = [];
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        void finish(new Blob(chunks.current, { type: mime }), (Date.now() - startedAt.current) / 1000);
      };
      recRef.current = rec;
      startedAt.current = Date.now();
      rec.start();
      setRecording(true);
    } catch {
      setError("Mikrofon tidak bisa diakses. Izinkan akses mikrofon di browser Anda.");
    }
  }

  function stop() {
    recRef.current?.stop();
    setRecording(false);
  }

  async function finish(blob: Blob, duration: number) {
    if (blob.size === 0) {
      setError("Rekaman kosong, coba lagi.");
      return;
    }
    setUserUrl(URL.createObjectURL(blob));
    setBusy(true);
    blob.arrayBuffer().then(peaksOf).then(setUserPeaks).catch(() => undefined);
    try {
      const fd = new FormData();
      fd.append("audio", blob);
      fd.append("expected", expected);
      const res = await check({ data: fd });
      if (!res.ok) setError(res.error ?? "Koreksi gagal.");
      else {
        setResult(res);
        onChecked?.(res.score, duration);
      }
    } catch {
      setError("Koreksi gagal. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  const tone = result ? (result.score >= 85 ? "text-halq" : result.score >= 60 ? "text-badge-foreground" : "text-target") : "";

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
      <div className="flex flex-wrap items-center gap-3">
        {recording ? (
          <Button onClick={stop} variant="destructive" className="rounded-full">
            <Square /> Selesai & Cek
          </Button>
        ) : (
          <Button onClick={start} disabled={busy} className="rounded-full">
            {busy ? <Loader2 className="animate-spin" /> : <Mic />} {busy ? "Menilai bacaan…" : "Rekam & Cek AI"}
          </Button>
        )}
        {recording ? <span className="flex items-center gap-2 text-sm font-medium text-target"><span className="size-2 animate-pulse rounded-full bg-target" /> Merekam… bacalah sekarang</span> : null}
        {qariKey ? (
          <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={() => void new Audio(ayahAudioUrl(qariKey)).play()}>
            <Volume2 /> Dengar qari
          </Button>
        ) : null}
      </div>

      {error ? <p role="alert" className="mt-3 text-sm text-target">{error}</p> : null}

      {(userPeaks || result) && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Waveform peaks={userPeaks} className="bg-primary" label="Suara Anda" />
          {qariKey ? <Waveform peaks={qariPeaks} className="bg-gold" label="Suara qari" /> : null}
        </div>
      )}
      {userUrl ? <audio controls src={userUrl} className="mt-3 h-9 w-full" /> : null}

      {result ? (
        <div className="mt-4" data-testid="check-result">
          <div className="flex items-baseline gap-3">
            <span className={cn("text-4xl font-extrabold", tone)}>{result.score}%</span>
            <span className="text-sm text-muted-foreground">kecocokan bacaan dengan teks</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2" dir="rtl">
            {result.words.map((w, i) => (
              <span key={i} className={cn("arabic rounded-xl border px-3 py-1 text-2xl", w.ok ? "border-halq bg-halq-soft text-foreground" : "border-target bg-khaisyum-soft text-target")}>
                {w.text}
                {w.ok ? <Check className="mr-1 inline size-4 text-halq" /> : null}
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Yang terdengar: <span className="arabic text-base text-foreground">{result.transcript || "—"}</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Kata bertanda merah belum terdengar jelas atau terlewat. Ulangi sambil memperhatikan makhraj dan panjang-pendeknya.</p>
        </div>
      ) : null}
    </div>
  );
}
