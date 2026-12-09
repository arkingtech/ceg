// Uso (Node 18+):  node scripts/build-distances.mjs
// Genera data/distances.json con todas las combinaciones puerto → destino usando OSRM (1 consulta/seg).
// Lee DESTINATIONS y ARG_DESTS directamente de index.html: no hay datos duplicados.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const grab = (re) => new Function("return " + html.match(re)[1])();
const DESTINATIONS = grab(/const DESTINATIONS\s*=\s*(\[[\s\S]*?\n\]);/);
const ARG_DESTS = grab(/const ARG_DESTS\s*=\s*(\{[\s\S]*?\n\});/);

const memo = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function km(a, b) {
  const k = `${a}|${b}`;
  if (memo.has(k)) return memo.get(k);
  await sleep(1100);
  const url = `https://router.project-osrm.org/route/v1/driving/${a[0]},${a[1]};${b[0]},${b[1]}?overview=false`;
  const j = await (await fetch(url)).json();
  if (j.code !== "Ok" || !j.routes?.length) throw new Error("sin ruta");
  const v = j.routes[0].distance / 1000;
  memo.set(k, v);
  return v;
}

const out = {};
for (const d of DESTINATIONS) {
  out[d.key] = {};
  for (const [id, dest] of Object.entries(ARG_DESTS)) {
    try {
      out[d.key][id] = d.routeType === "argentina"
        ? { direct: await km(d.coords, dest.coords) }
        : { toBorder: await km(d.coords, d.border), inArgentina: await km(d.border, dest.coords) };
      console.log("ok  ", d.city, "→", dest.name);
    } catch (e) {
      console.warn("FALLÓ", d.city, "→", dest.name, e.message);
    }
  }
}
mkdirSync(new URL("../data/", import.meta.url), { recursive: true });
writeFileSync(new URL("../data/distances.json", import.meta.url), JSON.stringify(out));
console.log("Listo: data/distances.json");
