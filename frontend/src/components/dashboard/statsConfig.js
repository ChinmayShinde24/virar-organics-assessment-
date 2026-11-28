import { IndianRupee, ShoppingBag, Users } from "lucide-react";

export const formatPrice = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

/** Admin overview cards only — follow-ups are shown as a list below */
export const buildStatCards = (stats) => [
  {
    key: "ordersToday",
    label: "Orders today",
    hint: "Created today (IST)",
    value: stats ? String(stats.ordersToday ?? 0) : "—",
    icon: ShoppingBag,
    tone: "green",
  },
  {
    key: "revenueThisMonth",
    label: "Revenue this month",
    hint: "Paid orders only",
    value: stats ? formatPrice(stats.revenueThisMonth) : "—",
    icon: IndianRupee,
    tone: "emerald",
  },
  {
    key: "newLeads",
    label: "Number of new leads",
    hint: "All bulk enquiries",
    value: stats ? String(stats.newLeads ?? 0) : "—",
    icon: Users,
    tone: "sky",
  },
];

export const toneClasses = {
  green: {
    iconWrap: "bg-primary/10 text-primary",
    value: "text-primary",
  },
  emerald: {
    iconWrap: "bg-emerald-500/10 text-emerald-700",
    value: "text-emerald-800",
  },
  sky: {
    iconWrap: "bg-sky-500/10 text-sky-700",
    value: "text-sky-800",
  },
  amber: {
    iconWrap: "bg-amber-500/10 text-amber-800",
    value: "text-amber-900",
  },
};
