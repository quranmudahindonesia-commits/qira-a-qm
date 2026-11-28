import { splitTarget } from "@/lib/tahsin";
import { cn } from "@/lib/utils";

/** Teks Arab dengan huruf target berwarna merah. */
export function TargetText({ text, pattern, className }: { text: string; pattern: string; className?: string }) {
  return (
    <span className={cn("arabic", className)} lang="ar">
      {splitTarget(text, pattern).map((s, i) =>
        s.hit ? (
          <span key={i} className="text-target">
            {s.text}
          </span>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </span>
  );
}
