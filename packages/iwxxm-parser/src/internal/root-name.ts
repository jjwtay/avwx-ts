import { getAttributes, getTagName, type XmlElement } from "@xmlez/adapter";

/** The name of the root element: `{namespace-uri}name`, or as written when it has no namespace. */
export function rootName(root: XmlElement): string {
  const tag = getTagName(root);
  const colon = tag.indexOf(":");
  const declaration = colon === -1 ? "@_xmlns" : `@_xmlns:${tag.slice(0, colon)}`;
  const attributes: Readonly<Record<string, string>> = getAttributes(root);
  const namespace = attributes[declaration] ?? attributes[declaration.slice(2)];
  return namespace ? `{${namespace}}${tag.slice(colon + 1)}` : tag;
}
