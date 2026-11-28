import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo, Star8 } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { TRIAL_DAYS } from "@/lib/membership";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Masuk atau Daftar — QIRA'A" },
      { name: "description", content: "Masuk ke QIRA'A atau buat akun baru dan mulai trial gratis 3 hari." },
      { property: "og:title", content: "Masuk atau Daftar — QIRA'A" },
      { property: "og:description", content: "Buat akun QIRA'A dan mulai trial gratis 3 hari." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "masuk" | "daftar" | "lupa";

function GoogleG() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" style={{ width: 18, height: 18 }}>
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("masuk");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "masuk") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        void navigate({ to: "/dashboard" });
      } else if (mode === "daftar") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin, data: { name } },
        });
        if (error) throw error;
        if (data.session) void navigate({ to: "/dashboard" });
        else setNotice("Akun dibuat. Buka email Anda dan klik tautan konfirmasi, lalu masuk di sini.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setNotice("Tautan untuk mengatur ulang kata sandi sudah dikirim ke email Anda.");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      toast.error(
        msg.includes("Invalid login") ? "Email atau kata sandi salah." : msg.includes("not confirmed") ? "Email belum dikonfirmasi. Periksa kotak masuk Anda." : msg.includes("already registered") ? "Email ini sudah terdaftar. Silakan masuk." : msg || "Terjadi kesalahan. Coba lagi.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/auth` });
    if (result.error) {
      toast.error("Gagal masuk dengan Google. Coba lagi.");
      return;
    }
    if (result.redirected) return;
    void navigate({ to: "/dashboard" });
  }

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-background px-4 py-10">
      <Star8 className="pointer-events-none absolute -right-24 -top-24 size-96 text-gold opacity-10" />
      <div className="relative w-full max-w-md">
        <Link to="/" className="mb-6 flex justify-center"><Logo /></Link>
        <div className="rounded-3xl border border-border bg-card p-6 shadow-card sm:p-8">
          <h1 className="text-2xl font-extrabold tracking-tight">
            {mode === "masuk" ? "Masuk ke akun Anda" : mode === "daftar" ? `Mulai trial gratis ${TRIAL_DAYS} hari` : "Atur ulang kata sandi"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "daftar" ? "Akses penuh Tahsin, Mushaf, Hafalan, dan Dashboard selama trial." : mode === "masuk" ? "Lanjutkan belajar dari progres terakhir." : "Masukkan email Anda, kami kirim tautan untuk membuat kata sandi baru."}
          </p>

          {mode !== "lupa" && (
            <>
              <button
                type="button"
                onClick={google}
                className="mt-6 flex h-11 w-full items-center justify-center rounded-full text-sm font-medium"
                style={{ background: "#FFFFFF", border: "1px solid #747775", color: "#1F1F1F", gap: 10, paddingInline: 12 }}
              >
                <GoogleG /> Lanjutkan dengan Google
              </button>
              <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> atau <span className="h-px flex-1 bg-border" />
              </div>
            </>
          )}

          <form onSubmit={submit} className={mode === "lupa" ? "mt-6 grid gap-4" : "grid gap-4"}>
            {mode === "daftar" && (
              <div className="grid gap-1.5">
                <Label htmlFor="name">Nama</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} autoComplete="name" />
              </div>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            </div>
            {mode !== "lupa" && (
              <div className="grid gap-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Kata sandi</Label>
                  {mode === "masuk" && (
                    <button type="button" className="text-xs font-medium text-primary hover:underline" onClick={() => { setMode("lupa"); setNotice(null); }}>
                      Lupa kata sandi?
                    </button>
                  )}
                </div>
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete={mode === "daftar" ? "new-password" : "current-password"} />
              </div>
            )}
            {notice ? <p role="status" className="rounded-xl bg-secondary px-3 py-2 text-sm text-secondary-foreground">{notice}</p> : null}
            <Button type="submit" disabled={busy} size="lg" className="rounded-full">
              {mode === "masuk" ? "Masuk" : mode === "daftar" ? "Daftar & Mulai Trial" : "Kirim tautan"}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            {mode === "masuk" ? "Belum punya akun? " : "Sudah punya akun? "}
            <button type="button" className="font-semibold text-primary hover:underline" onClick={() => { setMode(mode === "masuk" ? "daftar" : "masuk"); setNotice(null); }}>
              {mode === "masuk" ? "Daftar gratis" : "Masuk"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
