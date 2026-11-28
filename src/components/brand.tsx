import { cn } from "@/lib/utils";

export function Star8({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" fill="currentColor">
      <rect x="14" y="14" width="36" height="36" rx="2" />
      <rect x="14" y="14" width="36" height="36" rx="2" transform="rotate(45 32 32)" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary">
        <Star8 className="size-6 text-gold" />
      </span>
      <span className="leading-tight">
        <span className="block text-base font-extrabold tracking-tight text-foreground">QIRA'A</span>
        <span className="block text-[10px] font-medium text-muted-foreground">by quranmudah.id</span>
      </span>
    </span>
  );
}

export function PageTitle({ title, desc, children }: { title: string; desc?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          <span className="title-underline">{title}</span>
        </h1>
        {desc ? <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{desc}</p> : null}
      </div>
      {children}
    </div>
  );
}
