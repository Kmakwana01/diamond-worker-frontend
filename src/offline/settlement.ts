export type SettlementBounds = { periodStart: string; periodEnd: string };

function validDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function settlementBounds(
  fields: Record<string, string>,
): SettlementBounds | undefined {
  if (fields.periodStart && fields.periodEnd) {
    const { periodStart, periodEnd } = fields;
    if (
      !validDay(periodStart) ||
      !validDay(periodEnd) ||
      periodStart > periodEnd
    )
      return;
    return { periodStart, periodEnd };
  }
  const period = (fields.period || "").trim();
  const month = /^(\d{4})-(\d{2})$/.exec(period);
  if (month) {
    const year = Number(month[1]),
      number = Number(month[2]);
    if (number < 1 || number > 12) return;
    const last = new Date(Date.UTC(year, number, 0)).getUTCDate();
    return {
      periodStart: `${month[1]}-${month[2]}-01`,
      periodEnd: `${month[1]}-${month[2]}-${String(last).padStart(2, "0")}`,
    };
  }
  const range = /^(\d{4}-\d{2}-\d{2})\s*[–-]\s*(\d{4}-\d{2}-\d{2})$/.exec(
    period,
  );
  if (range && validDay(range[1]) && validDay(range[2]) && range[1] <= range[2])
    return { periodStart: range[1], periodEnd: range[2] };
}
