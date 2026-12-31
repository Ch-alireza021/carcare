const digits = "۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩";

function normalize(value: string) {
  return value.normalize("NFKC").toLowerCase()
    .replace(/[۰-۹٠-٩]/g, (digit) => String(digits.indexOf(digit) % 10))
    .replace(/ي/g, "ی").replace(/ك/g, "ک")
    .replace(/[٬,](?=\d)/g, "").replace(/\u200c/g, " ");
}

export function recordSearchTerms(query: string) {
  return normalize(query).split(/\s+/).filter(Boolean);
}

export function matchesRecordSearch(terms: string[], fields: readonly (string | number | null | undefined)[]) {
  if (!terms.length) return true;
  const text = normalize(fields.join(" "));
  return terms.every((term) => text.includes(term));
}
