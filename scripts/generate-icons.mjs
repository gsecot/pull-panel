// Renders assets/icon.svg to the PNG sizes referenced by the manifest.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { Resvg } from "@resvg/resvg-js";

const root = resolve(import.meta.dirname, "..");
const svg = readFileSync(resolve(root, "assets/icon.svg"));

for (const size of [16, 32, 48, 128]) {
	const png = new Resvg(svg, { fitTo: { mode: "width", value: size } })
		.render()
		.asPng();
	writeFileSync(resolve(root, `public/icons/icon-${size}.png`), png);
	console.log(`public/icons/icon-${size}.png`);
}
