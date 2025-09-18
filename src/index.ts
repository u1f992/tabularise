import type * as hast from "hast";
import { intToRGBA, type JimpInstance, type RGBAColor } from "jimp";

function* range(start: number, stop: number) {
  for (let i = start; i < stop; i++) {
    yield i;
  }
}

function toCSS(obj: Record<string, string>) {
  return Object.entries(obj)
    .map(([key, value]) => `${key}: ${value};`)
    .join(" ");
}

const TABLE_STYLE = toCSS({
  all: "initial",
  display: "table",
  "border-collapse": "collapse !important",
  "border-spacing": "0 !important",
  margin: "0 !important",
  border: "0 !important",
  "table-layout": "fixed !important",
});
const TR_STYLE = toCSS({
  all: "initial",
  display: "table-row",
});

function tdStyleOf({ r, g, b, a }: RGBAColor, span: number) {
  return toCSS({
    all: "initial",
    display: "table-cell",
    width: `${span}px !important`,
    height: "1px !important",
    padding: "0 !important",
    margin: "0 !important",
    border: "0 !important",
    "line-height": "0 !important",
    "font-size": "0 !important",
    "box-sizing": "content-box !important",
    "vertical-align": "top !important",
    "background-color": `rgb(${r} ${g} ${b} / ${a / 255}) !important`,
  });
}

function sameColor(a: RGBAColor, b: RGBAColor) {
  return a.r === b.r && a.g === b.g && a.b === b.b && a.a === b.a;
}

function buildRow(
  image: Pick<JimpInstance, "bitmap" | "getPixelColor">,
  h: number,
  width: number,
): hast.Element[] {
  const cells: hast.Element[] = [];
  if (width <= 0) {
    return cells;
  }

  const ret = range(1, width).reduce(
    ({ cells, currentColor, span }, w) => {
      const rgba = intToRGBA(image.getPixelColor(w, h));
      return sameColor(currentColor, rgba)
        ? { cells, currentColor, span: span + 1 }
        : {
            cells: cells.concat({
              type: "element",
              tagName: "td",
              properties: {
                style: tdStyleOf(currentColor, span),
                colSpan: span,
              },
              children: [],
            }),
            currentColor: rgba,
            span: 1,
          };
    },
    {
      cells: [] as (hast.Element & { tagName: "td" })[],
      currentColor: intToRGBA(image.getPixelColor(0, h)),
      span: 1,
    },
  );
  return ret.cells.concat({
    type: "element",
    tagName: "td",
    properties: {
      style: tdStyleOf(ret.currentColor, ret.span),
      colSpan: ret.span,
    },
    children: [],
  });
}

export function tabularise(
  image: Pick<JimpInstance, "bitmap" | "getPixelColor">,
) {
  const { width, height } = image.bitmap;
  return {
    type: "element" as const,
    tagName: "table" as const,
    properties: { style: TABLE_STYLE },
    children: range(0, height)
      .map((h) => ({
        type: "element" as const,
        tagName: "tr" as const,
        properties: { style: TR_STYLE },
        children: buildRow(image, h, width),
      }))
      .toArray(),
  } satisfies hast.Element;
}
