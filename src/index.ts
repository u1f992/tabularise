import { type JimpInstance } from "jimp";

import { mergeRectanglesByColor } from "./merge.js";
import { render } from "./render.js";

export function tabularise(
  image: Pick<JimpInstance, "bitmap" | "getPixelColor">,
) {
  const mergedRects = mergeRectanglesByColor(image);
  const { width, height } = image.bitmap;
  return render(mergedRects, width, height);
}
