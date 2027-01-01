import { cached } from "./formatter-cache";
import { dateTimeOptions, numberOptions } from "./mf1-formats";

type Params = Record<string, string | number>;
type Context = {
  params: Params;
  formats: ReturnType<typeof localeFormats>;
};
type Render = (context: Context, pound?: number) => string;

// Parse every branch before reading any values. Only the selected branch renders.
function compile(pattern: string): Render {
  let pos = 0;

  function fail(reason: string): never {
    throw new SyntaxError(`Invalid ICU message at ${pos}: ${reason}`);
  }

  function take(token: string) {
    if (!pattern.startsWith(token, pos)) return false;
    pos += token.length;
    return true;
  }

  function expect(token: string) {
    if (!take(token)) fail(`expected ${token}`);
  }

  function read(regex: RegExp, expected: string) {
    regex.lastIndex = pos;
    const token = regex.exec(pattern)?.[0] ?? fail(`expected ${expected}`);
    pos += token.length;
    return token;
  }

  const space = () => read(/\p{Pattern_White_Space}*/uy, "whitespace");
  const identifier = () => read(/[^\p{Pattern_Syntax}\p{Pattern_White_Space}]+/uy, "identifier");

  function numeric() {
    const n = Number(read(/[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/y, "number"));
    return Number.isFinite(n) ? n : fail("non-finite number");
  }

  // A style consumes the rest of a simple argument. Only choices open branches.
  function readStyle() {
    if (take("}")) return "";
    expect(",");
    space();
    const skeleton = take("::");
    if (skeleton) space();
    const style = read(/[^\p{Pattern_White_Space}{},]+/uy, "style");
    space();
    expect("}");
    return skeleton ? `::${style}` : style;
  }

  function argument(depth: number): Render {
    space();
    const name = identifier();
    space();
    function value({ params }: Context) {
      if (!params || !Object.prototype.hasOwnProperty.call(params, name)) {
        throw new Error(`Missing interpolation parameter: ${name}`);
      }
      const input = params[name];
      if (typeof input === "string" || Number.isFinite(input)) return input;
      throw new TypeError(`Invalid interpolation parameter: ${name}`);
    }
    if (take("}")) {
      return (ctx) => {
        const input = value(ctx);
        return typeof input === "number" ? ctx.formats.plainNumber.format(input) : input;
      };
    }

    expect(",");
    space();
    const kind = identifier();
    space();
    if (kind === "number" || kind === "date" || kind === "time") {
      const style = readStyle() || (kind === "number" ? "" : "medium");
      const options = kind === "number" ? numberOptions(style) : dateTimeOptions(kind, style);
      if (!options) fail(`unsupported ${kind} style ${style}`);
      return (ctx) => {
        const input = value(ctx);
        if (typeof input !== "number") throw new TypeError(`Expected number for ${kind}: ${name}`);
        if (kind !== "number" && Math.abs(input) > 8_640_000_000_000_000) {
          throw new TypeError(`Invalid timestamp for ${kind}: ${name}`);
        }
        return ctx.formats[kind](style).format(input);
      };
    }
    const isPlural = kind === "plural" || kind === "selectordinal";
    if (!isPlural && kind !== "select") fail(`unsupported argument type ${kind}`);
    expect(",");
    space();
    let offset = 0;
    if (isPlural && take("offset:")) {
      space();
      offset = numeric();
      if (offset < 0) fail("negative offset");
      if (!space()) fail("expected whitespace after offset");
    }
    const branches = new Map<string | number, Render>();
    while (!take("}")) {
      const key = isPlural && take("=") ? numeric() : identifier();
      if (
        isPlural &&
        typeof key === "string" &&
        !["zero", "one", "two", "few", "many", "other"].includes(key)
      ) {
        fail(`unknown plural category ${key}`);
      }
      if (branches.has(key)) fail(`duplicate selector ${key}`);
      space();
      expect("{");
      branches.set(key, message(depth + 1, isPlural));
      space();
    }
    const other = branches.get("other") ?? fail(`missing other for ${name}`);
    return (ctx) => {
      const input = value(ctx);
      if (kind === "select") {
        if (typeof input !== "string") throw new TypeError(`Expected string for select: ${name}`);
        return (branches.get(input) ?? other)(ctx);
      }
      if (typeof input !== "number") throw new TypeError(`Expected number for ${kind}: ${name}`);
      const adjusted = input - offset;
      if (!Number.isFinite(adjusted)) throw new TypeError(`Invalid adjusted ${kind}: ${name}`);
      const branch =
        branches.get(input) ?? branches.get(ctx.formats[kind].select(adjusted)) ?? other;
      return branch(ctx, adjusted);
    };
  }

  function message(depth: number, plural: boolean): Render {
    if (depth > 64) fail("nesting too deep");
    const parts: (string | Render)[] = [];
    let literal = "";
    let quoted = false;
    while (pos < pattern.length) {
      const char = pattern[pos];
      if (!quoted && char === "}") break;
      pos++;
      if (char === "'") {
        if (take("'")) literal += "'";
        else if (
          quoted ||
          pattern[pos] === "{" ||
          pattern[pos] === "}" ||
          (plural && pattern[pos] === "#")
        ) {
          quoted = !quoted;
        } else literal += "'";
      } else if (quoted || (char !== "{" && !(plural && char === "#"))) {
        literal += char;
      } else {
        if (literal) parts.push(literal);
        literal = "";
        parts.push(char === "{" ? argument(depth) : (ctx, n = 0) => ctx.formats.plainNumber.format(n));
      }
    }
    if (depth) expect("}");
    else if (pos !== pattern.length) fail("unexpected }");
    if (literal) parts.push(literal);
    return (ctx, n) =>
      parts.map((part) => (typeof part === "string" ? part : part(ctx, n))).join("");
  }

  return message(0, false);
}

// The compiled pattern gets its locale and time zone from the render context.
const patternFor = cached(256, compile);

function localeFormats(locale: string, timeZone: string) {
  let plainNumber: Intl.NumberFormat | undefined;
  let cardinal: Intl.PluralRules | undefined;
  let ordinal: Intl.PluralRules | undefined;
  const dates = (kind: "date" | "time") =>
    cached(8, (style) =>
      new Intl.DateTimeFormat(locale, { timeZone, ...dateTimeOptions(kind, style) }),
    );
  return {
    get plainNumber() {
      return (plainNumber ??= new Intl.NumberFormat(locale));
    },
    number: cached(16, (style) => new Intl.NumberFormat(locale, numberOptions(style))),
    date: dates("date"),
    time: dates("time"),
    get plural() {
      return (cardinal ??= new Intl.PluralRules(locale));
    },
    get selectordinal() {
      return (ordinal ??= new Intl.PluralRules(locale, { type: "ordinal" }));
    },
  };
}

/** Format Unix timestamps in milliseconds in a fixed time zone, defaulting to UTC. */
export function createMf1({ timeZone = "UTC" }: { timeZone?: string } = {}) {
  // Validate once at creation. A formatter owns its locale caches across renders.
  const zone = timeZone === "UTC"
    ? timeZone
    : new Intl.DateTimeFormat("en", { timeZone }).resolvedOptions().timeZone;
  const formatsFor = cached(16, (locale) => localeFormats(locale, zone));
  return {
    kind: "mf1",
    format(text: string, locale: string, params: Params = {}) {
      // Braces can start arguments or syntax errors. Doubled apostrophes need decoding.
      if (!/[{}]|''/.test(text)) return text;
      // Avoid holding unusually large, one-off patterns in the shared cache.
      const render = text.length > 4096 ? compile(text) : patternFor(text);
      return render({ formats: formatsFor(locale), params });
    },
  } as const;
}

/** Pass this formatter to getI18n or a framework adapter to enable ICU MessageFormat 1 (MF1). */
export const mf1 = createMf1();
