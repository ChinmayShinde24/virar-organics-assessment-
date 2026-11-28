import { Calendar } from "lucide-react";
import { Link } from "react-router";

const formatDay = (value) => {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const labelize = (value) => {
  if (!value) return "—";
  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const statusClass = (status) => {
  switch (status) {
    case "contacted":
      return "bg-sky-50 text-sky-800 ring-sky-200";
    case "converted":
      return "bg-emerald-50 text-emerald-800 ring-emerald-200";
    case "lost":
      return "bg-red-50 text-red-800 ring-red-200";
    case "new":
    default:
      return "bg-amber-50 text-amber-900 ring-amber-200";
  }
};

const TodaysFollowUps = ({ items = [] }) => {
  const count = items.length;

  return (
    <section className="rounded-2xl bg-card p-5 ring-1 ring-border/70 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-bold tracking-tight text-foreground">
            Today's Follow-up
          </h2>
          <p className="mt-1 text-[14px] text-muted-foreground">
            Scheduled follow-up activities
          </p>
        </div>

        <p className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
          <Calendar className="size-4" />
          {count} {count === 1 ? "follow-up" : "follow-ups"} scheduled
        </p>
      </div>

      {count === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center px-4 py-12 text-center">
          <Calendar className="size-12 text-muted-foreground/45" strokeWidth={1.5} />
          <p className="mt-4 text-[15px] font-medium text-muted-foreground">
            No follow up today
          </p>
        </div>
      ) : (
        <ul className="mt-8 space-y-5">
          {items.map((item) => (
            <li
              key={`${item.leadId}-${item.noteId}`}
              className="rounded-xl border border-border/70 bg-background/60 px-4 py-4 sm:px-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[16px] font-semibold text-foreground">
                    {item.name}
                  </p>
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    {item.email}
                    {item.phone ? ` · ${item.phone}` : ""}
                  </p>
                </div>

                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-semibold ring-1 ${statusClass(item.status)}`}
                >
                  {labelize(item.status)}
                </span>
              </div>

              {item.noteText && (
                <p className="mt-3 text-[14px] text-foreground">{item.noteText}</p>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[12px] font-medium text-muted-foreground">
                  Follow-up: {formatDay(item.followUpDate)}
                </p>
                <Link
                  to="/leads"
                  className="text-[13px] font-semibold text-primary hover:underline"
                >
                  Open leads
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default TodaysFollowUps;
