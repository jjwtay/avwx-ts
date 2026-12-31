import { getAttributes, getTagName, type XmlElement } from "@xmlez/adapter";

/**
 * The name of an element: `{namespace-uri}name`, or as written when it has no namespace.
 *
 * @param parents - The elements that it is in, the nearest first. A root has none.
 */
export function nameOf(element: XmlElement, ...parents: readonly XmlElement[]): string {
  const tag = getTagName(element);
  const colon = tag.indexOf(":");
  const declaration = colon === -1 ? "@_xmlns" : `@_xmlns:${tag.slice(0, colon)}`;
  const namespace = [element, ...parents]
    .map((one): string | undefined => {
      const attributes: Readonly<Record<string, string>> = getAttributes(one);
      return attributes[declaration] ?? attributes[declaration.slice(2)];
    })
    .find((declared) => declared !== undefined);
  return namespace ? `{${namespace}}${tag.slice(colon + 1)}` : tag;
}
