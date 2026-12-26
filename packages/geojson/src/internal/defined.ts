/** `T` without `undefined`: what can be `undefined` can be left out instead. */
export type Defined<T> = {
  readonly [K in keyof T as undefined extends T[K] ? never : K]: T[K];
} & {
  readonly [K in keyof T as undefined extends T[K] ? K : never]?: Exclude<T[K], undefined>;
};

/** `values` without those that are `undefined`, so that a property is there only with a value. */
export function defined<T extends object>(values: T): Defined<T> {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined),
  ) as Defined<T>;
}

/** `values`, or `undefined` when there are none. */
export function some<T>(values: readonly T[] | undefined): readonly T[] | undefined {
  return values === undefined || values.length === 0 ? undefined : values;
}

/** `text`, or `undefined` when it is empty. */
export function filled(text: string | undefined): string | undefined {
  return text === "" ? undefined : text;
}
