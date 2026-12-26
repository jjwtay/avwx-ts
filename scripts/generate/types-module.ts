/** Generates a target's TypeScript types from its schema with `@xmlez/xsd-codegen`. */
import path from "node:path";

import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { generateTypesFromXsd } from "@xmlez/xsd-codegen";

import { corrected } from "./corrections.ts";
import { DOWNLOADED_SCHEMAS, downloadedSchema, schemaCacheDir } from "./downloaded-schemas.ts";
import { entrySchema } from "./entry-schema.ts";
import type { GenerateTarget } from "./targets.ts";
import { vendoredSchemaLoader } from "./vendored-schemas.ts";
import { checkWarnings } from "./warnings.ts";

/** Reads a schema from its committed copy, or downloads one that has none. */
function schemaLoader(root: string): (location: string) => Promise<string> {
  const vendored = vendoredSchemaLoader(path.join(root, "schemas"));
  return async (location) => {
    const sha256 = DOWNLOADED_SCHEMAS[location];
    return sha256 === undefined
      ? vendored(location)
      : downloadedSchema(location, sha256, schemaCacheDir(root));
  };
}

/** The types module of `target`. Throws when its schema has a warning that is not known. */
export async function generateTypesModule(target: GenerateTarget, root: string): Promise<string> {
  const { name, schema, corrections, options, knownWarnings } = target;
  const entry = typeof schema === "string" ? schema : `${name}.xsd`;
  const read = schemaLoader(root);
  const load = async (location: string): Promise<string> => {
    if (location === entry && typeof schema !== "string") {
      return entrySchema(schema);
    }
    const own = corrections.filter((correction) => (correction.location ?? entry) === location);
    return corrected(location, await read(location), own);
  };
  const adapter = fastXmlParserAdapter;
  const { code, diagnostics } = await generateTypesFromXsd(entry, { ...options, adapter, load });
  checkWarnings(entry, diagnostics, knownWarnings);
  return code;
}
