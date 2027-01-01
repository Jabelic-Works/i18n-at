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
}
