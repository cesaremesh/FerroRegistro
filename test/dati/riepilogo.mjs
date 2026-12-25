// (25/12) PROVA DEL RIEPILOGO: a turno mai iniziato niente attività né linea; isola con carrello, Modifica turno e Dettagli; estratto senza orari effettivi.
// Uso: node test/dati/riepilogo.mjs   (dalla radice del repo).
import { createRequire } from "node:module"; const require = createRequire(import.meta.url); let pw; try { pw = require("playwright"); } catch (e) { pw = require(process.env.NODE_PATH + "/playwright"); } const { chromium } = pw;
const dir = process.cwd(), b = await chromium.launch(); let err = 0, n = 0; const ok = (c, t, x) => { n++; if (!c) { err++; console.log("✗", t, JSON.stringify(x)); } };
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const tipi = {".html":"text/html", ".js":"text/javascript", ".json":"application/json", ".css":"text/css", ".woff2":"font/woff2"};
const srv = http.createServer((q, r) => { const f = path.join(dir, q.url === "/" ? "index.html" : q.url.split("?")[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, {"Content-Type":tipi[path.extname(f)] || "application/octet-stream"}); r.end(fs.readFileSync(f)); }).listen(0);
const G = "2026-12-10", O = h => new Date(G + "T" + h + ":00+01:00").toISOString();
const A = [["Briefing","11:00","11:10","Bologna Centrale","Bologna Centrale",""],["Treno","11:10","12:30","Bologna Centrale","Prato Centrale","90001"],["Debriefing","12:30","12:40","Prato Centrale","Prato Centrale",""]];
const seq = A.map((x, i) => ({u:"r" + i, tipo:x[0], treno:x[5], loco:"", da:x[3], a:x[4], p_ini:O(x[1]), p_fine:O(x[2]), dur:(new Date(O(x[2])) - new Date(O(x[1])))/60000, inizio:null, fine:null, fermo:0, fermoDa:null, eventi:[], note:i === 1 ? "prova (a) \\ b" : "", stato:"prog"}));
const base = ([g, s]) => { if (localStorage.getItem("turno.benv")) return; localStorage.setItem("turno.benv", "1"); localStorage.setItem("turno.guida", "0"); localStorage.setItem("turno.schema", "2");
  localStorage.setItem("turno.v2." + g, JSON.stringify({id:g, data:g, seq:s, chiuso:false, rif:{inizio:s[0].p_ini, fine:s[2].p_fine}})); };
await Promise.all([[390, 800], [320, 640], [800, 360]].map(async ([w, h]) => {
  const p = await (await b.newContext({viewport:{width:w, height:h}, timezoneId:"Europe/Rome", locale:"it-IT"})).newPage(); await p.clock.setFixedTime(new Date("2026-12-10T09:00:00Z")); p.on("pageerror", e => ok(false, "errore pagina", e.message));
  await p.addInitScript(base, [G, seq]); await p.goto("http://localhost:" + srv.address().port + "/#turno"); await p.waitForSelector("#bAv:visible"); const attesa = () => p.waitForTimeout(300); await attesa();
  const st = () => p.evaluate(() => { const V = i => { const e = document.getElementById(i); return !!e && e.offsetWidth > 0 && e.offsetHeight > 0; };
    return {vis:["seq", "fuori", "bFine", "bMkT", "bMod", "bDet", "strip"].filter(V).join(" "), lim:document.getElementById("lim").textContent, larga:document.documentElement.scrollWidth > innerWidth, esce:["bMod", "bDet", "bAv"].filter(i => { const e = document.getElementById(i); return V(i) && e.scrollWidth > e.clientWidth; })}; });
  let s = await st(); ok(s.vis === "bMkT bMod bDet strip", "prima dell'inizio", s); ok(!s.larga && !s.esce.length, "misure", s); ok(/11:00-12:40.*max/.test(s.lim) && !/prevista/.test(s.lim), "riga degli orari", s.lim);
  await p.click("#bDet"); await attesa(); const f = await p.evaluate(() => { const c = document.querySelector("#detF canvas"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 200) n++; return {n, fogli:document.querySelectorAll("#detF canvas").length, aperta:document.getElementById("dDet").open}; });
  ok(f.aperta && f.fogli === 1 && f.n > 5000, "foglio disegnato", f);
  const pdf = async () => { const [d] = await Promise.all([p.waitForEvent("download"), p.click("#bDetC")]); return fs.readFileSync(await d.path(), "latin1"); };
  const t = await pdf(); ok(/^%PDF/.test(t) && t.includes("Lavoro programmato") && t.includes("(11:10-12:30)") && !/\(Effettivo\)|\(Stato\)|Straordinario/.test(t), "PDF senza orari effettivi", t.length);
  await p.click("#bDetX"); await attesa(); await p.click("#bAv"); await attesa(); s = await st(); ok(/seq/.test(s.vis) && !/bFine/.test(s.vis) && !/bDet/.test(s.vis), "a turno iniziato", s);
  await p.context().close(); }));
await b.close(); srv.close(); console.log(n + " prove, " + err + " errori"); process.exit(err ? 1 : 0);
