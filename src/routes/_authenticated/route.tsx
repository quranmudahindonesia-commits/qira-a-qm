import { createFileRoute, Link, Outlet, redirect, useLocation, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, Brain, Crown, LayoutDashboard, LogOut, Mic, PlayCircle } from "lucide-react";
import { Logo } from "@/components/brand";
import { Paywall } from "@/components/paywall";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/use-profile";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: AppLayout,
});

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/tahsin", label: "Tahsin", icon: Mic },
  { to: "/mushaf", label: "Mushaf", icon: BookOpen },
  { to: "/hafalan", label: "Hafalan", icon: Brain },
  { to: "/kelas", label: "Kelas Video", icon: PlayCircle },
] as const;

function AppLayout() {
  const { profile, status, daysLeft, isLoading, error } = useProfile();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  const openWhenExpired = pathname.startsWith("/membership") || pathname.startsWith("/kelas");
  const locked = status === "trial_expired" && !openWhenExpired;

  const badge =
    status === "pro_active" ? (
      <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground"><Crown className="size-3.5" /> Member Pro</span>
    ) : status === "trial_active" ? (
      <span className="rounded-full border border-badge-border bg-badge px-2.5 py-1 text-xs font-semibold text-badge-foreground">Trial: {daysLeft} hari lagi</span>
    ) : status === "trial_expired" ? (
      <span className="rounded-full bg-khaisyum-soft px-2.5 py-1 text-xs font-semibold text-khaisyum">Trial berakhir</span>
    ) : null;

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-border bg-card p-4 lg:flex">
        <Link to="/dashboard" className="px-2 py-2"><Logo /></Link>
        <nav className="mt-6 grid gap-1" aria-label="Menu utama">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted" activeProps={{ className: "bg-secondary text-secondary-foreground" }}>
              <n.icon className="size-4.5" /> {n.label}
            </Link>
          ))}
          <Link to="/membership" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted" activeProps={{ className: "bg-secondary text-secondary-foreground" }}>
            <Crown className="size-4.5" /> Membership
          </Link>
        </nav>
        <div className="mt-auto grid gap-3 rounded-2xl bg-muted p-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{profile?.name || "Pengguna"}</p>
            <p className="truncate text-xs text-muted-foreground">{profile?.email}</p>
          </div>
          {badge}
          <button onClick={signOut} className="flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground"><LogOut className="size-3.5" /> Keluar</button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border bg-card/95 px-4 py-3 backdrop-blur lg:hidden">
          <Link to="/dashboard" className="min-w-0"><Logo /></Link>
          <div className="flex shrink-0 items-center gap-2">
            <Link to="/membership">{badge}</Link>
            <button onClick={signOut} aria-label="Keluar" className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted"><LogOut className="size-4" /></button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12 lg:pt-8">
          {isLoading ? (
            <p className="py-20 text-center text-sm text-muted-foreground">Memuat…</p>
          ) : error || !status ? (
            <p role="alert" className="py-20 text-center text-sm text-target">Profil tidak dapat dimuat. Muat ulang halaman ini.</p>
          ) : locked ? (
            <Paywall />
          ) : (
            <Outlet />
          )}
        </main>

        <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-card lg:hidden" aria-label="Menu utama">
          {NAV.map((n) => {
            const active = pathname.startsWith(n.to);
            return (
              <Link key={n.to} to={n.to} className={cn("flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium", active ? "text-primary" : "text-muted-foreground")}>
                <n.icon className="size-5" /> {n.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
