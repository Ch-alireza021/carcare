const dayMs = 86_400_000;
const calendar = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
  year: "numeric", month: "numeric", day: "numeric", timeZone: "UTC",
});

export const persianMonths = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
];

export const persianDigits = new Intl.NumberFormat("fa-IR", { useGrouping: false });

export function asciiDateDigits(text: string) {
  return text.replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) & 15));
}

export function persianDateParts(date: Date) {
  const values = calendar.formatToParts(date);
  return {
    year: Number(values.find(({ type }) => type === "year")?.value),
    month: Number(values.find(({ type }) => type === "month")?.value),
    day: Number(values.find(({ type }) => type === "day")?.value),
  };
}

export function persianMonthStart(year: number, month: number) {
  const start = new Date(0);
  start.setUTCFullYear(year + 621, 0, 1);
  const end = new Date(0);
  end.setUTCFullYear(year + 622, 6, 1);
  let low = start.getTime() / dayMs;
  let high = end.getTime() / dayMs;
  const target = year * 12 + month;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    const date = persianDateParts(new Date(middle * dayMs));
    if (date.year * 12 + date.month < target) low = middle + 1;
    else high = middle;
  }
  return new Date(low * dayMs);
}

export function isoCalendarDay(date: Date) {
  return date.toISOString().split("T")[0];
}

export function persianDateText(iso: string) {
  if (!iso) return "";
  const { year, month, day } = persianDateParts(new Date(`${iso}T00:00:00Z`));
  return [year, month, day].map((number) => persianDigits.format(number)).join("/");
}

export function parsePersianDate(text: string) {
  const parts = /^(\d{1,4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(asciiDateDigits(text.trim()));
  if (!parts) return "";
  const [, y, m, d] = parts;
  const year = Number(y), month = Number(m), day = Number(d);
  if (year < 1 || year > 9378 || month < 1 || month > 12 || day < 1 || day > 31) return "";
  const date = new Date(persianMonthStart(year, month).getTime() + (day - 1) * dayMs);
  const result = persianDateParts(date);
  return result.year === year && result.month === month && result.day === day ? isoCalendarDay(date) : "";
}

export function persianMonthDays(year: number, month: number) {
  const start = persianMonthStart(year, month);
  const end = month === 12 ? persianMonthStart(year + 1, 1) : persianMonthStart(year, month + 1);
  const days = Array.from({ length: (end.getTime() - start.getTime()) / dayMs }, (_, index) =>
    isoCalendarDay(new Date(start.getTime() + index * dayMs)));
  return { days, offset: (start.getUTCDay() + 1) % 7 };
}
