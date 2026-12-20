import type { InterpolationFormat } from "./config";
import type { Messages } from "./types";

export type AdapterOptions<
  M extends Messages,
  Format extends InterpolationFormat | undefined = InterpolationFormat | undefined,
> = {
  messages: M;
  locale: keyof M & string;
} & (undefined extends Format ? { interpolationFormat?: Format } : { interpolationFormat: Format });

// Infer the complete input, including unions, while checking option names on literals.
export type StrictOptions<M extends Messages, Input> = AdapterOptions<M> &
  Input &
  Record<Exclude<keyof Input, keyof AdapterOptions<M>>, never>;

// Existing options objects can also carry application metadata.
export type KnownOptions<M extends Messages, Input> = AdapterOptions<M> &
  Pick<Input, keyof Input & keyof AdapterOptions<M>>;
