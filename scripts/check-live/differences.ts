/** Compares the features of the same reports in the XML of AWC and in its IWXXM. */
import type { MetarProperties, TafProperties } from "@avwx-ts/geojson";
import type { Feature, FeatureCollection, Point } from "geojson";

/** AWC rounds the coordinates in its own XML. */
const MOST_DEGREES_APART = 0.01;

type Compared = MetarProperties | TafProperties;

/** The features by their key, which several can have. */
function grouped<P extends Compared>(
  { features }: FeatureCollection<Point, P>,
  keyOf: (properties: P) => string,
): ReadonlyMap<string, readonly Feature<Point, P>[]> {
  const groups = new Map<string, Feature<Point, P>[]>();
  for (const feature of features) {
    const key = keyOf(feature.properties);
    const group = groups.get(key);
    if (group === undefined) {
      groups.set(key, [feature]);
    } else {
      group.push(feature);
    }
  }
  return groups;
}

/** What is different in `b`: the position, or some of `names`. */
function wrongIn<P extends Compared>(
  a: Feature<Point, P>,
  b: Feature<Point, P>,
  names: readonly (keyof P & string)[],
): readonly string[] {
  const isNear = a.geometry.coordinates.every(
    (x, index) => Math.abs(x - (b.geometry.coordinates[index] ?? Infinity)) < MOST_DEGREES_APART,
  );
  // What is not known in IWXXM is not wrong: AWC leaves out much of it.
  const wrong = names.filter(
    (name) => b.properties[name] !== undefined && a.properties[name] !== b.properties[name],
  );
  return [...(isNear ? [] : ["position"]), ...wrong];
}

/**
 * What is different in `others`, which have the same key as `own`. There can be several: a TAF can have
 * two changes of a kind at the same time. Each is compared with the one that it is most like, and those
 * with the most values go first, since one with few is like many.
 */
function wrongAmong<P extends Compared>(
  own: readonly Feature<Point, P>[],
  others: readonly Feature<Point, P>[],
  names: readonly (keyof P & string)[],
): readonly string[] {
  const free = new Set(own);
  const closest = (b: Feature<Point, P>) =>
    [...free]
      .map((a) => ({ a, wrong: wrongIn(a, b, names) }))
      .toSorted((x, y) => x.wrong.length - y.wrong.length)[0];
  const known = ({ properties }: Feature<Point, P>): number =>
    names.filter((name) => properties[name] !== undefined).length;
  const rest = others
    .toSorted((x, y) => known(y) - known(x))
    .filter((b) => {
      const found = closest(b);
      return found?.wrong.length === 0 ? !free.delete(found.a) : true;
    });
  return rest.flatMap((b) => {
    const found = closest(b);
    if (found === undefined) {
      return [];
    }
    free.delete(found.a);
    return found.wrong.map((name) => `another ${name} for ${found.a.properties.rawText}`);
  });
}

/** The features that have another position or another value for one of `names` than AWC gives. */
export function differences<P extends Compared>(
  own: FeatureCollection<Point, P>,
  other: FeatureCollection<Point, P>,
  keyOf: (properties: P) => string,
  names: readonly (keyof P & string)[],
): readonly string[] {
  const byKey = grouped(own, keyOf);
  const inBoth = [...grouped(other, keyOf)].map(([key, others]) => ({
    same: byKey.get(key) ?? [],
    others,
  }));
  // Each format is asked for on its own, so a few reports can be newer in one of them.
  const compared = inBoth.reduce(
    (sum, { same, others }) => sum + Math.min(same.length, others.length),
    0,
  );
  if (compared < own.features.length / 2) {
    return [`only ${compared} of ${own.features.length} are in both formats`];
  }
  return inBoth.flatMap(({ same, others }) => wrongAmong(same, others, names));
}
