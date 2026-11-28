const INDIA_TZ = "Asia/Kolkata";

/** YYYY-MM-DD for a Date in India calendar */
export const toIndiaDateString = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: INDIA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

/** Start/end UTC instants covering one India calendar day */
export const getIndiaDayRange = (date = new Date()) => {
  const day = toIndiaDateString(date);
  return {
    day,
    start: new Date(`${day}T00:00:00+05:30`),
    end: new Date(`${day}T23:59:59.999+05:30`),
  };
};

/** Start/end UTC instants covering the India calendar month of `date` */
export const getIndiaMonthRange = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: INDIA_TZ,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;

  const start = new Date(`${year}-${month}-01T00:00:00+05:30`);
  const nextMonth =
    month === "12"
      ? `${Number(year) + 1}-01`
      : `${year}-${String(Number(month) + 1).padStart(2, "0")}`;
  const end = new Date(new Date(`${nextMonth}-01T00:00:00+05:30`).getTime() - 1);

  return { year, month, start, end };
};

export { INDIA_TZ };
