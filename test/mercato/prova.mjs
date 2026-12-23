// (23/12) PROVA DI FERROMERCATO NEL GRUPPO: database vero (Postgres) con server/ferromercato.sql, e tre telefoni finti (Chromium) che si scambiano un turno.
// 1) regole di accesso: dalle API si chiamano solo le funzioni fm_*, un gruppo non vede l'altro, i codici valgono una volta, i turni si cancellano a scambio chiuso;
// 2) l'app: invito, richiesta, offerte, scelta, annullo, applica, senza rete.
// Uso: PGURL=postgres://postgres:postgres@localhost:5432/postgres node test/mercato/prova.mjs   (dalla radice; database VUOTO di prova, mai quello vero)
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { spawn, execFileSync } from "node:child_process"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url); let pw; try { pw = require("playwright"); } catch (e) { pw = require(path.join(process.env.NODE_PATH || "", "playwright")); }
const PG = process.env.PGURL, RADICE = process.cwd(); if (!PG) { console.error("manca PGURL"); process.exit(1); }
if (!/@localhost[:/]|host=\/tmp/.test(PG)) { console.error("solo su un database di prova locale"); process.exit(1); }
const errori = []; const ok = (v, t) => { if (v) console.log("  ✓ " + t); else { errori.push(t); console.error("  ✗ " + t); } };
const sql = q => execFileSync("psql", [PG, "-v", "ON_ERROR_STOP=1", "-Atq", "-c", q], {encoding:"utf8", stdio:["ignore", "pipe", "pipe"]}).trim();
const prova = q => { try { sql(q); return ""; } catch (e) { return String(e.stderr); } };
// ruoli e permessi di partenza come su Supabase (i più larghi: le funzioni nuove sono aperte a tutti finché il nostro file non le chiude)
sql(`do $$ begin create role anon nologin; exception when duplicate_object then null; end $$; do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
  alter default privileges in schema public grant all on functions to anon, authenticated; alter default privileges in schema public grant all on tables to anon, authenticated; grant usage on schema public to anon, authenticated;`);
for (let i = 0; i < 2; i++) execFileSync("psql", [PG, "-v", "ON_ERROR_STOP=1", "-q1", "-f", "server/ferromercato.sql"], {stdio:"ignore"}); // due volte: rilanciarlo non deve fare danni
// finto Supabase: POST /rest/v1/rpc/<funzione> → la chiama col ruolo anon, come PostgREST
const CH = "sb_publishable_prova"; let giu = false, chiamate = 0;
const rpc = (fn, dati) => new Promise(fine => { if (!/^fm_[a-z_]+$/.test(fn) || !Object.keys(dati).every(k => /^[a-z]+$/.test(k))) return fine([404, {message:"no"}]);
  const L = v => v == null ? "null" : "'" + (typeof v === "object" ? JSON.stringify(v) : String(v)).replace(/'/g, "''") + "'";
  const q = `set role anon; select public.${fn}(${Object.entries(dati).map(([k, v]) => `"${k}" => ${L(v)}`).join(", ")});`, p = spawn("psql", [PG, "-v", "ON_ERROR_STOP=1", "-Atq"]); let o = "", e = "";
  p.stdout.on("data", d => o += d); p.stderr.on("data", d => e += d); p.on("close", c => fine(c ? [400, {message:(/ERROR:\s+(.*)/.exec(e) || [])[1] || e}] : [200, JSON.parse(o)])); p.stdin.end(q); });
const TIPI = {".html":"text/html", ".js":"text/javascript", ".json":"application/json", ".css":"text/css", ".woff2":"font/woff2", ".png":"image/png"};
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]);
  if (u.startsWith("/rest/v1/rpc/")) { let b = ""; q.on("data", d => b += d); q.on("end", async () => { chiamate++; if (giu) { r.writeHead(503); return r.end("fermo"); } if (q.headers.apikey !== CH) { r.writeHead(401); return r.end("{}"); }
    const [s, j] = await rpc(u.slice(13), JSON.parse(b)); r.writeHead(s, {"Content-Type":"application/json"}); r.end(JSON.stringify(j)); }); return; }
  const f = path.join(RADICE, u.endsWith("/") ? u + "index.html" : u); if (!fs.existsSync(f) || u === "/sw.js") { r.writeHead(404, {"Content-Type":"text/html"}); return r.end("<!doctype html>"); }
  let c = fs.readFileSync(f); if (u === "/index.html") { const t = c.toString(), n = t.replace(/const MK_SRV = \{url:"[^"]*", chiave:"[^"]*"\}/, `const MK_SRV = {url:location.origin, chiave:"${CH}"}`); if (n === t) { console.error("MK_SRV non trovato"); process.exit(1); } c = n; }
  r.writeHead(200, {"Content-Type":TIPI[path.extname(f)] || "application/octet-stream"}); r.end(c); });
