export type CurrencyDisplay = "toman" | "rial";

export function parseExpenseAmount(input: string, currency: CurrencyDisplay) {
  const cleaned = input.trim().replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) - (digit >= "۰" ? 0x06f0 : 0x0660))).replace("٫", ".");
  if (currency === "rial") return /^\d{1,15}$/.test(cleaned) ? cleaned : null;
  if (!/^\d{1,14}(?:\.\d)?$/.test(cleaned)) return null;

  const [whole, fraction = "0"] = cleaned.split(".");
  return (BigInt(whole) * BigInt(10) + BigInt(fraction)).toString();
}

export function expenseInputAmount(rials: string, currency: CurrencyDisplay) {
  if (currency === "rial") return rials;
  const amount = BigInt(rials);
  const ten = BigInt(10);
  const fraction = amount % ten;
  return `${amount / ten}${fraction ? `.${fraction}` : ""}`;
}

export function displayExpenseAmount(rials: bigint, currency: CurrencyDisplay, locale: string) {
  const number = new Intl.NumberFormat(locale);
  if (currency === "rial") return number.format(rials);
  const ten = BigInt(10);
  const remainder = rials % ten;
  const separator = number.formatToParts(0.1).find((part) => part.type === "decimal")?.value ?? ".";
  return number.format(rials / ten) + (remainder ? separator + number.format(remainder) : "");
}
