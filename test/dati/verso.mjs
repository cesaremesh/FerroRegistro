// (25/12) PROVA DEL VERSO DI MARCIA: nella mappa piccola del Turno e nella Mappa turno ogni tratta ha frecce che puntano dalla partenza all'arrivo; andata e ritorno sullo stesso binario non si coprono.
// Uso: node test/dati/verso.mjs   (dalla radice del repo).
import { createRequire } from "node:module"; const require = createRequire(import.meta.url); let pw; try { pw = require("playwright"); } catch (e) { pw = require(process.env.NODE_PATH + "/playwright"); } const { chromium } = pw;
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const dir = process.cwd(), b = await chromium.launch(); let err = 0, n = 0; const ok = (c, t, x) => { n++; if (!c) { err++; console.log("✗", t, JSON.stringify(x)); } };
const tipi = {".html":"text/html", ".js":"text/javascript", ".json":"application/json", ".css":"text/css", ".woff2":"font/woff2"};
const srv = http.createServer((q, r) => { const f = path.join(dir, q.url === "/" ? "index.html" : q.url.split("?")[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, {"Content-Type":tipi[path.extname(f)] || "application/octet-stream"}); r.end(fs.readFileSync(f)); }).listen(0);
const G = "2026-12-10", O = h => new Date(G + "T" + h + ":00+01:00").toISOString(), BO = "Bologna San Donato", FI = "Firenze Castello", MO = "Modena";
const A = [["Guida auto", "05:00", "05:40", MO, BO], ["Treno", "06:00", "08:00", BO, FI], ["Treno", "09:00", "11:00", FI, BO], ["Guida auto", "11:10", "11:50", BO, MO]];
const seq = A.map((x, i) => ({u:"v" + i, tipo:x[0], treno:x[0] === "Treno" ? "9000" + i : "", loco:"", da:x[3], a:x[4], p_ini:O(x[1]), p_fine:O(x[2]), dur:(new Date(O(x[2])) - new Date(O(x[1])))/60000, inizio:null, fine:null, fermo:0, fermoDa:null, eventi:[], note:"", stato:"prog"}));
await Promise.all([[390, 800], [320, 640], [800, 360]].map(async ([w, h]) => {
  const p = await (await b.newContext({viewport:{width:w, height:h}, timezoneId:"Europe/Rome", locale:"it-IT", serviceWorkers:"block"})).newPage(); await p.clock.setFixedTime(new Date("2026-12-10T03:00:00Z")); p.on("pageerror", e => ok(false, "errore pagina", e.message));
  await p.addInitScript(([g, s]) => { localStorage.setItem("turno.benv", "1"); localStorage.setItem("turno.guida", "0"); localStorage.setItem("turno.schema", "2"); localStorage.setItem("turno.v2." + g, JSON.stringify({id:g, data:g, seq:s, chiuso:false, rif:{inizio:s[0].p_ini, fine:s[3].p_fine}})); }, [G, seq]);
  await p.goto("http://localhost:" + srv.address().port + "/#turno"); await p.waitForSelector("#mpMini:visible"); await p.waitForTimeout(800);
  const giuste = (F, t, tutte) => { const v = i => F.filter(f => f[0] === i), sud = f => Math.sin(f[3]), est = f => Math.cos(f[3]), media = (L, f) => L.reduce((s, x) => s + f(x), 0) / L.length;
    if (tutte) ok([0, 1, 2, 3].every(i => v(i).length), t + ": frecce su ogni tratta", F);
    ok(!v(0).length || media(v(0), est) > .5, t + ": auto verso Bologna", v(0)); ok(!v(3).length || media(v(3), est) < -.5, t + ": auto verso Modena", v(3));
    ok(v(1).length && media(v(1), sud) > .5, t + ": andata verso Firenze", v(1)); ok(v(2).length && media(v(2), sud) < -.5, t + ": ritorno verso Bologna", v(2));
    let m = Infinity; for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) m = Math.min(m, Math.hypot(F[i][1] - F[j][1], F[i][2] - F[j][2])); ok(m >= 10, t + ": frecce non sovrapposte", m); };
  giuste(await p.evaluate(() => document.getElementById("mpMini")._frecce), "mappa piccola " + w, h > w);
  await p.click("#mpMini"); await p.waitForFunction(() => (document.getElementById("mpCv")._frecce || []).length); await p.waitForTimeout(500); giuste(await p.evaluate(() => document.getElementById("mpCv")._frecce), "Mappa turno " + w, h > w);
  await p.evaluate(() => { MP.turno = null; renderMappa(); }); await p.waitForTimeout(300); ok(await p.evaluate(() => document.getElementById("mpCv")._frecce.length === 0), "mappa generale senza frecce");
  await p.context().close(); }));
await b.close(); srv.close(); console.log(n + " prove, " + err + " errori"); process.exit(err ? 1 : 0);
