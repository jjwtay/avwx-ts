/** Checks features against what RFC 7946 says of positions and rings. */
import type { Feature, FeatureCollection, Geometry, Position } from "geojson";

const isOnEarth = ([longitude = NaN, latitude = NaN]: Position): boolean =>
  Math.abs(longitude) <= 180 && Math.abs(latitude) <= 90;

function doubleArea(ring: readonly Position[]): number {
  return ring.reduce((sum, [x = 0, y = 0], index) => {
    const [nextX = x, nextY = y] = ring[index + 1] ?? [];
    return sum + x * nextY - nextX * y;
  }, 0);
}

function isGoodRing(ring: readonly Position[]): boolean {
  const [first] = ring;
  const last = ring.at(-1);
  const isClosed = first?.[0] === last?.[0] && first?.[1] === last?.[1];
  return ring.length >= 4 && isClosed && ring.every(isOnEarth) && doubleArea(ring) > 0;
}

function isGood(geometry: Geometry): boolean {
  switch (geometry.type) {
    case "Point":
      return isOnEarth(geometry.coordinates);
    case "LineString":
      return geometry.coordinates.length >= 2 && geometry.coordinates.every(isOnEarth);
    case "MultiLineString":
      return geometry.coordinates.every((line) => line.length >= 2 && line.every(isOnEarth));
    case "Polygon":
      return geometry.coordinates.every(isGoodRing);
    case "MultiPolygon":
      return geometry.coordinates.flat().every(isGoodRing);
    default:
      return false;
  }
}

/** The features whose geometry is not as GeoJSON wants it. */
export function badFeatures(collection: FeatureCollection): readonly Feature[] {
  return collection.features.filter(({ geometry }) => !isGood(geometry));
}
