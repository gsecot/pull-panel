// Renders assets/icon.svg to the PNG sizes referenced by the manifest, plus a
// 512px logo for the GitHub OAuth App page and store listings.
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

// Square corners: GitHub crops and rounds the logo itself.
const logo = new Resvg(svg.toString().replace(' rx="28"', ""), {
	fitTo: { mode: "width", value: 512 },
})
	.render()
	.asPng();
writeFileSync(resolve(root, "assets/logo-512.png"), logo);
console.log("assets/logo-512.png");
