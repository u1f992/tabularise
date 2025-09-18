import type * as hast from "hast";
import type { RGBAColor } from "jimp";

import type { Rect } from "./merge.js";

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

function tdStyleOf({ r, g, b, a }: RGBAColor, width: number, height: number) {
  return toCSS({
    all: "initial",
    display: "table-cell",
    width: `${width}px !important`,
    height: `${height} !important`,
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

export function render(mergedRects: Rect[], width: number, height: number) {
  // セル占有情報を構築
  const grid: (Rect | null)[][] = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => null),
  );
  for (const r of mergedRects) {
    for (let y = r.y0; y < r.y1; y++) {
      for (let x = r.x0; x < r.x1; x++) {
        grid[y]![x] = r;
      }
    }
  }

  const table: hast.Element & { tagName: "table" } = {
    type: "element",
    tagName: "table",
    properties: { style: TABLE_STYLE },
    children: [],
  };

  for (let y = 0; y < height; y++) {
    const tr: hast.Element & { tagName: "tr" } = {
      type: "element",
      tagName: "tr",
      properties: { style: TR_STYLE },
      children: [],
    };
    table.children.push(tr);

    for (let x = 0; x < width; x++) {
      const rect = grid[y]![x];
      if (!rect) continue; // 空セルならスキップ
      // このセルが矩形の左上かどうか判定
      if (x === rect.x0 && y === rect.y0) {
        const rowspan = rect.y1 - rect.y0;
        const colspan = rect.x1 - rect.x0;

        const td: hast.Element & { tagName: "td" } = {
          type: "element",
          tagName: "td",
          properties: {
            style: tdStyleOf(rect.c, colspan, rowspan),
            rowspan,
            colspan,
          },
          children: [],
        };
        tr.children.push(td);
      }
    }
  }
  return table;
}
