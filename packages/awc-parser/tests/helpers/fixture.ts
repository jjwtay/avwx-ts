import { readFileSync } from "node:fs";

/** An answer of the Aviation Weather Center; see the README beside them. */
export function fixture(name: string): string {
  return readFileSync(new URL(`../fixtures/${name}.xml`, import.meta.url), "utf8");
}
