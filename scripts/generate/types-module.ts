/** Generates a target's TypeScript types from its schema with `@xmlez/xsd-codegen`. */
import path from "node:path";

import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { generateTypesFromXsd } from "@xmlez/xsd-codegen";

import { corrected } from "./corrections.ts";
import type { GenerateTarget } from "./targets.ts";
import { vendoredSchemaLoader } from "./vendored-schemas.ts";
import { checkWarnings } from "./warnings.ts";

/** The types module of `target`. Throws when its schema has a warning that is not known. */
export async function generateTypesModule(target: GenerateTarget, root: string): Promise<string> {
  const read = vendoredSchemaLoader(path.join(root, "schemas"));
  const load = async (location: string): Promise<string> => {
    const schema = await read(location);
    return location === target.schema ? corrected(location, schema, target.corrections) : schema;
  };
  const adapter = fastXmlParserAdapter;
  const { code, diagnostics } = await generateTypesFromXsd(target.schema, { adapter, load });
  checkWarnings(target.schema, diagnostics, target.knownWarnings);
  return code;
}
