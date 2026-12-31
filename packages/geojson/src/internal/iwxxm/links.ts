import type { IwxxmDocument, IwxxmReport } from "@avwx-ts/iwxxm";

/** An object of a report, or one of its lists. */
type Part = Readonly<Record<string, unknown>>;

const isPart = (value: unknown): value is Part => typeof value === "object" && value !== null;

/** An element, and the names that a property can have it under. */
type Target = Part;

/** The names of all times. A property for any of them has it as `AbstractTimeObject`. */
const TIMES: ReadonlySet<string> = new Set(["TimeInstant", "TimePeriod"]);

/** Adds the elements of `part` that have an `id`, by it. `name` is that of the element itself. */
function collect(part: Part, name: string, targets: Map<string, Target>): void {
  if (typeof part["id"] === "string") {
    const kind = typeof part["kind"] === "string" ? part["kind"] : name;
    targets.set(part["id"], {
      [name]: part,
      [kind]: part,
      ...(TIMES.has(kind) ? { AbstractTimeObject: part } : {}),
    });
  }
  for (const [key, value] of Object.entries(part)) {
    if (isPart(value)) {
      // The items of a list have the name of the list.
      collect(value, Array.isArray(part) ? name : key, targets);
    }
  }
}

/** The `id` that `part` links to in its own report, when it has no content of its own. */
function linkOf(part: Part): string | undefined {
  const { href } = part;
  return typeof href === "string" && href.startsWith("#") && !Object.values(part).some(isPart)
    ? href.slice(1)
    : undefined;
}

const hasLink = (part: Part): boolean =>
  linkOf(part) !== undefined ||
  Object.values(part).some((value) => isPart(value) && hasLink(value));

function followed(value: unknown, targets: ReadonlyMap<string, Target>): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => followed(item, targets));
  }
  if (!isPart(value)) {
    return value;
  }
  const target = targets.get(linkOf(value) ?? "");
  return target === undefined
    ? Object.fromEntries(Object.entries(value).map(([key, one]) => [key, followed(one, targets)]))
    : { ...value, ...target };
}

/**
 * The reports of `document`, where each property that links to an element of the same report has that
 * element. IWXXM writes so what is the same as before, such as a time, or regions that stay affected.
 */
export const reportsOf = ({ reports }: IwxxmDocument): IwxxmDocument["reports"] =>
  reports.map((report) => {
    const part: unknown = report;
    if (!isPart(part) || !hasLink(part)) {
      return report;
    }
    const targets = new Map<string, Target>();
    collect(part, report.kind, targets);
    return followed(part, targets) as IwxxmReport;
  });
