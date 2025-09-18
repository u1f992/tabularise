import { type RGBAColor, rgbaToInt, intToRGBA, type JimpInstance } from "jimp";

export type Rect = {
  c: RGBAColor;
  x0: number; // inclusive
  y0: number; // inclusive
  x1: number; // exclusive
  y1: number; // exclusive
};

/**
 * Optional post-process: horizontally merges adjacent rectangles that share the same color and vertical span.
 * This can reduce count further when stripes break and re-align.
 */
function horizontalMerge(rects: Rect[]): Rect[] {
  type Key = `${number}:${number}:${number}`;
  function keyOf(rect: Rect) {
    return `${rgbaToInt(rect.c.r, rect.c.g, rect.c.b, rect.c.a)}:${rect.y0}:${rect.y1}` as Key;
  }
  function fromKey(key: Key) {
    const [kStr, y0Str, y1Str] = key.split(":");
    return { k: Number(kStr), y0: Number(y0Str), y1: Number(y1Str) };
  }

  const buckets = new Map<Key, { x0: number; x1: number }[]>();

  for (const r of rects) {
    const key = keyOf(r);
    const arr = buckets.get(key);
    if (arr) {
      arr.push({ x0: r.x0, x1: r.x1 });
    } else {
      buckets.set(key, [{ x0: r.x0, x1: r.x1 }]);
    }
  }

  const out: Rect[] = [];
  for (const [key, xs] of buckets) {
    const { k, y0, y1 } = fromKey(key);
    xs.sort((a, b) => a.x0 - b.x0 || a.x1 - b.x1);

    let cur = xs[0]!;
    for (let i = 1; i < xs.length; i++) {
      const seg = xs[i]!;
      if (seg.x0 === cur.x1) {
        cur.x1 = seg.x1;
      } else {
        out.push({ c: intToRGBA(k), x0: cur.x0, y0, x1: cur.x1, y1 });
        cur = seg;
      }
    }
    out.push({ c: intToRGBA(k), x0: cur.x0, y0, x1: cur.x1, y1 });
  }

  return out;
}

/**
 * Groups a bitmap into axis-aligned rectangles by merging vertically identical horizontal runs.
 * Coordinates are half-open intervals: [x0, x1), [y0, y1).
 */
export function mergeRectanglesByColor(
  image: Pick<JimpInstance, "bitmap" | "getPixelColor">,
): Rect[] {
  const { height: H, width: W } = image.bitmap;

  type Run = { k: number; x0: number; x1: number };
  type Key = `${number}:${number}:${number}`;
  function keyOf(run: Run) {
    return `${run.k}:${run.x0}:${run.x1}` as Key;
  }

  function* rowRuns(y: number) {
    let x = 0;
    while (x < W) {
      const k = image.getPixelColor(x, y);
      const x0 = x;
      x++;
      while (x < W && image.getPixelColor(x, y) === k) {
        x++;
      }
      yield { k, x0, x1: x };
    }
  }

  const active = new Map<
    Key,
    { k: number; y0: number; y1: number; x0: number; x1: number }
  >();
  let prevKeys = new Set<Key>();
  const out: Rect[] = [];

  for (let y = 0; y < H; y++) {
    const used = new Set<Key>();
    for (const run of rowRuns(y)) {
      const key = keyOf(run);
      const a = active.get(key);
      if (a) {
        a.y1 = y + 1;
      } else {
        active.set(key, { k: run.k, y0: y, y1: y + 1, x0: run.x0, x1: run.x1 });
      }
      used.add(key);
    }
    // finalize rectangles that did not continue
    for (const key of prevKeys) {
      if (!used.has(key)) {
        const a = active.get(key)!;
        out.push({
          c: intToRGBA(a.k),
          x0: a.x0,
          y0: a.y0,
          x1: a.x1,
          y1: a.y1,
        });
        active.delete(key);
      }
    }
    prevKeys = new Set(active.keys());
  }

  // finalize remaining
  for (const a of active.values()) {
    out.push({ c: intToRGBA(a.k), x0: a.x0, y0: a.y0, x1: a.x1, y1: a.y1 });
  }
  active.clear();

  return horizontalMerge(out);
}
