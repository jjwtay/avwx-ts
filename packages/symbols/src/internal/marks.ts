/** The marks that symbols of weather are made of, on a grid of 16 by 16. */

/** Lines and areas, each as the data of an SVG path. */
export interface Drawing {
  readonly lines?: string;
  readonly filled?: string;
}

export type Place = readonly [x: number, y: number];

export type Mark = (place: Place) => Drawing;

export const rain: Mark = ([x, y]) => ({
  filled: `M${x - 2} ${y}a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z`,
});

export const drizzle: Mark = ([x, y]) => ({
  filled: `M${x - 1.7} ${y - 0.7}a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0Z`,
  lines: `M${x + 1} ${y - 0.4}Q${x + 1} ${y + 1.6} ${x - 0.8} ${y + 2.4}`,
});

export const snow: Mark = ([x, y]) => ({
  lines: `M${x - 2.2} ${y}h4.4M${x - 1.1} ${y - 1.9}l2.2 3.8M${x + 1.1} ${y - 1.9}l-2.2 3.8`,
});

export const smallHail: Mark = ([x, y]) => ({
  lines: `M${x - 2.4} ${y + 1.7}h4.8L${x} ${y - 2.3}Z`,
});

export const hail: Mark = (place) => {
  const { lines = "" } = smallHail(place);
  return { lines, filled: lines };
};

/** All `drawings` as one. */
export const joined = (drawings: readonly Drawing[]): Drawing => ({
  lines: drawings.map(({ lines = "" }) => lines).join(""),
  filled: drawings.map(({ filled = "" }) => filled).join(""),
});
