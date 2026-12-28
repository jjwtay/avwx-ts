/** `value` in tenths, without a negative zero. */
export const rounded = (value: number): number => Math.round(value * 10) / 10 + 0;
