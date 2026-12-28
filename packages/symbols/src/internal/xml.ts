const ENTITIES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

/** `text` for XML, inside an element or an attribute. */
export const escaped = (text: string): string =>
  text.replace(/[&<>"]/g, (one) => ENTITIES[one] ?? one);

export const capitalized = (text: string): string =>
  `${text.slice(0, 1).toUpperCase()}${text.slice(1)}`;

/** `changed` as text that does not depend on the order of its colors. */
export const colorKey = (changed: object): string =>
  JSON.stringify(Object.entries(changed).toSorted(([a], [b]) => (a < b ? -1 : 1)));
