// Packs the whole app into one HTML file for the copy inside Claude:  npm run build:claude
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const swap = { "next/link": here("router.tsx"), "next/navigation": here("router.tsx"), "@/lib/coach-client": here("coach-client.ts") };
const out = await build({
  entryPoints: [here("main.tsx")], bundle: true, minify: true, write: false, outdir: here("dist"), format: "iife", target: "es2022", jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' }, loader: { ".woff2": "dataurl" },
  plugins: [{ name: "swap", setup(b) { b.onResolve({ filter: /^(next\/(link|navigation)|@\/lib\/coach-client)$/ }, (a) => ({ path: swap[a.path] })); } }],
});
const text = (end) => out.outputFiles.find((f) => f.path.endsWith(end)).text;
mkdirSync(here("dist"), { recursive: true });
writeFileSync(here("dist/index.html"), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Padeformance</title>
<meta name="claude:search" content="A demo web app for padel players: an AI coach that works from court position only. A 3D court replays an invented session, then charts, short explanations, suggestions with sources and progress over five weeks. The player can chat with a live coach whose numbers are checked. Court blue and ball yellow, with animation. Other names: padel analytics dashboard, sports performance coach.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>${text(".css").replaceAll("</style", "<\\/style")}</style>
</head>
<body>
<div id="root"><p style="padding:40vh 20px;text-align:center;color:#fff;font:700 28px system-ui">Padeformance</p></div>
<script>${text(".js").replaceAll("</script", "<\\/script")}</script>
</body>
</html>
`);
console.log("claude-copy/dist/index.html is ready");
