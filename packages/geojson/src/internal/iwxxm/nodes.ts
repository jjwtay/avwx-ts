/** Reads the elements that the schema of IWXXM leaves open, so that they are not parsed any further. */
import type { AssociationRoleType } from "@avwx-ts/iwxxm";

import type { Quantity } from "./quantities.js";

export type XmlNode = NonNullable<AssociationRoleType["content"]>[number];

const ATTRIBUTES = ":@";
const TEXT = "#text";

/** The name of an element without its prefix, or `#text` for a text. */
export const nameOf = (node: XmlNode): string =>
  (Object.keys(node).find((key) => key !== ATTRIBUTES) ?? "").replace(/^.*:/, "");

export function childrenOf(node: XmlNode): readonly XmlNode[] {
  const [, children] = Object.entries(node).find(([key]) => key !== ATTRIBUTES) ?? [];
  return Array.isArray(children) ? (children as readonly XmlNode[]) : [];
}

/** The text of an element, without the space around it, or `undefined` when there is none. */
export function textOf(node: XmlNode | undefined): string | undefined {
  const text = (node === undefined ? [] : childrenOf(node))
    .map((child) => (child as { readonly [TEXT]?: unknown })[TEXT])
    .filter((part) => typeof part === "string")
    .join("")
    .trim();
  return text === "" ? undefined : text;
}

export function attributeOf(node: XmlNode, name: string): string | undefined {
  const attributes = (node as { readonly [ATTRIBUTES]?: Readonly<Record<string, unknown>> })[
    ATTRIBUTES
  ];
  const [, value] =
    Object.entries(attributes ?? {}).find(
      ([key]) => key.replace(/^@_/, "").replace(/^.*:/, "") === name,
    ) ?? [];
  return typeof value === "string" ? value : undefined;
}

/** All elements in `nodes` with one of `names`, at any depth, but not in one another. */
export function elementsIn(
  nodes: readonly XmlNode[],
  ...names: readonly string[]
): readonly XmlNode[] {
  return nodes.flatMap((node) =>
    names.includes(nameOf(node)) ? [node] : elementsIn(childrenOf(node), ...names),
  );
}

/** The text of the first element with `name` in `nodes`, at any depth. */
export const textIn = (nodes: readonly XmlNode[], name: string): string | undefined =>
  textOf(elementsIn(nodes, name)[0]);

export const numbersOf = (node: XmlNode): readonly number[] =>
  (textOf(node) ?? "").split(/\s+/).filter(Boolean).map(Number);

/** The first quantity in `nodes` with `name`, or `undefined` when there is none, or no value. */
export function quantityIn(nodes: readonly XmlNode[], name: string): Quantity | undefined {
  const [node] = elementsIn(nodes, name);
  const value = textOf(node);
  const uom = node && attributeOf(node, "uom");
  return value === undefined ? undefined : { value, ...(uom === undefined ? {} : { uom }) };
}
