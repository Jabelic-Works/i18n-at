import { MessageFormat, parseMessage, validate, visit } from "messageformat";
import { DefaultFunctions } from "messageformat/functions";
import { cached } from "./formatter-cache";

type Params = Record<string, string | number>;
type Isolation = "default" | "none";

function compile(text: string, locale: string, bidiIsolation: Isolation) {
  const model = parseMessage(text);
  const names = new Set<string>();
  const declared = new Set<string>();
  const aliases = new Map<string, string>();
  visit(model, {
    declaration(decl) {
      const { name, value } = decl;
      names.add(name);
      const options = decl.type === "input" ? value.functionRef?.options : undefined;
      const usesDeclaration = options && Object.values(options).some(
        (option) => option.type === "variable" && declared.has(option.name),
      );
      declared.add(name);
      if (!usesDeclaration) return;

      // MessageFormat evaluates .input options against raw parameters. Convert
      // dependent inputs to locals, validating before the first rewrite.
      if (!aliases.size) validate(model);
      // Activate the alias after visiting the operand so it still reads $name.
      // '$' cannot occur inside a parsed variable name.
      return () => {
        decl.type = "local";
        decl.name = `$${name}`;
        aliases.set(name, decl.name);
      };
    },
    value(value) {
      if (value.type !== "variable") return;
      names.add(value.name);
      const alias = aliases.get(value.name);
      if (alias) value.name = alias;
    },
    functionRef({ name }) {
      if (!Object.prototype.hasOwnProperty.call(DefaultFunctions, name)) {
        throw new SyntaxError(`Unsupported MF2 function: :${name}`);
      }
    },
    markup() {
      // MessageFormat.format() would silently discard these nodes.
      throw new SyntaxError("MF2 markup requires rich text output");
    },
  });

  const message = new MessageFormat(locale, model, { bidiIsolation });
  return (params: Params) => {
    // The engine copies inputs to a plain object and supports dotted lookups.
    // Shadow missing names so only flat, own parameters can supply values.
    const inputs: Record<string, string | number | undefined> = Object.create(null);
    for (const name of names) inputs[name] = undefined;
    for (const key of Object.getOwnPropertyNames(params)) {
      const name = key.normalize();
      if (names.has(name)) inputs[name] = params[key];
    }
    return message.format(inputs, (error) => {
      throw error;
    });
  };
}

/** Create a text formatter with Unicode bidirectional isolation enabled by default. */
export function createMf2({ bidiIsolation = "default" }: { bidiIsolation?: Isolation } = {}) {
  const forLocale = cached(16, (locale) =>
    cached(64, (text) => compile(text, locale, bidiIsolation)),
  );
  return {
    kind: "mf2",
    format(text: string, locale: string, params: Params = {}) {
      const render =
        text.length > 4096 ? compile(text, locale, bidiIsolation) : forLocale(locale)(text);
      return render(params);
    },
  } as const;
}

/** Opt in to Unicode MessageFormat 2 (MF2) for one translator. */
export const mf2 = createMf2();