await new Promise(k => srv.listen(0, k)); const URL0 = "http://localhost:" + srv.address().port;
const RPC = async (fn, d) => { const [s, j] = await rpc(fn, d); return s === 200 ? j : j.message; };
const K = c => c.repeat(64), G = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return new Intl.DateTimeFormat("sv-SE").format(d); };
const T = (d, i = 360, f = 840) => [{d, i, f, c:"SEGRETO", note:"SEGRETO", m:"MEC3", a:[["Treno", i, f - i, "SEGRETO", "SEGRETO", "SEGRETO"], ["<b>SEGRETO", i, 5]]}];

console.log("● database e accessi"); {
  const c0 = sql("select fm.inizio('Alfa', 'Capo')");
  for (const t of ["gruppi", "membri", "inviti", "richieste", "offerte"]) { ok(/permission denied/.test(prova(`set role anon; select * from fm.${t}`)), "anon non legge fm." + t); ok(/permission denied/.test(prova(`set role authenticated; select * from fm.${t}`)), "authenticated non legge fm." + t); }
  ok(/permission denied/.test(prova("set role anon; select fm.inizio('X', 'Y')")), "anon non può farsi amministratore");
  ok(/permission denied/.test(prova("set role authenticated; select public.fm_stato('x')")), "authenticated non usa le funzioni");
  ok(sql("select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'fm' and c.relkind = 'r' and not c.relrowsecurity") === "0", "RLS accesa su tutte le tabelle");
  const a = await RPC("fm_entra", {codice:c0.toLowerCase(), nome:"Capo", chiave:K("a")}); ok(a.admin && a.gruppo === "Alfa", "l'amministratore entra");
  ok((await RPC("fm_entra", {codice:c0, nome:"Capo", chiave:K("a")})).admin, "riprovare con la stessa chiave va bene"); ok(await RPC("fm_entra", {codice:c0, nome:"Ladro", chiave:K("9")}) === "fm:codice", "il codice vale una volta sola");
  const inv = async (per, impresa) => (await RPC("fm_invita", {chiave:K("a"), per, impresa})).codice;
  await RPC("fm_entra", {codice:await inv("Bea"), nome:"Bea", chiave:K("b")}); await RPC("fm_entra", {codice:await inv("Ciro"), nome:"Ciro", chiave:K("c")}); await RPC("fm_entra", {codice:await inv("Zoe", "Beta"), nome:"Zoe", chiave:K("d")});
  ok(await RPC("fm_invita", {chiave:K("b"), per:"X Y"}) === "fm:admin" && await RPC("fm_elenco", {chiave:K("b")}) === "fm:admin" && /fm:admin/.test(await RPC("fm_togli", {chiave:K("b"), chi:"00000000-0000-0000-0000-000000000000"})), "solo l'amministratore invita, elenca e toglie");
  ok(await RPC("fm_stato", {chiave:K("9")}) === "fm:accesso" && await RPC("fm_stato", {chiave:"' or 1=1"}) === "fm:accesso", "senza chiave giusta niente");
  const sc = await inv("Tardi"); sql("update fm.inviti set scade = now() - interval '1 minute' where usato_da is null"); ok(await RPC("fm_entra", {codice:sc, nome:"Tardi", chiave:K("e")}) === "fm:scaduto", "codice scaduto rifiutato");
  const pub = (k, id, n = 5) => RPC("fm_pubblica", {chiave:K(k), id, d:G(n), g:1, fl:[360, 840], tu:T(G(n))});
  await pub("b", "richiesta1"); await pub("b", "richiesta1"); ok(sql("select tu from fm.richieste") === `[{"a": [["Treno", 360, 480], ["Altro", 360, 5]], "d": "${G(5)}", "f": 840, "i": 360, "m": "MEC3"}]`, "il server scarta treni, località, codice e note"); ok(await RPC("fm_pubblica", {chiave:K("b"), id:"malattia1", d:G(6), g:1, fl:[0, 60], tu:[{d:G(6), ass:"mutua"}]}) === "fm:dati", "ferie e mutua rifiutate"); let c = await RPC("fm_stato", {chiave:K("c")}), z = await RPC("fm_stato", {chiave:K("d")});
  ok(c.richieste.length === 1 && c.richieste[0].n === "Bea", "il collega vede la richiesta, una sola volta"); ok(z.gruppo === "Beta" && z.richieste.length === 0, "l'altra impresa non vede niente");
  ok(await RPC("fm_offri", {chiave:K("d"), richiesta:"richiesta1", offerta:"offertaZ1", tu:T(G(5))}) === "fm:chiusa", "l'altra impresa non può offrire"); ok(await RPC("fm_offri", {chiave:K("b"), richiesta:"richiesta1", offerta:"offertaB1", tu:T(G(5))}) === "fm:dati", "non si offre a sé stessi");
  ok(await pub("b", "x") === "fm:dati" && await pub("b", "passata01", -1) === "fm:dati" && await pub("c", "richiesta1") === "fm:dati", "dati sbagliati rifiutati");
  await RPC("fm_offri", {chiave:K("c"), richiesta:"richiesta1", offerta:"offertaC1", tu:T(G(5), 900, 1300)}); const a2 = await RPC("fm_offri", {chiave:K("a"), richiesta:"richiesta1", offerta:"offertaA1", tu:T(G(5), 1000, 1400)});
  ok(a2.richieste[0].offerte === null && a2.richieste[0].offerta.o === "offertaA1", "chi offre non vede le offerte degli altri"); ok((await RPC("fm_stato", {chiave:K("b")})).richieste[0].offerte.length === 2, "chi chiede vede tutte le offerte");
  ok(await RPC("fm_scegli", {chiave:K("c"), richiesta:"richiesta1", offerta:"offertaC1"}) === "fm:chiusa", "sceglie solo chi ha chiesto");
  await RPC("fm_scegli", {chiave:K("b"), richiesta:"richiesta1", offerta:"offertaC1"}); ok(await RPC("fm_scegli", {chiave:K("b"), richiesta:"richiesta1", offerta:"offertaA1"}) === "fm:chiusa", "una scelta alla volta");
  ok((await RPC("fm_stato", {chiave:K("a")})).richieste[0].scelta === null, "chi non è scelto non sa chi è stato scelto"); ok(await RPC("fm_applicata", {chiave:K("a"), richiesta:"richiesta1"}) === "fm:dati", "applica solo chi fa lo scambio");
  await RPC("fm_applicata", {chiave:K("c"), richiesta:"richiesta1"}); ok(await RPC("fm_ritira", {chiave:K("b"), richiesta:"richiesta1"}) === "fm:applicata" && await RPC("fm_scegli", {chiave:K("b"), richiesta:"richiesta1", offerta:null}) === "fm:applicata", "dopo il primo Applica non si annulla");
  await RPC("fm_applicata", {chiave:K("b"), richiesta:"richiesta1"}); ok(sql("select stato || coalesce(tu::text, '-') || (select count(*) from fm.offerte) from fm.richieste") === "chiusa-0", "applicato da tutti e due: turni e offerte cancellati");
  await pub("b", "richiesta2"); sql("update fm.richieste set d = current_date - 3"); await RPC("fm_stato", {chiave:K("a")}); ok(sql("select count(*) from fm.richieste") === "0", "scaduta: cancellata");
  await pub("b", "richiesta3"); await RPC("fm_offri", {chiave:K("c"), richiesta:"richiesta3", offerta:"offertaC3", tu:T(G(5), 900, 1300)}); await RPC("fm_scegli", {chiave:K("b"), richiesta:"richiesta3", offerta:"offertaC3"});
  const el = await RPC("fm_elenco", {chiave:K("a")}); await RPC("fm_togli", {chiave:K("a"), chi:el.membri.find(x => x.nome === "Ciro").id}); ok(await RPC("fm_stato", {chiave:K("c")}) === "fm:accesso", "chi è tolto non entra più");
  const rb = (await RPC("fm_stato", {chiave:K("b")})).richieste[0]; ok(rb.stato === "aperta" && rb.offerte.length === 0, "se il collega scelto esce la richiesta torna aperta");
  await RPC("fm_ritira", {chiave:K("b"), richiesta:"richiesta3"}); ok((await pub("b", "richiesta3")).richieste[0].stato === "aperta", "una richiesta ritirata si può ripubblicare"); await RPC("fm_esci", {chiave:K("b")}); ok(sql("select count(*) from fm.richieste") === "0", "uscendo dal gruppo spariscono le sue richieste");
  sql("truncate fm.gruppi cascade"); }

