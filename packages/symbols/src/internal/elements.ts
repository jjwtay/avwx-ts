/** What a symbol is made of. Both its SVG and its marks are made from this. */

/** One step of moving, turning or resizing, as SVG has it. */
export type Step =
  | readonly [name: "translate", x: number, y: number]
  | readonly [name: "scale", x: number, y: number]
  | readonly [name: "rotate", degrees: number, x: number, y: number];

export interface PathElement {
  readonly type: "path";
  /** The data of an SVG path. */
  readonly data: string;
  readonly steps?: readonly Step[];
  /** Without it, it is not filled. */
  readonly fill?: string;
  /** Without it, it has no lines. */
  readonly stroke?: string;
  readonly strokeWidth?: number;
  readonly dashes?: readonly number[];
}

export interface TextElement {
  readonly type: "text";
  readonly text: string;
  readonly x: number;
  /** The height of the line that the letters stand on. */
  readonly y: number;
  readonly align: "start" | "middle" | "end";
  readonly color: string;
  readonly halo: string;
}

export interface GroupElement {
  readonly type: "group";
  readonly steps: readonly Step[];
  readonly content: readonly SymbolElement[];
}

export type SymbolElement = PathElement | TextElement | GroupElement;

export const pathOf = (data: string, style: Omit<PathElement, "type" | "data">): PathElement => ({
  type: "path",
  data,
  ...style,
});

/** `content`, after `steps`. */
export const groupOf = (
  steps: readonly Step[],
  content: readonly SymbolElement[],
): GroupElement => ({ type: "group", steps, content });
