// (25/12) Usata da .github/workflows/senza-internet.yml: installa l'app sul telefono simulato e la interroga dal vivo (serve Node 22+ e adb).
// Uso: node prova_senza_internet.mjs <app-debug.apk>
import { execFileSync } from "node:child_process"; import { writeFileSync } from "node:fs";
const ID = "it.ferroregistro.app", adb = (...a) => execFileSync("adb", a, { encoding: "utf8", maxBuffer: 5e7 }), aspetta = ms => new Promise(r => setTimeout(r, ms));
adb("install", "-r", "-g", process.argv[2]); adb("shell", "am", "start", "-W", "-n", ID + "/.MainActivity");
let pag = null;
for (let i = 0; i < 40 && !pag; i++) { await aspetta(1500); try { const pid = adb("shell", "pidof", ID).trim(); adb("forward", "tcp:9333", "localabstract:webview_devtools_remote_" + pid); pag = (await (await fetch("http://127.0.0.1:9333/json")).json()).find(p => p.type === "page"); } catch (e) {} }
if (!pag) { console.log("✗ l'app non si è aperta"); console.log(adb("logcat", "-d", "-t", "200")); process.exit(1); }
const ws = new WebSocket(pag.webSocketDebuggerUrl.replace("localhost", "127.0.0.1")); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
let n = 0; const attese = new Map(); ws.onmessage = m => { const j = JSON.parse(m.data); if (attese.has(j.id)) { attese.get(j.id)(j); attese.delete(j.id); } };
const chiedi = (method, params) => new Promise(ok => { attese.set(++n, ok); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async f => { const r = (await chiedi("Runtime.evaluate", { expression: "(" + f + ")()", awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
let err = 0; const ok = (c, t, x) => { console.log(c ? "✓" : "✗", t, x === undefined ? "" : JSON.stringify(x)); if (!c) err++; };
await aspetta(4000);
ok(await js("() => typeof limiti === 'function' && !!window.Capacitor && window.Capacitor.isNativePlatform()"), "pagina e parte Android caricate");
ok(await js("() => document.fonts.load('600 16px \"Barlow Condensed\"').then(f => f.length > 0)"), "caratteri dentro l'app");
const rete = await js("async () => { const I = await (await fetch('mappa/indice.json')).json(), k = Object.keys(I.riquadri)[0], r = await fetch('mappa/r/' + k + '.json'); return { stazioni: I.stazioni.length, riquadro: r.ok }; }"); ok(rete.stazioni > 1000 && rete.riquadro, "mappa dentro l'app", rete);
const est = await js("async () => { const o = {}; for (const u of ['https://api.github.com/repos/cesaremesh/FerroRegistro/releases/latest', 'https://example.com/']) o[u] = await fetch(u, { mode: 'no-cors' }).then(() => 'riuscito', () => 'bloccato'); return o; }"); ok(Object.values(est).every(v => v === "bloccato"), "la pagina non esce in rete", est);
const nat = await js("async () => { try { const r = await window.Capacitor.nativePromise('CapacitorHttp', 'request', { url: 'https://api.github.com/', method: 'GET' }); return 'riuscito ' + r.status; } catch (e) { return 'bloccato: ' + (e.message || e); } }"); ok(/^bloccato/.test(nat), "nemmeno la parte Android esce in rete", nat);
await js("() => { localStorage.setItem('turno.benv', '1'); localStorage.setItem('turno.guida', '0'); location.hash = 'mappa'; location.reload(); }"); await aspetta(9000);
ok(await js("() => !!(window.MP || (typeof MP !== 'undefined' && MP)).rete"), "scheda Mappa disegnata");
writeFileSync("prova_mappa.png", execFileSync("adb", ["exec-out", "screencap", "-p"], { maxBuffer: 5e7 }));
console.log(err + " errori"); process.exit(err ? 1 : 0);
