import type { Range } from '../types';

/** A two-value input whose minimum is above its maximum. */
export const isReversed = (range: Range | null | undefined): boolean =>
  !!range && range.min > range.max;
