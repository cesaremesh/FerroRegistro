// (25/12) PROVA DELLA FINE DEL TURNO: Termina chiude il servizio da solo; niente tasto Fine servizio; isole Riapri e Riepilogo; Annulla e Riapri lo riaprono.
// Uso: node test/dati/fine.mjs   (dalla radice del repo).
import { createRequire } from "node:module"; const require = createRequire(import.meta.url); let pw; try { pw = require("playwright"); } catch (e) { pw = require(process.env.NODE_PATH + "/playwright"); } const { chromium } = pw;
const dir = process.cwd(), b = await chromium.launch(); let err = 0, n = 0; const ok = (c, t, x) => { n++; if (!c) { err++; console.log("✗", t, JSON.stringify(x)); } };
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const tipi = {".html":"text/html", ".js":"text/javascript", ".json":"application/json", ".css":"text/css", ".woff2":"font/woff2"};
const srv = http.createServer((q, r) => { const f = path.join(dir, q.url === "/" ? "index.html" : q.url.split("?")[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, {"Content-Type":tipi[path.extname(f)] || "application/octet-stream"}); r.end(fs.readFileSync(f)); }).listen(0);
const G = "2026-12-10", O = h => new Date(G + "T" + h + ":00+01:00").toISOString();
const A = [["Briefing","05:00","05:10","05:00","05:12"],["Treno","05:10","09:50","05:12","09:52"],["Debriefing","09:50","10:00","09:52",null]];
const seq = A.map((x, i) => ({u:"r" + i, tipo:x[0], treno:i === 1 ? "90001" : "", loco:"", da:"Bologna Centrale", a:i === 1 ? "Prato Centrale" : "Bologna Centrale", p_ini:O(x[1]), p_fine:O(x[2]), dur:(new Date(O(x[2])) - new Date(O(x[1])))/60000, inizio:O(x[3]), fine:x[4] ? O(x[4]) : null, fermo:0, fermoDa:null, eventi:[], note:"", stato:x[4] ? "fatta" : "corso"}));
const base = ([g, s]) => { if (localStorage.getItem("turno.benv")) return; localStorage.setItem("turno.benv", "1"); localStorage.setItem("turno.guida", "0"); localStorage.setItem("turno.schema", "2");
  localStorage.setItem("turno.v2." + g, JSON.stringify({id:g, data:g, seq:s, chiuso:false, rif:{inizio:s[0].p_ini, fine:s[2].p_fine}}));
  const v = JSON.parse(JSON.stringify(s)); v.forEach(a => { ["p_ini", "p_fine", "inizio", "fine"].forEach(k => { if (a[k]) a[k] = new Date(new Date(a[k]) - 864e5).toISOString(); }); a.stato = "fatta"; a.fine = a.fine || a.p_fine; });
  localStorage.setItem("turno.v2.2026-12-09", JSON.stringify({id:"2026-12-09", data:"2026-12-09", seq:v, chiuso:true})); };
await Promise.all([[390, 800], [320, 640], [800, 360]].map(async ([w, h]) => {
  const p = await (await b.newContext({viewport:{width:w, height:h}, timezoneId:"Europe/Rome", locale:"it-IT"})).newPage(); await p.clock.setFixedTime(new Date("2026-12-10T09:03:00Z")); p.on("pageerror", e => ok(false, "errore pagina", e.message));
  await p.addInitScript(base, [G, seq]); await p.goto("http://localhost:" + srv.address().port + "/#turno"); await p.waitForSelector("#bAv:visible"); const attesa = () => p.waitForTimeout(300); await attesa();
  const st = () => p.evaluate(g => { const $ = i => document.getElementById(i), V = i => { const e = $(i); return !!e && e.offsetWidth > 0 && e.offsetHeight > 0; }, R = i => { const r = $(i).getBoundingClientRect(); return [r.left, r.right, r.top, r.bottom].map(Math.round); }, d = JSON.parse(localStorage.getItem("turno.v2." + g));
    return {vis:["fuori", "bInd", "bPa", "bAv", "bRia", "bRiep", "bFine", "bMod", "gInfo"].filter(V).join(" "), chiuso:d.chiuso, fine:d.fine_servizio || null, ult:d.seq.at(-1).stato, lim:$("lim").textContent, larga:document.documentElement.scrollWidth > innerWidth, ria:R("bRia"), riep:R("bRiep"), esce:["bRia", "bRiep"].filter(i => V(i) && $(i).scrollWidth > $(i).clientWidth)}; }, G);
  const aperto = (s, t) => ok(!s.chiuso && !s.fine && s.ult === "corso" && s.vis === "fuori bInd bPa bAv bMod gInfo", t, s), chiuso = (s, t) => ok(s.chiuso && s.fine && s.ult === "fatta" && s.vis === "bRia bRiep bMod" && !s.larga && !s.esce.length && /Fine servizio/.test(s.lim), t, s);
  aperto(await st(), "prima di Termina"); await p.click("#bAv"); await attesa(); let s = await st(); chiuso(s, "dopo Termina"); ok(w > h ? s.ria[3] < s.riep[2] : s.ria[1] < s.riep[0] && s.ria[2] === s.riep[2] && s.ria[3] === s.riep[3], "due isole, Riapri prima", s);
  await p.locator('#undo button[data-d="-1"]').click(); await attesa(); s = await st(); ok(s.fine === O("10:02"), "fine corretta di 1'", s.fine);
  await p.click("#bUn"); await attesa(); aperto(await st(), "dopo Annulla"); await p.click("#bAv"); await attesa(); await p.click("#bRia"); await attesa(); aperto(await st(), "dopo Riapri"); await p.click("#bAv"); await attesa();
  await p.reload(); await p.waitForSelector("#bRiep:visible"); await attesa(); chiuso(await st(), "riaperta la pagina");
  await p.click("#bRiep"); await attesa(); ok(await p.evaluate(() => document.getElementById("dDet").open && document.getElementById("dDetT").textContent === "Riepilogo turno" && document.querySelectorAll("#detF canvas").length === 1), "riepilogo aperto");
  const [d] = await Promise.all([p.waitForEvent("download"), p.click("#bDetC")]), t = fs.readFileSync(await d.path(), "latin1"); ok(t.includes("Servizio chiuso") && t.includes("(Effettivo)") && t.includes("(05:12-09:52)") && t.includes("Lavoro effettivo"), "PDF con gli orari effettivi"); ok(t.includes("/MediaBox [0 0 841.89 595.28]"), "PDF orizzontale"); ok(await p.evaluate(() => { const c = document.querySelector("#detF canvas"); return (c.width < c.height) === (innerWidth < innerHeight); }), "foglio nel verso dello schermo"); await p.click("#bDetX");
  await p.click("#bMod"); await attesa(); ok(!(await p.isVisible("#bRia")) && !(await p.isVisible("#bRiep")), "in Modifica turno"); await p.click("#bAnn"); await attesa(); chiuso(await st(), "dopo Modifica turno");
  await p.evaluate(() => vaiTurno("2026-12-09")); await attesa(); ok((await st()).vis === "bRia bRiep bMod", "turno di ieri", await st());
  await p.evaluate(() => { location.hash = "mese"; }); await attesa(); ok(!(await p.isVisible("#bRiep")), "non esce dal Turno");
  await p.context().close(); }));
await b.close(); srv.close(); console.log(n + " prove, " + err + " errori"); process.exit(err ? 1 : 0);
