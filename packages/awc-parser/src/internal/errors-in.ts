import { getChildren, getTagName, isXmlText, type XmlElement } from "@xmlez/adapter";

function childrenNamed(parent: XmlElement, name: string): readonly XmlElement[] {
  return getChildren(parent).filter(
    (node): node is XmlElement => !isXmlText(node) && getTagName(node) === name,
  );
}

const textOf = (element: XmlElement): string =>
  getChildren(element)
    .map((node) => (isXmlText(node) ? node["#text"] : ""))
    .join("")
    .trim();

/**
 * The errors in `root`, or `undefined` when it has data or is another document. AWC leaves out the
 * data then, and most of what the schema requires.
 */
export function errorsIn(root: XmlElement): readonly string[] | undefined {
  if (getTagName(root) !== "response" || childrenNamed(root, "data").length > 0) {
    return undefined;
  }
  return childrenNamed(root, "errors")
    .flatMap((errors) => childrenNamed(errors, "error"))
    .map(textOf);
}
