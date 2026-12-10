import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const root = resolve(import.meta.dirname, "src");

// Plain multi-entry build: the manifest is a static file in public/, and every
// entry gets a predictable path so the manifest can reference it directly.
export default defineConfig({
	root,
	envDir: import.meta.dirname,
	publicDir: resolve(import.meta.dirname, "public"),
	plugins: [react()],
	build: {
		outDir: resolve(import.meta.dirname, "dist"),
		emptyOutDir: true,
		modulePreload: false,
		rollupOptions: {
			input: {
				panel: resolve(root, "panel/index.html"),
				background: resolve(root, "background/index.ts"),
			},
			output: {
				// The service worker path is fixed in manifest.json, so it must not be hashed.
				entryFileNames: (chunk) =>
					chunk.name === "background"
						? "background.js"
						: "assets/[name]-[hash].js",
			},
		},
	},
	test: {
		root: import.meta.dirname,
		include: ["src/**/*.test.ts"],
	},
});
