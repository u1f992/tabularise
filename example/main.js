// @ts-check

import { toHtml } from "hast-util-to-html";
import { Jimp } from "jimp";
import fs from "node:fs";
import path from "node:path";
import url from "node:url";

import { tabularise } from "../dist/index.js";

const __filename = url.fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const imagePath = path.resolve(__dirname, "asset.png");
const imageBuffer = fs.readFileSync(imagePath);
const image = await Jimp.fromBuffer(imageBuffer);

const table = tabularise(image);
// eslint-disable-next-line no-undef
process.stdout.write(
  toHtml({
    type: "root",
    children: [
      {
        type: "element",
        tagName: "html",
        properties: {},
        children: [
          {
            type: "element",
            tagName: "body",
            properties: {},
            children: [table],
          },
        ],
      },
    ],
  }),
);
