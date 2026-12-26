/** What IWXXM writes for a value that is missing: the reason, which can be left out. */
interface Nil {
  readonly nil: true;
  readonly nilReason?: string;
}

/** `value`, or `undefined` when it is only said why it is missing. */
export function given<T extends object>(value: T | undefined): Exclude<T, Nil> | undefined {
  return value === undefined || "nil" in value ? undefined : (value as Exclude<T, Nil>);
}

/** The code at the end of a link to a register of WMO: `BKN` of `http://codes.wmo.int/…/BKN`. */
export function codeOf(link: { readonly href?: string } | undefined): string | undefined {
  const code = link?.href?.replace(/^.*[/#]/, "");
  return code === "" ? undefined : code;
}

/** Why a value is missing, such as `unknown`, without the register that the reason is in. */
export function reasonOf(value: object | undefined): string | undefined {
  return value !== undefined && "nilReason" in value && typeof value.nilReason === "string"
    ? value.nilReason.replace(/^.*[/#]/, "")
    : undefined;
}