console.log("● tre telefoni"); {
  const br = await pw.chromium.launch(), g = G(5), perr = [];
  const tel = async (nome, i, f) => { const x = await br.newContext({viewport:{width:393, height:851}, serviceWorkers:"block", locale:"it-IT", timezoneId:"Europe/Rome"}), p = await x.newPage(); p.setDefaultTimeout(6000); p.on("pageerror", e => perr.push(nome + ": " + e.message)); await p.goto(URL0 + "/vuota.html");
    const hm = m => g + " " + String(Math.floor(m/60)).padStart(2, "0") + ":" + String(m%60).padStart(2, "0"); const P = {data:g, codice:"T-" + nome, mec:"MEC3", fascia:"diurno", inizio:hm(i), fine:hm(f), attivita:[{tipo:"Treno", nome:"Treno", inizio:hm(i), fine:hm(f), durata:f - i, da:"Alfa", a:"Beta", treno:"100" + nome.length}]};
    await p.evaluate(([k, v]) => { localStorage.setItem("turno.prog." + k, v); localStorage.setItem("turno.benv", "1"); }, [g, JSON.stringify(P)]); await p.goto(URL0 + "/index.html#mercato"); await p.waitForTimeout(1200); return {nome, x, p}; };
  const A = await tel("Anna", 360, 780), B = await tel("Bruno", 900, 1320), C = await tel("Carla", 300, 700), tutti = [A, B, C];
  const entra = async (t, c) => { await t.p.fill("#fgCod", c); await t.p.fill("#fgN", t.nome); await t.p.click("#fgEntra"); await t.p.waitForSelector("#fgDentro:not([hidden])"); };
  const agg = async t => { await t.p.click("#fgAgg"); await t.p.waitForFunction(() => !document.getElementById("fgAgg").disabled); await t.p.waitForTimeout(150); }, bot = (t, n) => t.p.locator("#fmL button", {hasText:n}).first(), testo = t => t.p.innerText("#vK"), foto = async (t, n) => { if (process.env.FOTO) await t.p.screenshot({path:path.join(process.env.FOTO, n + ".png"), fullPage:true}); };
  await foto(A, "1_entra"); await entra(A, sql("select fm.inizio('Gruppo Esempio', 'Anna')")); ok(/^Gruppo Esempio/im.test(await testo(A)), "Anna (amministratrice) entra");
  await A.p.click("#fgAdm summary"); const invita = async n => { await A.p.fill("#fgP", n); const prima = await A.p.innerText("#fgCc").catch(() => ""); await A.p.click("#fgInv"); await A.p.waitForFunction(x => { const e = document.getElementById("fgCc"); return e.offsetParent && e.textContent && e.textContent !== x; }, prima); return A.p.innerText("#fgCc"); };
  await entra(B, await invita("Bruno")); await entra(C, await invita("Carla")); await agg(A); await foto(A, "2_inviti"); ok(!(await B.p.isVisible("#fgAdm")), "chi non è amministratore non vede gli inviti");
  const crea = async t => { await t.p.evaluate(k => window.frApri(k), g); await t.p.waitForTimeout(300); await t.p.click("#bMkT"); await t.p.waitForSelector("#dMk[open]"); if (t === B) await foto(t, "3_nuova"); ok(await t.p.innerText("#bMkOk").then(x => /pubblica nel gruppo/i.test(x)), "il tasto è Pubblica nel gruppo"); await t.p.click("#bMkOk"); await t.p.waitForTimeout(600); };
  // senza rete la richiesta aspetta e poi parte da sola
  giu = true; await crea(B); ok(/da inviare al gruppo/i.test(await testo(B)), "senza server resta da inviare"); giu = false; await agg(B); ok(/in attesa di offerte/i.test(await testo(B)), "poi parte da sola");
  await agg(A); await agg(C); ok(/Richiesta di Bruno/.test(await testo(A)) && /Richiesta di Bruno/.test(await testo(C)), "i colleghi la vedono senza link"); await foto(A, "4_richiesta");
  await A.p.evaluate(() => { location.hash = "mese"; }); await A.p.waitForTimeout(300); ok(await A.p.locator(".mG .fmS").count() === 0, "la richiesta di un collega non segna il mio calendario"); await A.p.evaluate(() => { location.hash = "mercato"; }); await A.p.waitForTimeout(500);
  for (const t of [A, C]) { await bot(t, "Offri il mio turno").click(); await t.p.waitForTimeout(600); ok(/offerta inviata/i.test(await testo(t)), t.nome + " offre"); }
  ok(!/T-|100\d|Alfa|Beta/.test(sql("select string_agg(x, ' ') from (select tu::text x from fm.richieste union all select tu::text from fm.offerte) z")), "l'app non manda treni, località e codici");
  await agg(B); ok(/2 offerte/i.test(await testo(B)), "Bruno riceve le due offerte"); await foto(B, "5_offerte");
  const scegli = async n => { const b = B.p.locator(".fmO", {hasText:n}).locator("button"); await b.click(); if (/tocca ancora/i.test(await b.innerText({timeout:300}).catch(() => ""))) await b.click(); await B.p.waitForTimeout(600); };
  const due = async (t, n) => { const b = bot(t, n); await b.click(); await t.p.locator("#fmL button", {hasText:/tocca ancora/i}).first().click(); await t.p.waitForTimeout(600); };
  await scegli("Carla"); ok(/Hai scelto Carla/.test(await testo(B)), "Bruno sceglie Carla"); await agg(A); await agg(C); ok(/ha scelto il tuo turno/.test(await testo(C)) && /scelto un altro collega/i.test(await testo(A)), "Carla è scelta, Anna lo vede"); await due(C, "Annulla scambio"); await agg(B); await agg(A); ok(/1 offerta/i.test(await testo(B)) && /offerta inviata/i.test(await testo(A)), "Carla annulla: richiesta aperta, l'offerta di Anna vale ancora");
  await scegli("Anna"); ok(/Hai scelto Anna/.test(await testo(B)), "Bruno sceglie Anna"); await agg(A); await foto(A, "6_scelta");
  await bot(A, "Applica").click(); await A.p.waitForTimeout(900); await agg(B); await due(B, "Annulla scambio"); ok(/già applicato/.test(await testo(B)), "dopo l'Applica di Anna, Bruno non può annullare");
  await bot(B, "Applica").click(); await B.p.waitForTimeout(900); const cod = t => t.p.evaluate(k => (JSON.parse(localStorage.getItem("turno.prog." + k)) || {}).inizio.slice(11), g); ok(await cod(A) === "15:00" && await cod(B) === "06:00", "i turni sono scambiati sui due telefoni");
  ok(sql("select stato || coalesce(tu::text, '-') || (select count(*) from fm.offerte) from fm.richieste") === "chiusa-0", "sul server non resta nessun turno");
  const exp = await A.p.evaluate(() => { const k = JSON.parse(localStorage.getItem("fr.mercato.gruppo")).chiave; return Object.keys(localStorage).filter(x => /^turno\./.test(x)).some(x => localStorage.getItem(x).includes(k)); }); ok(!exp, "la chiave del telefono non è tra i dati esportati");
  // un collega con nome e turno pieni di codice HTML non fa danni
  await crea(C); sql(`update fm.membri set nome = '<img src=x onerror=1>' where nome = 'Carla'; update fm.richieste set tu = '[{"d":"${g}","i":840,"f":1260,"c":"<img src=x onerror=window.rotto=1>","a":[["<b>",840,420,"<img src=x onerror=window.rotto=1>","a","b"]]}]' where stato = 'aperta'`);
  await B.p.evaluate(() => { location.hash = "mercato"; }); await agg(B); await B.p.waitForTimeout(500); ok(await B.p.evaluate(() => !window.rotto && !document.querySelector("#vK img") && !localStorage.getItem("turno.mercato").includes("<img")), "HTML nei dati di un collega non entra nella pagina");
  await B.p.click("#fgDentro > details:last-of-type summary"); await B.p.click("#fgEsci"); await B.p.click("#fgEsci"); await B.p.waitForSelector("#fgFuori:not([hidden])"); ok(sql("select count(*) from fm.membri") === "2", "Bruno esce dal gruppo"); await foto(B, "7_uscito");
  ok(!perr.length, "nessun errore nelle pagine " + perr.join(" | ")); for (const t of tutti) await t.x.close(); await br.close(); }
srv.close(); if (errori.length) { console.error("\n" + errori.length + " problemi"); process.exit(1); } console.log("\nFerroMercato nel gruppo: tutto a posto (" + chiamate + " chiamate).");
