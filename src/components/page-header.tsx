import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <header className="mb-5 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-1 font-display text-3xl font-semibold leading-tight sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export function StatCard({ icon: Icon, label, value, detail, tone = "green" }: { icon: LucideIcon; label: string; value: string | number; detail?: string; tone?: "green" | "amber" | "red" | "gray" }) {
  const toneClass = {
    green: "bg-primary-soft text-primary",
    amber: "bg-accent-soft text-[#8a5b14] dark:text-accent",
    red: "bg-danger-soft text-danger",
    gray: "bg-surface-soft text-muted",
  }[tone];

  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold text-muted">{label}</p>
          <strong className="mt-1 block font-display text-3xl font-semibold">{value}</strong>
          {detail && <p className="mt-1 truncate text-xs font-semibold text-muted">{detail}</p>}
        </div>
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", toneClass)}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}

export function ProgressRing({ value, size = 120, stroke = 10, label }: { value: number; size?: number; stroke?: number; label?: string }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-black/10 dark:text-white/10" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="text-primary transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-center">
        <span>
          <strong className="block font-display text-2xl font-semibold">{Math.round(value)}%</strong>
          {label && <span className="block text-[0.65rem] font-bold text-muted">{label}</span>}
        </span>
      </span>
    </div>
  );
}
