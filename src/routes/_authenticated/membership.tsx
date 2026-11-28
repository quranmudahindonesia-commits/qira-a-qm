import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Crown, FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageTitle } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/use-profile";
import { TRIAL_DAYS } from "@/lib/membership";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/membership")({
  head: () => ({ meta: [{ title: "Membership Pro — QIRA'A" }, { name: "description", content: "Aktifkan Membership Pro QIRA'A." }] }),
  component: Membership,
});

const PLANS = [
  { id: "bulanan", name: "Bulanan", price: "Rp49.000", per: "/bulan", note: "Berlaku 30 hari" },
  { id: "tahunan", name: "Tahunan", price: "Rp399.000", per: "/tahun", note: "Berlaku 365 hari · hemat 32%" },
] as const;
const BENEFITS = ["Tahsin 31 huruf + ghunnah dengan koreksi bacaan AI", "Mushaf Utsmani Madinah 604 halaman", "Mode Hafalan & jadwal muraja'ah", "Dashboard statistik lengkap", "Kelas Video Tutorial khusus Pro"];

function Membership() {
  const { profile, status, daysLeft } = useProfile();
  const qc = useQueryClient();
  const [plan, setPlan] = useState<(typeof PLANS)[number]["id"]>("tahunan");
  const [voucher, setVoucher] = useState("");

  const activate = useMutation({
    mutationFn: async (args: { _plan: string; _voucher?: string }) => {
      const { error } = await supabase.rpc("activate_pro", args);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await qc.invalidateQueries();
      setVoucher("");
      toast.success("Membership Pro aktif. Seluruh fitur dan Kelas Video kini terbuka.");
    },
    onError: (e) => toast.error(e.message),
  });
  const simulate = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("simulate_membership", { _state: "trial_expired" });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await qc.invalidateQueries();
      toast("Status diubah: trial berakhir.");
    },
    onError: (e) => toast.error(e.message),
  });

  const fmt = (d: string) => new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div>
      <PageTitle title="Membership Pro" desc="Lanjutkan belajar tanpa batas dan buka Kelas Video Tutorial." />

      <div data-testid="membership-status" className={cn("mb-6 rounded-2xl border p-4 text-sm", status === "pro_active" ? "border-halq bg-halq-soft" : status === "trial_active" ? "border-badge-border bg-badge" : "border-khaisyum bg-khaisyum-soft")}>
        {status === "pro_active" && profile?.pro_ends_at ? (
          <p className="flex items-center gap-2 font-semibold"><Crown className="size-4 text-halq" /> Member Pro Aktif sampai {fmt(profile.pro_ends_at)}</p>
        ) : status === "trial_active" ? (
          <p className="font-semibold text-badge-foreground">Sisa Masa Trial: {daysLeft} Hari Lagi</p>
        ) : (
          <p className="font-semibold text-khaisyum">Masa trial {TRIAL_DAYS} hari telah berakhir. Progres Anda tetap tersimpan aman.</p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-2xl border border-border bg-card p-6 shadow-card">
          <h2 className="text-lg font-bold">Pilih paket</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Paket">
            {PLANS.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={plan === p.id} onClick={() => setPlan(p.id)} className={cn("rounded-2xl border-2 p-4 text-left transition-colors", plan === p.id ? "border-primary bg-secondary" : "border-border hover:border-dash")}>
                <span className="text-sm font-semibold text-muted-foreground">{p.name}</span>
                <span className="mt-1 block text-2xl font-extrabold">{p.price}<span className="text-sm font-medium text-muted-foreground">{p.per}</span></span>
                <span className="mt-1 block text-xs text-muted-foreground">{p.note}</span>
              </button>
            ))}
          </div>
          <Button size="lg" className="mt-5 w-full rounded-full" disabled={activate.isPending} onClick={() => activate.mutate({ _plan: plan })}>
            Bayar (Simulasi) & Aktifkan Pro
          </Button>
          <p className="mt-2 text-center text-xs text-muted-foreground">Mode uji: tombol ini mengaktifkan Pro tanpa pembayaran sungguhan.</p>

          <form className="mt-6 border-t border-border pt-5" onSubmit={(e) => { e.preventDefault(); activate.mutate({ _plan: "voucher", _voucher: voucher }); }}>
            <Label htmlFor="voucher">Punya kode voucher?</Label>
            <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <Input id="voucher" value={voucher} onChange={(e) => setVoucher(e.target.value)} placeholder="Masukkan kode" maxLength={40} required />
              <Button type="submit" variant="outline" disabled={activate.isPending}>Tukarkan</Button>
            </div>
          </form>
        </section>

        <aside className="grid content-start gap-4">
          <div className="rounded-2xl bg-primary p-6 text-primary-foreground">
            <h2 className="flex items-center gap-2 text-lg font-bold"><Crown className="size-5 text-gold" /> Yang Anda dapatkan</h2>
            <ul className="mt-4 grid gap-2.5 text-sm">
              {BENEFITS.map((b) => (
                <li key={b} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-gold" /> {b}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-dashed border-dash p-4">
            <h2 className="flex items-center gap-2 text-sm font-bold"><FlaskConical className="size-4" /> Alat uji alur membership</h2>
            <p className="mt-1 text-xs text-muted-foreground">Mengakhiri trial dan Pro akun ini sekarang, untuk melihat layar terkunci.</p>
            <Button variant="outline" size="sm" className="mt-3" disabled={simulate.isPending} onClick={() => simulate.mutate()}>Simulasikan trial berakhir</Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
