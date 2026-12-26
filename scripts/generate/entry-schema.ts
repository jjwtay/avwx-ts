/**
 * A bulletin of WMO holds reports of any schema, and a report is only known when its schema is loaded.
 * So types are generated from a schema of our own, which imports both.
 */

/** A schema to import, with its target namespace. */
export interface ImportedSchema {
  readonly namespace: string;
  /** Its URL. It and its imports are read from `schemas/`, or downloaded. */
  readonly location: string;
}

/** The text of a schema that imports `schemas` and has nothing else. */
export function entrySchema(schemas: readonly ImportedSchema[]): string {
  const imports = schemas.map(
    ({ namespace, location }) =>
      `  <import namespace="${namespace}" schemaLocation="${location}"/>\n`,
  );
  return `<schema xmlns="http://www.w3.org/2001/XMLSchema">\n${imports.join("")}</schema>\n`;
}
