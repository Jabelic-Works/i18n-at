type Params = Record<string, string | number>;
type Context = {
  params: Params;
  rules: Intl.PluralRules;
  numbers: Intl.NumberFormat;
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
        return typeof input === "number" ? ctx.numbers.format(input) : input;
      };
    }

    expect(",");
    space();
    const kind = identifier();
    if (kind !== "plural" && kind !== "select") fail(`unsupported argument type ${kind}`);
    space();
    expect(",");
    space();
    let offset = 0;
    if (kind === "plural" && take("offset:")) {
      space();
      offset = numeric();
      if (offset < 0) fail("negative offset");
      if (!space()) fail("expected whitespace after offset");
    }
    const branches = new Map<string | number, Render>();
    while (!take("}")) {
      const key = kind === "plural" && take("=") ? numeric() : identifier();
      if (
        kind === "plural" &&
        typeof key === "string" &&
        !["zero", "one", "two", "few", "many", "other"].includes(key)
      ) {
        fail(`unknown plural category ${key}`);
      }
      if (branches.has(key)) fail(`duplicate selector ${key}`);
      space();
      expect("{");
      branches.set(key, message(depth + 1, kind === "plural"));
      space();
    }
    const other = branches.get("other") ?? fail(`missing other for ${name}`);
    return (ctx) => {
      const input = value(ctx);
      if (kind === "select") {
        if (typeof input !== "string") throw new TypeError(`Expected string for select: ${name}`);
        return (branches.get(input) ?? other)(ctx);
      }
      if (typeof input !== "number") throw new TypeError(`Expected number for plural: ${name}`);
      const adjusted = input - offset;
      if (!Number.isFinite(adjusted)) throw new TypeError(`Invalid adjusted plural: ${name}`);
      const branch = branches.get(input) ?? branches.get(ctx.rules.select(adjusted)) ?? other;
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
        parts.push(char === "{" ? argument(depth) : (ctx, n = 0) => ctx.numbers.format(n));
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

// Keep repeated renders cheap without retaining parameter values or an unbounded
// number of dynamic messages across server requests.
function cached<T>(limit: number, create: (key: string) => T) {
  const values = new Map<string, T>();
  return (key: string) => {
    const hit = values.get(key);
    if (hit !== undefined) return hit;
    const result = create(key);
    if (values.size >= limit) values.clear();
    values.set(key, result);
    return result;
  };
}

const patternFor = cached(256, compile);
const formatsFor = cached(16, (locale) => ({
  numbers: new Intl.NumberFormat(locale),
  rules: new Intl.PluralRules(locale),
}));

/** Pass this formatter to getI18n or a framework adapter to enable ICU MessageFormat 1. */
export const icu = {
  kind: "icu",
  format(text: string, locale: string, params: Params = {}) {
    // Avoid holding unusually large, one-off patterns in the shared cache.
    const render = text.length > 4096 ? compile(text) : patternFor(text);
    return render({ ...formatsFor(locale), params });
  },
} as const;
