// (20/12) PROVA DEL FORMATO DATI: i dati salvati da ogni versione vecchia dell'app devono arrivare intatti nella versione nuova.
// Per ogni file vN.json di questa cartella (localStorage com'era nella versione N): lo carica nel telefono finto, apre l'app nuova e controlla che
//  1) ogni chiave e ogni campo di prima ci sia ancora, con lo stesso valore (l'app può solo AGGIUNGERE campi);
//  2) la versione dei dati (turno.schema) sia quella dell'app;
//  3) "Tutti i dati (JSON)" esportato e reimportato su un telefono vuoto riporti tutto;
//  4) un dato illeggibile venga messo da parte (turno.danneggiato.*) e non perso.
// Uso: node test/dati/prova.mjs   (dalla radice del repo; serve playwright con chromium). Esce con errore se qualcosa si perde.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url); let pw; try { pw = require("playwright"); } catch (e) { pw = require(path.join(process.env.NODE_PATH || "", "playwright")); }
const RADICE = process.cwd(), QUI = path.dirname(new URL(import.meta.url).pathname);
const html = fs.readFileSync(path.join(RADICE, "index.html"), "utf8"), SCHEMA = +(/const FD_SCHEMA = (\d+)/.exec(html) || [])[1];
if (!SCHEMA) { console.error("FD_SCHEMA non trovato in index.html"); process.exit(1); }
const TIPI = {".html":"text/html", ".js":"text/javascript", ".json":"application/json", ".css":"text/css", ".woff2":"font/woff2", ".png":"image/png", ".webmanifest":"application/json"};
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; if (p === "/sw.js") { r.writeHead(404); return r.end(); }
  const f = path.join(RADICE, p); if (!f.startsWith(RADICE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404, {"Content-Type":"text/html"}); return r.end("<!doctype html>vuota"); }
  r.writeHead(200, {"Content-Type": TIPI[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(r); });
await new Promise(ok => srv.listen(0, ok)); const URL0 = "http://localhost:" + srv.address().port;
const errori = []; const ko = (t) => { errori.push(t); console.error("  ✗ " + t); };
const J = s => { try { return {ok:true, v:JSON.parse(s)}; } catch (e) { return {ok:false}; } };
// tutto ciò che c'era in a c'è ancora in b (b può avere campi in più)
function contiene(a, b, dove){ if (a === null || typeof a !== "object") { if (a !== b) ko(dove + ": era " + JSON.stringify(a) + ", ora " + JSON.stringify(b)); return; }
  if (b === null || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) { ko(dove + ": tipo cambiato"); return; }
  if (Array.isArray(a)) { if (b.length < a.length) ko(dove + ": elementi persi (" + a.length + " → " + b.length + ")"); a.forEach((x, i) => contiene(x, b[i], dove + "[" + i + "]")); return; }
  for (const k of Object.keys(a)) { if (!(k in b)) ko(dove + "." + k + ": campo perso"); else contiene(a[k], b[k], dove + "." + k); } }
function confronta(prima, dopo, quale){ for (const [k, v] of Object.entries(prima)) {
  if (k === "turno.ultimaCopia" || k === "turno.schema") continue; // cambiano per forza (esportazione, migrazione)
  if (!(k in dopo)) { ko(quale + ": chiave persa " + k); continue; }
  const a = J(v), b = J(dopo[k]); if (a.ok && b.ok && typeof a.v === "object") contiene(a.v, b.v, quale + " " + k); else if (v !== dopo[k]) ko(quale + " " + k + ": testo cambiato"); } }
async function apri(browser, dati){ const ctx = await browser.newContext({acceptDownloads:true, serviceWorkers:"block"}), p = await ctx.newPage(), perr = [];
  p.on("pageerror", e => perr.push(e.message)); await p.goto(URL0 + "/__vuota.html");
  await p.evaluate(d => { localStorage.clear(); for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v); }, dati || {});
  await p.goto(URL0 + "/index.html"); await p.waitForTimeout(2500); return {ctx, p, perr}; }
const leggi = p => p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
const browser = await pw.chromium.launch();
const file = fs.readdirSync(QUI).filter(f => /^v\d+\.json$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
for (const f of file) { console.log("● " + f); const prima = JSON.parse(fs.readFileSync(path.join(QUI, f), "utf8")).localStorage;
  const A = await apri(browser, prima), dopo = await leggi(A.p);
  confronta(prima, dopo, "avvio"); if (dopo["turno.schema"] !== String(SCHEMA)) ko("turno.schema = " + dopo["turno.schema"] + ", atteso " + SCHEMA);
  A.perr.forEach(e => ko("errore nella pagina: " + e));
  // Esporta tutto → telefono vuoto → Importa
  const dl = A.p.waitForEvent("download", {timeout:10000});
  await A.p.evaluate(() => { document.getElementById("bEsp").click(); document.querySelector('#dEsp button[data-f="tutto"]').click(); });
  const tmp = path.join(QUI, ".esportato.json"); await (await dl).saveAs(tmp); await A.ctx.close();
  const B = await apri(browser, {}); await B.p.setInputFiles("#fImp", tmp); await B.p.waitForTimeout(4500); // l'import riavvia l'app
  confronta(prima, await leggi(B.p), "esporta+importa"); B.perr.forEach(e => ko("errore nella pagina (import): " + e)); await B.ctx.close(); fs.rmSync(tmp, {force:true}); }
// dato illeggibile: messo da parte, non perso
console.log("● dato illeggibile"); { const C = await apri(browser, {"turno.notifiche":"{rotto", "turno.impostazioni":"[1,2"}), d = await leggi(C.p);
  for (const k of ["notifiche", "impostazioni"]) { const c = Object.keys(d).find(x => x.startsWith("turno.danneggiato." + k + ".")); if (!c || d[c] !== (k === "notifiche" ? "{rotto" : "[1,2")) ko("illeggibile " + k + ": copia non trovata"); }
  C.perr.forEach(e => ko("errore nella pagina: " + e)); await C.ctx.close(); }
await browser.close(); srv.close();
if (errori.length) { console.error("\n" + errori.length + " problemi: l'aggiornamento farebbe perdere dati."); process.exit(1); }
console.log("\nTutti i dati arrivano intatti nella versione nuova (schema " + SCHEMA + ").");
