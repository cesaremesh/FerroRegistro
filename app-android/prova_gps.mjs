// Prova del GPS per le previsioni su un Android simulato (workflow "Prova GPS Android"). Uso: node prova_gps.mjs <app-debug.apk>
import { execFileSync } from "node:child_process";
const APP = "it.ferroregistro.app", adb = (...a) => execFileSync("adb", a, { encoding: "utf8", maxBuffer: 1 << 28 }), sh = c => adb("shell", c), dormi = ms => new Promise(r => setTimeout(r, ms));
let n = 0, err = 0; const ok = (c, t, x) => { n++; if (!c) err++; console.log(c ? "ok" : "NO", t, x === undefined ? "" : JSON.stringify(x)); };
adb("install", "-r", "-g", process.argv[2]); adb("logcat", "-c"); sh("svc power stayon false; settings put system screen_off_timeout 600000; settings put secure location_mode 3");
let ws = null, id = 0; const attese = new Map();
async function collega() {
  if (ws) try { ws.close(); } catch (e) {}
  for (let i = 0; i < 40; i++) { try { const pid = sh("pidof " + APP).trim(); adb("forward", "tcp:9333", "localabstract:webview_devtools_remote_" + pid); const L = await (await fetch("http://127.0.0.1:9333/json")).json(), p = L.find(x => x.type === "page");
      ws = new WebSocket(p.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); ws.onmessage = m => { const j = JSON.parse(m.data); if (attese.has(j.id)) { attese.get(j.id)(j); attese.delete(j.id); } }; return; } catch (e) { await dormi(1500); } }
  throw new Error("pagina non raggiungibile");
}
const js = async s => { const k = ++id; const r = await new Promise((ok, no) => { attese.set(k, ok); setTimeout(() => no(new Error("nessuna risposta: " + s.slice(0, 80))), 30000); ws.send(JSON.stringify({ id: k, method: "Runtime.evaluate", params: { expression: s, awaitPromise: true, returnByValue: true } })); }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result.result.value; };
const CAT = `(PV.C || pvCatena(JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /^turno\\.v2\\./.test(k)))).seq[1]))`; // il percorso: la pagina lo calcola col primo punto, se la mappa non era ancora pronta
const finche = async (s, t = 60) => { for (let i = 0; i < t; i++) { if (await js(s)) return true; await dormi(1000); } return false; };
const servizio = () => { const d = sh("dumpsys activity services " + APP); return /PosizioneService/.test(d) && /isForeground=true/.test(d); };
sh("am start -n " + APP + "/.MainActivity"); await collega(); await finche("document.readyState === 'complete' && typeof pvAcceso === 'function'"); // non la pagina vuota che c'è un attimo prima
ok(await js("navigator.geolocation === undefined"), "il GPS del browser è chiuso");
ok(!servizio(), "senza previsioni attive il GPS è spento");
// un turno inventato: treno in corso da 5 minuti
await js(`(() => { const o = new Date(), k = o.getFullYear() + "-" + String(o.getMonth() + 1).padStart(2, "0") + "-" + String(o.getDate()).padStart(2, "0"), z = m => new Date(+o + m*60000).toISOString(), a = (u, tipo, i, f, da, x, treno, stato) => ({u, tipo, treno, loco:"", da, a:x, p_ini:z(i), p_fine:z(f), dur:f - i, inizio:stato === "prog" ? null : z(i), fine:stato === "fatta" ? z(f) : null, fermo:0, fermoDa:null, eventi:[], note:"", stato});
  const s = (k, v) => localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); s("turno.v2." + k, {id:k, data:k, chiuso:false, rif:{inizio:z(-15), fine:z(120)}, seq:[a("d0", "Briefing", -15, -5, "Domodossola II", "Domodossola II", "", "fatta"), a("d1", "Treno", -5, 105, "Domodossola II", "Novara Boschetto", "90001", "corso"), a("d2", "Pausa", 105, 120, "Novara Boschetto", "Novara Boschetto", "", "prog")]});
  s("turno.mappa.imp", {base:"Domodossola II", raggio:150, pref:["Domodossola II", "Novara Boschetto"], loco:[], poi:[], linee:[]}); s("turno.benv", "1"); s("turno.guida", "0"); s("turno.schema", "2"); s("turno.suggerimenti", "no"); s("turno.previsioni", "1"); return true; })()`);
await dormi(10000); /* la WebView scrive su disco con calma */ sh("am force-stop " + APP); await dormi(1000); sh("am start -n " + APP + "/.MainActivity"); await collega();
ok(await finche("!!(window.PV && PV.id != null) && !!" + CAT, 60), "col treno in corso la pagina accende il GPS"); await dormi(3000);
if (!(await js("PV.id != null"))) { console.log("stato:", await js(`JSON.stringify({sim:!!window.frSim, geo:!!PV_GEO, on:localStorage.getItem("turno.previsioni"), turni:Object.keys(localStorage), plugin:Object.keys(Capacitor.Plugins), id:PV.id, err:PV.err, vista:document.hidden, testo:document.body.innerText.slice(0, 400)})`)); process.exit(1); }
ok(await js("navigator.geolocation === undefined"), "il GPS del browser resta chiuso anche con le previsioni attive"); ok(servizio(), "servizio in primo piano acceso"); ok(/GPS acceso per le previsioni/.test(sh("dumpsys notification --noredact")), "notifica fissa presente");
ok(/ACCESS_FINE_LOCATION/.test(sh("dumpsys package " + APP)) && !/ACCESS_BACKGROUND_LOCATION/.test(sh("dumpsys package " + APP)), "nessun permesso di posizione in sottofondo");
const punti = JSON.parse(await js(`(() => { const C = ${CAT}, R = 6378137, o = []; for (let m = 200; m < 14000; m += 150) { let j = 1; while (j < C.cum.length - 1 && C.cum[j] < m) j++; const u = (m - C.cum[j-1])/((C.cum[j] - C.cum[j-1]) || 1), x = C.pts[2*j-2] + (C.pts[2*j] - C.pts[2*j-2])*u, y = C.pts[2*j-1] + (C.pts[2*j+1] - C.pts[2*j-1])*u; o.push([(x/R*180/Math.PI).toFixed(6), ((2*Math.atan(Math.exp(y/R)) - Math.PI/2)*180/Math.PI).toFixed(6)]); } return JSON.stringify(o); })()`));
// i punti li dà il fornitore di prova di Android al posto del GPS: "emu geo fix" su questo telefono simulato si ferma al primo
sh("appops set com.android.shell android:mock_location allow; cmd location providers add-test-provider gps; cmd location providers set-test-provider-enabled gps true"); await dormi(2000);
const vai = async (da, a) => { for (let i = da; i < a; i++) { sh(`cmd location providers set-test-provider-location gps --location ${punti[i][1]},${punti[i][0]} --accuracy 5`); await dormi(5500); } };
await vai(0, 6); const s1 = await js("PV.s"); ok(s1 > 300, "la pagina riceve i punti e avanza sul percorso (metri)", s1); if (!(s1 > 300)) console.log("stato GPS:", sh("dumpsys location | grep -iE -A12 'gps provider|ferroregistro' | head -80"));
ok(await js("!!document.querySelector('.pvA')"), "nel Turno c'è l'arrivo come intervallo", await js("(document.querySelector('.pvA') || {}).textContent"));
// schermo spento
sh("input keyevent 223"); await dormi(3000); const prima = await js("PV.s"); await vai(6, 18); ok(servizio(), "a schermo spento il servizio resta acceso"); let s2 = await js("PV.s"); const spento = s2; sh("input keyevent 224; wm dismiss-keyguard"); await dormi(6000); s2 = await js("PV.s");
ok(s2 - prima > 1200, "i punti presi a schermo spento arrivano tutti", [Math.round(prima), Math.round(spento), Math.round(s2)]);
// niente posizione fuori dalla memoria: archivio dell'app, copie e registri
const tratti = [...new Set(punti.slice(0, 18).flatMap(p => [p[0].slice(0, 7), p[1].slice(0, 7)]))], dati = await js("JSON.stringify(Object.entries(localStorage)) + JSON.stringify(Object.entries(sessionStorage))");
ok(!tratti.some(t => dati.includes(t)) && !/latitude|accuracy/.test(dati), "nessuna posizione nella memoria salvata della pagina");
const log = adb("logcat", "-d"); const righe = log.split("\n").filter(r => new RegExp("\\b(" + tratti.map(t => t.replace(".", "\\.")).join("|") + ")").test(r) && !/gnss|gps_|Goldfish|emu/i.test(r)); ok(!righe.length, "nessuna posizione nei registri del telefono", righe.slice(0, 3).map(r => r.slice(0, 200)));
let file = ""; for (const t of [punti[3][1].slice(0, 7), punti[12][1].slice(0, 7)]) file += sh(`run-as ${APP} grep -rlF '${t}' /data/data/${APP}/app_webview /data/data/${APP}/files /data/data/${APP}/shared_prefs /data/data/${APP}/databases 2>/dev/null || true`); ok(!file.trim(), "nessuna posizione nei file dell'app", file.trim());
// i viaggi registrati: nel file escluso dal backup, non in localStorage, e ci sono ancora dopo un riavvio
const V = await js(`(() => { pvAggiungi("8_45.prova-uno>8_45.prova-due", 12, "giorno", 12); return pvTempi().viaggi.at(-1).id; })()`); await dormi(10000);
ok(await js("localStorage.getItem('turno.tempi') === null") && sh(`run-as ${APP} cat no_backup/tempi.json`).includes(V), "i viaggi stanno solo nel file fuori dal backup");
// "Spegni" nella notifica e fine treno
await js("(() => { localStorage.setItem('turno.previsioni', '0'); frPrevSpente(); return true; })()"); await dormi(3000); ok(!servizio(), "spegnendo le previsioni il GPS si spegne"); ok(await js("PV.s === null && PV.C === null"), "e la posizione sparisce dalla memoria");
await js("(() => { localStorage.setItem('turno.previsioni', '1'); frPrevSpente(); return true; })()"); await dormi(4000); ok(servizio(), "riattivandole si riaccende");
await js("document.querySelector('#bAv') ? (document.querySelector('#bAv').click(), true) : false"); await dormi(4000); ok(!servizio(), "a fine treno (tasto Avanti) il GPS si spegne da solo", await js("(document.querySelector('#pvN') || {}).textContent"));
sh("am force-stop " + APP); await dormi(1000); sh("am start -n " + APP + "/.MainActivity"); await collega();
ok(await finche(`typeof pvPronto !== 'undefined' && !!PV_DEP && pvTempi().viaggi.some(v => v.id === '${V}')`, 30), "dopo un riavvio i viaggi ci sono ancora");
// il backup di Android, fatto davvero con il deposito di prova del telefono simulato
adb("root"); await dormi(4000); adb("wait-for-device"); const TR = "com.android.localtransport/.LocalTransport"; sh("bmgr enable true; bmgr transport " + TR + "; settings put secure backup_local_transport_parameters 'is_encrypted=true'");
const es = sh("bmgr backupnow " + APP), arc = sh(`find /data/data/com.android.localtransport /data/user_de/0/com.android.localtransport -type f -name '${APP}' 2>/dev/null | head -1`).trim(), nomi = arc ? sh(`tar tf ${arc} 2>/dev/null || true`) : "";
ok(/app_webview\/.*Local Storage/.test(nomi), "il backup dell'app contiene i turni", [es.trim().split("\n").slice(-3), arc]); ok(!!arc && !/tempi\.json|no_backup/.test(nomi) && !sh(`grep -aF -c '${V}' ${arc} || true`).trim().match(/[1-9]/), "il backup dell'app non contiene i viaggi");
ok(!/FATAL EXCEPTION/.test(adb("logcat", "-d", "-s", "AndroidRuntime:E")), "nessun arresto dell'app");
console.log(n - err + " su " + n); process.exit(err ? 1 : 0);
