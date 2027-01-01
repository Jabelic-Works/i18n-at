import type { MessageNode } from "./types";
import { DEFAULT_INTERPOLATION_FORMAT, type InterpolationFormat } from "./config";

export function getValueFromPath(obj: MessageNode | undefined, path: string): string | undefined {
  if (!obj) return undefined;

  const keys = path.split(".");
  const result = keys.reduce<string | MessageNode | undefined>((current, key) => {
    if (current === undefined || typeof current === "string") {
      return undefined; // 値が見つからないか、文字列に対してさらにアクセスしようとしている
    }
    return Object.prototype.hasOwnProperty.call(current, key) ? current[key] : undefined;
  }, obj);

  return typeof result === "string" ? result : undefined;
}

const placeholders = {
  legacy: /(?<!\{)\{(?!\$)([^{}\s]+)\}/g,
  intl: /(?<!\{)\{\$([^{}\s]+)\}/g,
  double: /\{\{([^{}\s]+)\}\}/g,
};

export function interpolateMessage(
  text: string,
  params?: Record<string, string | number>,
  format: InterpolationFormat = DEFAULT_INTERPOLATION_FORMAT,
): string {
  if (format === "none" || !text.includes("{")) return text;

  return text.replace(placeholders[format], (_, name: string) => {
    if (!params || !Object.prototype.hasOwnProperty.call(params, name)) {
      throw new Error(`Missing interpolation parameter: ${name}`);
    }
    const value = params[name];
    if (typeof value !== "string" && typeof value !== "number") {
      throw new TypeError(`Invalid interpolation parameter: ${name}`);
    }
    return String(value);
  });
}
