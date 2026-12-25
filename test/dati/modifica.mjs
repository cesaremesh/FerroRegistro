// (25/12) PROVA DI MODIFICA TURNO: Annulla e Salva al posto dell'isola, scelta "Senza orari" (lista) / "Con gli orari" (calendario), trascinamento a scatti di 5'.
// Uso: node test/dati/modifica.mjs   (dalla radice del repo).
import { createRequire } from "node:module"; const require = createRequire(import.meta.url); let pw; try { pw = require("playwright"); } catch (e) { pw = require(process.env.NODE_PATH + "/playwright"); } const { chromium } = pw;
const dir = process.cwd(), b = await chromium.launch(); let err = 0, n = 0; const ok = (c, t, x) => { n++; if (!c) { err++; console.log("✗", t, JSON.stringify(x)); } };
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const tipi = {".html":"text/html", ".js":"text/javascript", ".json":"application/json", ".css":"text/css", ".woff2":"font/woff2"};
const srv = http.createServer((q, r) => { const f = path.join(dir, q.url === "/" ? "index.html" : q.url.split("?")[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, {"Content-Type":tipi[path.extname(f)] || "application/octet-stream"}); r.end(fs.readFileSync(f)); }).listen(0);
const base = () => { localStorage.setItem("turno.benv", "1"); localStorage.setItem("turno.guida", "0"); localStorage.setItem("turno.schema", "2");
  if (!localStorage.getItem("turno.v2.2020-01-01")) localStorage.setItem("turno.v2.2020-01-01", JSON.stringify({id:"2020-01-01", data:"2020-01-01", seq:[], chiuso:false})); };
await Promise.all([[390, 844], [320, 640], [800, 360]].map(async ([w, h]) => {
  const p = await (await b.newContext({viewport:{width:w, height:h}, timezoneId:"Europe/Rome", locale:"it-IT"})).newPage(); await p.clock.setFixedTime(new Date("2026-12-10T09:00:00Z")); p.on("pageerror", e => ok(false, "errore pagina", e.message));
  await p.addInitScript(base); await p.goto("http://localhost:" + srv.address().port + "/#turno"); await p.waitForSelector("#bCos:visible");
  const attesa = () => p.waitForTimeout(150), G = "2026-12-10";
  const st = () => p.evaluate(g => { const V = i => { const e = document.getElementById(i); return !!e && e.offsetWidth > 0 && e.offsetHeight > 0; }, d = localStorage.getItem("turno.v2." + g);
    return {vis:["guida", "gInfo", "fuori", "bAv", "bInd", "bAnn", "bMod", "bOrig", "orS", "addEnd", "seq", "cal", "bCos"].filter(V).join(" "), blk:V("cal") ? [...document.querySelectorAll(".blk small")].map(x => x.textContent.split(" ")[0]).join(" ") : "", att:[...document.querySelectorAll("#seq .tt")].map(x => x.firstChild.textContent).join(", "),
      ore:[...document.querySelectorAll("#seq li[data-u] time")].some(x => x.offsetWidth > 0), rif:[...document.querySelectorAll(".rifT")].map(x => x.value).join("-"), salvate:d ? JSON.parse(d).seq.length : 0, larga:document.documentElement.scrollWidth > innerWidth}; }, G);
  const prova = async (t, a) => { const s = await st(); for (const k in a) ok(s[k] === a[k], w + " " + t + ": " + k, {atteso:a[k], trovato:s[k]}); ok(!s.larga, w + " " + t + ": sborda"); };
  const add = async x => { await p.selectOption("#aT", x); await p.click("#bAdd"); await attesa(); }, piu = async x => { await p.locator("#seq .piu").last().click(); await p.selectOption("#seq .add select", x); await p.locator("#seq .add .go").click(); await attesa(); };
  const ora = async (i, v) => { const x = p.locator(".rifT").nth(i); await x.fill(v); await x.dispatchEvent("change"); await attesa(); };
  const tira = async (i, dy) => { const l = p.locator(".blk").nth(i); await l.evaluate(e => scrollTo(0, scrollY + e.getBoundingClientRect().top - innerHeight*.35)); const r = await l.boundingBox(); await p.mouse.move(r.x + 120, r.y + 12); await p.mouse.down(); await p.mouse.move(r.x + 120, r.y + 12 + dy, {steps:6}); await p.mouse.up(); await attesa(); };
  const min = t => +t.slice(0, 2)*60 + +t.slice(3, 5), M = "bAnn bMod orS ";
  // senza orari: lista, poi gli orari si mettono da soli
  await p.click("#bCos"); await attesa(); await prova("vuoto", {vis:M + "addEnd"}); await add("Briefing"); await piu("Udt On"); await piu("Treno"); await prova("senza orari", {vis:M + "seq", ore:false, att:"1. Briefing, 2. Udt On, 3. Treno", rif:"-", salvate:0});
  await p.click("#orSi"); await attesa(); await prova("con gli orari", {vis:M + "addEnd cal", blk:"06:00–06:05 06:06–06:26 06:27–07:27"}); await p.click("#bAnn"); await attesa(); await prova("annulla", {vis:"bCos", salvate:0});
  // con gli orari dal giorno vuoto: calendario subito, inizio da Programmato
  await p.click("#bCos"); await p.click("#orSi"); await attesa(); await prova("calendario vuoto", {vis:M + "addEnd cal", blk:""}); await ora(0, "05:10"); await add("Briefing"); await add("Udt On"); await add("Treno"); await prova("inizio scritto", {blk:"05:10–05:15 05:16–05:36 05:37–06:37", rif:"05:10-06:37"});
  await ora(0, "06:10"); await prova("la fila segue l'inizio", {blk:"06:10–06:15 06:16–06:36 06:37–07:37", rif:"06:10-07:37"});
  // trascinamento: scatti di 5', le altre restano ferme
  await tira(2, 60); let s = await st(), t = s.blk.split(" "); ok(t[0] === "06:10–06:15" && t[1] === "06:16–06:36" && min(t[2]) > 6*60 + 40 && min(t[2]) % 5 === 0, w + " giù a scatti di 5'", s.blk); await tira(0, -50); s = await st(); t = s.blk.split(" "); ok(min(t[0]) < 6*60 + 5 && min(t[0]) % 5 === 0 && t[1] === "06:16–06:36", w + " su a scatti di 5'", s.blk);
  const prima = s.blk; await ora(1, "14:00"); await prova("la fine non sposta", {blk:prima}); await ora(0, "05:00"); await prova("trascinate: l'inizio non le sposta", {blk:prima, rif:"05:00-14:00"});
  await p.click("#orNo"); await attesa(); await prova("orari nascosti", {vis:M + "seq", ore:false}); await p.click("#orSi"); await attesa(); await prova("orari di nuovo uguali", {blk:prima, salvate:0});
  await p.click("#bMod"); await attesa(); await prova("salvato", {vis:"guida gInfo fuori bAv bMod seq", ore:true, salvate:3}); await p.reload(); await p.waitForSelector("#bAv:visible"); await p.click("#bMod"); await attesa(); await prova("riaperto", {vis:M + "addEnd cal", blk:prima, rif:"05:00-14:00"});
  await p.click("#bAnn"); await p.click("#bAv"); await p.waitForSelector("#bInd:visible"); await p.click("#bMod"); await attesa(); s = await st(); ok(!/gInfo|fuori|bAv|bInd/.test(s.vis) && /bAnn bMod/.test(s.vis), w + " a turno iniziato", s.vis); await p.click("#bMod"); await attesa(); s = await st(); ok(/fuori bAv bInd/.test(s.vis), w + " isola dopo Salva", s.vis);
  await p.click("#bMod"); await p.evaluate(() => { location.hash = "mese"; }); await attesa(); ok(await p.evaluate(() => !document.getElementById("rMod").offsetHeight), w + " non esce dal Turno");
  await p.context().close(); }));
await b.close(); srv.close(); console.log(n + " prove, " + err + " errori"); process.exit(err ? 1 : 0);
