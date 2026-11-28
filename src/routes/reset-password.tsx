import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Kata Sandi Baru — QIRA'A" },
      { name: "description", content: "Buat kata sandi baru untuk akun QIRA'A Anda." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Kata Sandi Baru — QIRA'A" },
      { property: "og:description", content: "Buat kata sandi baru untuk akun QIRA'A Anda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setReady(true);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    void supabase.auth.getSession().then(({ data: s }) => {
      if (s.session) setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error("Gagal menyimpan kata sandi. Minta tautan baru lalu coba lagi.");
      return;
    }
    toast.success("Kata sandi berhasil diperbarui.");
    void navigate({ to: "/dashboard" });
  }

  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <div className="rounded-3xl border border-border bg-card p-8 shadow-card">
          <h1 className="text-2xl font-extrabold tracking-tight">Buat kata sandi baru</h1>
          {ready ? (
            <form onSubmit={submit} className="mt-6 grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="password">Kata sandi baru</Label>
                <Input id="password" type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
              </div>
              <Button type="submit" size="lg" disabled={busy} className="rounded-full">Simpan kata sandi</Button>
            </form>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">Buka halaman ini dari tautan di email atur ulang kata sandi Anda.</p>
          )}
        </div>
      </div>
    </div>
  );
}
