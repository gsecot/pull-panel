// Zips the contents of dist/ for upload to the Chrome Web Store: manifest.json
// must sit at the root of the archive, not inside a folder.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { zipSync } from "fflate";

const root = resolve(import.meta.dirname, "..");
const dist = resolve(root, "dist");

function collect(dir, files = {}) {
	for (const name of readdirSync(dir)) {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) collect(path, files);
		else files[relative(dist, path)] = readFileSync(path);
	}
	return files;
}

const { version } = JSON.parse(
	readFileSync(join(dist, "manifest.json"), "utf8"),
);
const out = resolve(root, `pull-panel-${version}.zip`);
writeFileSync(out, zipSync(collect(dist), { level: 9 }));
console.log(relative(root, out));
