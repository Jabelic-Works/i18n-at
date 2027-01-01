// Older Intl implementations ignore roundingMode and use their default rounding.
const rounding = { roundingMode: "halfEven" } as const;

export function numberOptions(style: string): Intl.NumberFormatOptions | undefined {
  switch (style) {
    case "":
      return { ...rounding, style: "decimal" };
    case "integer":
      return { ...rounding, maximumFractionDigits: 0 };
    case "percent":
      return { ...rounding, style: "percent" };
  }
  const currency = /^::currency\/([A-Za-z]{3})$/.exec(style)?.[1];
  if (currency) return { ...rounding, style: "currency", currency: currency.toUpperCase() };
}

export function dateTimeOptions(kind: "date" | "time", style: string) {
  switch (style) {
    case "short":
    case "medium":
    case "long":
    case "full":
      return kind === "date" ? ({ dateStyle: style } as const) : ({ timeStyle: style } as const);
  }
}
