/* Terrain — the geometry behind every drawn landscape on this site.
   ==========================================================================
   This template ships without photography, so the imagery is built: soft
   layered gradients in CSS with an inline SVG landscape drawn over them.
   These helpers generate that landscape.

   Everything here is DETERMINISTIC. A `seed` produces the same hills every
   build, so the gallery does not reshuffle itself between deploys and a
   customer who likes plate four keeps plate four. There is no randomness at
   runtime and no canvas — the output is a path string Astro renders at build
   time, which means the whole scene is in the HTML and needs no JavaScript to
   appear.
   ========================================================================== */

/** A cheap, stable hash → 0..1. Same seed, same number, forever. */
export function noise(seed: number, n: number): number {
  const x = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export interface RidgeOptions {
  /** Width of the viewBox the path is drawn into. */
  width: number;
  /** Height of the viewBox — the path closes down to this so it can be filled. */
  height: number;
  /** Height of the ridge line at rest, from the top of the viewBox. */
  baseY: number;
  /** How much the ridge rises and falls. */
  amp: number;
  /** Shifts the whole ridge sideways; use a different one per layer so the
      hills do not stack into a single silhouette. */
  phase: number;
  /** Higher is a busier, craggier skyline. */
  freq?: number;
  steps?: number;
}

/**
 * A smooth, closed hill silhouette. Two sine waves at different rates give a
 * landscape that reads as land rather than as a wave — one broad shoulder,
 * one smaller bump riding on it.
 */
export function ridgePath({ width, height, baseY, amp, phase, freq = 1.6, steps = 14 }: RidgeOptions): string {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y =
      baseY -
      amp * (0.62 * Math.sin(t * Math.PI * freq + phase) + 0.38 * Math.sin(t * Math.PI * freq * 2.7 + phase * 1.9));
    pts.push({ x: t * width, y: Math.round(y * 10) / 10 });
  }

  // Quadratic smoothing through the midpoints: each sample point becomes a
  // control point, so the curve passes cleanly between them with no corners.
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = Math.round(((pts[i].x + pts[i + 1].x) / 2) * 10) / 10;
    const my = Math.round(((pts[i].y + pts[i + 1].y) / 2) * 10) / 10;
    d += ` Q ${pts[i].x} ${pts[i].y} ${mx} ${my}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x} ${last.y} L ${width} ${height} L 0 ${height} Z`;
  return d;
}

export interface Tree {
  x: number;
  y: number;
  h: number;
  w: number;
}

/**
 * A row of conifers standing on a ridge. Spacing and height wobble with the
 * seed so the line looks planted rather than repeated, and each tree is drawn
 * as a stack of triangles by the component that consumes this.
 */
export function treeRow(opts: {
  seed: number;
  count: number;
  from: number;
  to: number;
  baseY: number;
  slope?: number;
  height: number;
  vary?: number;
}): Tree[] {
  const { seed, count, from, to, baseY, slope = 0, height, vary = 0.45 } = opts;
  const span = to - from;
  const trees: Tree[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const jitter = (noise(seed, i) - 0.5) * (span / count) * 0.7;
    const h = height * (1 - vary / 2 + noise(seed + 7, i) * vary);
    trees.push({
      x: Math.round((from + t * span + jitter) * 10) / 10,
      y: Math.round((baseY + t * slope) * 10) / 10,
      h: Math.round(h * 10) / 10,
      w: Math.round(h * 0.42 * 10) / 10,
    });
  }
  return trees;
}

/** One conifer: three overlapping skirts on a short trunk. */
export function treePath(t: Tree): string {
  const { x, y, h, w } = t;
  const tiers = 3;
  let d = `M ${x - w * 0.06} ${y} L ${x - w * 0.06} ${y - h * 0.16} L ${x + w * 0.06} ${y - h * 0.16} L ${x + w * 0.06} ${y} Z`;
  for (let i = 0; i < tiers; i++) {
    const f = i / tiers;
    const tierBase = y - h * (0.14 + f * 0.3);
    const tierTop = y - h * (0.52 + f * 0.3);
    const half = (w / 2) * (1 - f * 0.28);
    d += ` M ${x - half} ${tierBase} L ${x} ${tierTop} L ${x + half} ${tierBase} Z`;
  }
  return d;
}
