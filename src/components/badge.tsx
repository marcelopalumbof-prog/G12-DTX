import { cn } from "@/lib/utils";

const styles = {
  green: "bg-primary-soft text-primary",
  amber: "bg-accent-soft text-[#8a5b14] dark:text-accent",
  red: "bg-danger-soft text-danger",
  gray: "bg-surface-soft text-muted",
} as const;

export function Badge({ children, tone = "green", dot = false }: { children: React.ReactNode; tone?: keyof typeof styles; dot?: boolean }) {
  return (
    <span className={cn("inline-flex min-h-6 items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.72rem] font-extrabold", styles[tone])}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}
