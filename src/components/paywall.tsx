import { Link } from "@tanstack/react-router";
import { Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TRIAL_DAYS } from "@/lib/membership";

export function Paywall() {
  return (
    <div className="grid min-h-[70vh] place-items-center px-4" data-testid="paywall">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-card">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-badge">
          <Lock className="size-7 text-badge-foreground" />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight">Masa trial {TRIAL_DAYS} hari Anda telah berakhir</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Terima kasih sudah belajar bersama QIRA'A. Fitur belajar dan dashboard capaian terkunci sementara. Aktifkan Membership Pro untuk melanjutkan.
        </p>
        <p className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-secondary px-3 py-2 text-sm font-medium text-secondary-foreground">
          <ShieldCheck className="size-4" /> Seluruh progres Anda tetap tersimpan aman
        </p>
        <Button asChild size="lg" className="mt-6 w-full rounded-full">
          <Link to="/membership">Aktivasi Membership Pro</Link>
        </Button>
      </div>
    </div>
  );
}
