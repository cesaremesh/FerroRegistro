// (25/12) PROVA DEL GIORNO VUOTO: solo la data in alto e "Costruisci turno" al posto dell'isola; Annulla non lascia niente sul telefono.
// Uso: node test/dati/vuoto.mjs   (dalla radice del repo).
import { createRequire } from "node:module"; const require = createRequire(import.meta.url); let pw; try { pw = require("playwright"); } catch (e) { pw = require(process.env.NODE_PATH + "/playwright"); } const { chromium } = pw;
const dir = process.cwd(), b = await chromium.launch(); let err = 0, n = 0; const ok = (c, t, x) => { n++; if (!c) { err++; console.log("✗", t, JSON.stringify(x)); } };
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const tipi = {".html":"text/html", ".js":"text/javascript", ".json":"application/json", ".css":"text/css", ".woff2":"font/woff2"};
const srv = http.createServer((q, r) => { const f = path.join(dir, q.url === "/" ? "index.html" : q.url.split("?")[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, {"Content-Type":tipi[path.extname(f)] || "application/octet-stream"}); r.end(fs.readFileSync(f)); }).listen(0);
const base = () => { localStorage.setItem("turno.benv", "1"); localStorage.setItem("turno.guida", "0"); localStorage.setItem("turno.schema", "2");
  if (!localStorage.getItem("turno.v2.2020-01-01")) localStorage.setItem("turno.v2.2020-01-01", JSON.stringify({id:"2020-01-01", data:"2020-01-01", seq:[], chiuso:false})); };
await Promise.all([[390, 800], [360, 760], [320, 640], [800, 360]].map(async ([w, h]) => {
  const p = await (await b.newContext({viewport:{width:w, height:h}, timezoneId:"Europe/Rome", locale:"it-IT"})).newPage(); await p.clock.setFixedTime(new Date("2026-12-10T09:00:00Z")); p.on("pageerror", e => ok(false, "errore pagina", e.message));
  await p.addInitScript(base); await p.goto("http://localhost:" + srv.address().port + "/#turno"); await p.waitForSelector("#bCos:visible");
  const attesa = () => p.waitForTimeout(250), G = "2026-12-10", terra = w > h;
  const st = () => p.evaluate(g => { const V = e => !!e && e.offsetWidth > 0 && e.offsetHeight > 0, $ = i => document.getElementById(i), r = $("bCos").getBoundingClientRect(), d = localStorage.getItem("turno.v2." + g);
    return {cos:V($("bCos")), data:V($("dd")), altro:["strip", "lim", "guida", "dock", "seq", "addEnd", "hMod", "bFine", "bMod", "save", "mpMini"].filter(i => V($(i))), r:[r.left, r.top, r.right, r.bottom].map(Math.round), sborda:$("bCos").scrollWidth > $("bCos").clientWidth, larga:document.documentElement.scrollWidth > innerWidth, att:document.querySelectorAll("#seq li[data-u]").length, salvate:d ? JSON.parse(d).seq.length : 0}; }, G);
  const vuoto = (s, t) => ok(s.cos && s.data && !s.altro.length && !s.sborda && !s.larga && !s.att && !s.salvate, "vuoto: " + t, s);
  const isola = () => p.evaluate(() => { const r = document.querySelector(".isola").getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
  let s = await st(); vuoto(s, "apertura"); const posto = s.r;
  await p.click("#bCos"); await attesa(); s = await st(); ok(!s.cos && s.altro.includes("addEnd") && s.altro.includes("bMod"), "apre Modifica turno", s);
  await p.click("#bAdd"); await attesa(); s = await st(); ok(s.att === 1 && !s.salvate && !s.cos, "prima attività: bozza", s);
  await p.click("#bAnn"); await attesa(); vuoto(await st(), "dopo Annulla"); await p.reload(); await p.waitForSelector("#bCos:visible"); vuoto(await st(), "riaperta dopo Annulla");
  await p.click("#bCos"); await p.click("#bAdd"); await attesa(); await p.locator("#seq .piu").last().click(); await p.locator("#seq .add .go").click(); await attesa(); await p.click("#bMod"); await attesa();
  s = await st(); ok(s.att === 2 && s.salvate === 2 && !s.cos && s.altro.includes("dock"), "dopo Salva", s);
  await p.click("#bAv"); await p.waitForSelector("#bInd:visible"); await attesa(); const i = await isola(); if (!terra) ok(posto.every((x, k) => Math.abs(x - i[k]) <= 1 || k === 1 && w < 360), "stesso posto dell'isola", {posto, i}); else ok(Math.abs(posto[0] - i[0]) <= 1 && Math.abs(posto[2] - i[2]) <= 1 && Math.abs(posto[3] - i[3]) <= 1, "stessa colonna dell'isola", {posto, i});
  await p.evaluate(() => { setAssenza("2026-12-14", "ferie"); vaiTurno("2026-12-14"); }); await attesa(); s = await st(); ok(!s.cos && s.data && !s.altro.length, "ferie: solo data e nome", s);
  await p.evaluate(() => vaiTurno("2026-12-16")); await attesa(); ok((await st()).cos, "altro giorno vuoto");
  for (const v of ["mese", "anno", "mappa", "sonno"]) { await p.evaluate(x => { location.hash = x; }, v); await attesa(); ok(!(await st()).cos, "non esce dal Turno: " + v); }
  await p.context().close(); }));
await b.close(); srv.close(); console.log(n + " prove, " + err + " errori"); process.exit(err ? 1 : 0);
