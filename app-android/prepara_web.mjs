// Prepara la cartella www/ dell'app Android copiando la PWA dalla radice del repo (stessa pagina, stessa logica JS).
// Differenze solo per l'app: niente service worker (i file sono già dentro l'APK) e in più nativo.js
// (notifiche a schermo spento, vibrazione, copia di sicurezza dei dati, Esporta con la condivisione di Android).
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const QUI = dirname(fileURLToPath(import.meta.url)), RADICE = join(QUI, ".."), WWW = join(QUI, "www");
rmSync(WWW, { recursive: true, force: true }); mkdirSync(WWW, { recursive: true });
for (const f of ["index.html", "manifest.webmanifest", "privacy.html", "font", "icone", "mappa", "crea"]) if (existsSync(join(RADICE, f))) cpSync(join(RADICE, f), join(WWW, f), { recursive: true });
cpSync(join(QUI, "nativo.js"), join(WWW, "nativo.js"));
let html = readFileSync(join(WWW, "index.html"), "utf8");
const prima = html.length;
html = html.replace(/<script>if \("serviceWorker" in navigator\)[^<]*<\/script>\n?/, "");
if (html.length === prima) console.warn("Attenzione: registrazione del service worker non trovata (ok se è stata tolta)");
const ver = process.env.EHIRAIL_VERSIONE || "sviluppo";
// (17/12) FR_STORE=1: build per il Play Store (AAB): niente controllo delle versioni su GitHub
const store = process.env.FR_STORE === "1";
// (25/12, Cesare) app senza internet: la pagina può leggere solo i file dentro l'app; l'APK installato a mano, in più, chiede a GitHub se c'è una versione nuova
const csp = `default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self' data: blob:${store ? "" : " https://api.github.com/repos/cesaremesh/FerroRegistro/"}; form-action 'none'; base-uri 'none'`;
if (!html.includes('<meta charset="utf-8">')) throw new Error("intestazione della pagina cambiata: manca il punto dove scrivere le regole di rete");
html = html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${csp}">`);
html = html.replace("</body>", `<script>window.EHIRAIL_APK = ${JSON.stringify(ver)};${store ? " window.FR_STORE = true;" : ""}</script>\n<script src="nativo.js"></script>\n</body>`);
writeFileSync(join(WWW, "index.html"), html);
console.log("www pronta, versione", ver);
