/* Renders the project illustrations. Needs rt_hdr_alb_nrm.tza in this folder, from
   https://github.com/RenderKit/oidn-weights
   npm run render                      final quality, all nine
   npm run render -- draft agents,code quick look, saved in ./draft
   npm run render -- wide              widescreen versions, with room for text on the left
   npm run render -- widedraft         quick look at those
   npm run render -- film              the car film, one image per light
   npm run render -- filmdraft         quick look at the film, all lights on */
import { build } from "esbuild";
import { mkdirSync, readFileSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";

const sharp = createRequire(new URL("../../package.json", import.meta.url))("sharp");
const [mode = "final", list = "agents,support,code,modules,wheel,order,contacts,tasks,flow"] = process.argv.slice(2);
const film = mode.startsWith("film");
const wide = mode.startsWith("wide");
const draft = mode.endsWith("draft");
const [width, height, samples] = film || wide ? (draft ? [640, 360, 16] : [wide ? 2880 : 1600, wide ? 1620 : 900, Number(process.env.SAMPLES ?? (wide ? 40 : 48))]) : draft ? [400, 500, 16] : [880, 1100, Number(process.env.SAMPLES ?? 64)];
const out = new URL(draft ? "./draft/" : film ? "../../public/film/" : "../../public/work/", import.meta.url);
mkdirSync(out, { recursive: true });

const { outputFiles } = await build({ entryPoints: ["main.js"], bundle: true, format: "esm", write: false, logLevel: "error" });
const server = http.createServer((q, r) => {
  if (q.url === "/weights.tza") return r.end(readFileSync("rt_hdr_alb_nrm.tza"));
  const js = q.url === "/main.js";
  r.setHeader("content-type", js ? "text/javascript" : "text/html");
  r.end(js ? outputFiles[0].contents : '<body style="margin:0"><script type="module" src="/main.js"></script>');
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const browser = await chromium.launch({ channel: "msedge", args: ["--enable-gpu", "--ignore-gpu-blocklist", "--enable-unsafe-webgpu", "--use-angle=d3d11"] });
try {
  const page = await browser.newPage({ viewport: { width, height } });
  page.setDefaultTimeout(0);
  page.on("pageerror", (e) => console.log("page:", e.message));
  page.on("console", (m) => m.type() === "error" && console.log(m.text().slice(0, 400)));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => window.start);
  await page.evaluate(([w, h]) => window.start(w, h), [width, height]);
  const shots = await page.evaluate(() => window.shots);
  const jobs = film
    ? Object.keys(shots).filter((s) => !process.argv[3] || list.split(",").includes(s)).flatMap((s) => (draft ? ["all"] : shots[s]).map((l) => [s, l]))
    : list.split(",").map((n) => [n]);
  for (const [scene, light] of jobs) {
    const name = light ? `${scene}-${light}` : wide ? `${scene}-wide` : scene;
    const seconds = await page.evaluate(([a, b, s, w]) => (b ? window.shoot(a, b, s) : window.draw(a, s, w)), [scene, light, samples, wide]);
    const png = await page.screenshot();
    const file = new URL(`${name}.${draft ? "png" : "webp"}`, out);
    const image = sharp(png);
    await (draft ? image.png() : image.webp({ quality: film || wide ? 92 : 86 })).toFile(decodeURIComponent(file.pathname.slice(1)));
    console.log(`${name}: ${seconds}s`);
  }
} finally {
  await browser.close();
  server.close();
}
