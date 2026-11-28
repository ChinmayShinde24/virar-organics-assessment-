import { toneClasses } from "./statsConfig";

const StatCard = ({ label, hint, value, icon: Icon, tone = "green" }) => {
  const colors = toneClasses[tone] || toneClasses.green;

  return (
    <article className="group relative overflow-hidden rounded-2xl bg-card/95 p-5 shadow-[0_12px_36px_-28px_oklch(0.35_0.04_150/0.45)] ring-1 ring-border/70 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-28px_oklch(0.35_0.05_150/0.55)] sm:p-6">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-primary/35 to-transparent opacity-70"
        aria-hidden
      />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
            {label}
          </p>
          {hint && (
            <p className="mt-1 text-[12px] text-muted-foreground/90">{hint}</p>
          )}
        </div>

        {Icon && (
          <span
            className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${colors.iconWrap}`}
          >
            <Icon className="size-5" strokeWidth={2} />
          </span>
        )}
      </div>

      <p
        className={`mt-5 text-[30px] font-bold tracking-tight sm:text-[32px] ${colors.value}`}
      >
        {value}
      </p>
    </article>
  );
};

export default StatCard;
