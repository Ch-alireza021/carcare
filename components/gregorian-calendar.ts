import { isoCalendarDay } from "./persian-calendar";

const monthFormat = new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" });
export const gregorianMonths = Array.from({ length: 12 }, (_, month) =>
  monthFormat.format(new Date(Date.UTC(2025, month, 1))));

export function gregorianDateParts(date: Date) {
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

export function gregorianMonthDays(year: number, month: number) {
  const start = new Date(0);
  start.setUTCFullYear(year, month - 1, 1);
  const end = new Date(0);
  end.setUTCFullYear(year, month, 0);
  return {
    offset: start.getUTCDay(),
    days: Array.from({ length: end.getUTCDate() }, (_, index) => {
      const date = new Date(start);
      date.setUTCDate(index + 1);
      return isoCalendarDay(date);
    }),
  };
}
