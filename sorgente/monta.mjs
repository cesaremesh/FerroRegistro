// Ricompone index.html dalle parti di questa cartella, in ordine di nome, e aggiorna la versione in sw.js.
//   node sorgente/monta.mjs              ricompone (da lanciare dopo ogni modifica alle parti)
//   node sorgente/monta.mjs --controlla  non scrive: errore se index.html, sw.js o INDICE.md non corrispondono alle parti
//   node sorgente/monta.mjs dove NOME    in quale parte è definito NOME (funzione, variabile, id o classe) e dove è usato
//   node sorgente/monta.mjs riga 5000    a quale parte corrisponde la riga 5000 di index.html (per leggere gli errori)
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const QUI = dirname(fileURLToPath(import.meta.url)), RADICE = join(QUI, "..");
const parti = readdirSync(QUI).filter(f => /^\d{3}-.+\.(html|css|js)$/.test(f)).sort().map(nome => ({ nome, testo: readFileSync(join(QUI, nome), "utf8") }));
const errori = [];
const [cosa, arg] = process.argv.slice(2);

let riga = 1;
for (const p of parti) {
  if (!p.testo.endsWith("\n")) errori.push(`${p.nome}: manca l'a capo in fondo`);
  p.da = riga;
  riga += p.testo.split("\n").length - 1;
}
const diRiga = n => { const p = parti.findLast(x => x.da <= n); return `sorgente/${p.nome}:${n - p.da + 1}`; };

if (cosa === "riga") {
  if (!(+arg >= 1)) { console.error("Uso: node sorgente/monta.mjs riga NUMERO"); process.exit(1); }
  console.log(diRiga(+arg));
} else if (cosa === "dove") {
  if (!arg) { console.error("Uso: node sorgente/monta.mjs dove NOME"); process.exit(1); }
  dove(arg);
} else if (!cosa || cosa === "--controlla") {
  monta(cosa === "--controlla");
} else {
  console.error(`Comando sconosciuto: ${cosa}`);
  process.exit(1);
}

function dove(nome) {
  const n = nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parola = new RegExp(`(?<![\\w$])${n}(?![\\w$])`, "g");
  const def = new RegExp(`(?:function\\s+|(?:const|let|var)\\s+(?:[^;]*?,\\s*)?|id="|window\\.)${n}(?:"|\\s*[=(,;])`);
  const usi = [];
  for (const p of parti) {
    let conta = 0;
    p.testo.split("\n").forEach((l, i) => {
      const m = l.match(parola);
      if (!m) return;
      conta += m.length;
      const d = def.exec(l);
      if (d) console.log(`sorgente/${p.nome}:${i + 1}  ${l.slice(Math.max(0, d.index), d.index + 120).trim()}`);
    });
    if (conta) usi.push(`${p.nome} (${conta})`);
  }
  console.log(usi.length ? "Usato in: " + usi.join(", ") : "Non trovato");
}

function monta(soloControllo) {
  const html = parti.map(p => p.testo).join("");
  // sintassi: ogni <script> scritto nella pagina, con la parte e la riga dell'errore
  for (const m of html.matchAll(/^<script>([^]*?)<\/script>/gm)) {
    const prima = html.slice(0, m.index).split("\n").length;
    try { new vm.Script(m[1], { filename: "pagina", lineOffset: prima - 1 }); }
    catch (e) { const r = /pagina:(\d+)/.exec(e.stack); errori.push(`${r ? diRiga(+r[1]) : "?"}: ${e.message}`); }
  }
  const indice = readFileSync(join(QUI, "INDICE.md"), "utf8");
  for (const p of parti) if (!indice.includes("`" + p.nome + "`")) errori.push(`INDICE.md: manca ${p.nome}`);
  for (const [, n] of indice.matchAll(/`(\d{3}-[^`]+)`/g)) if (!parti.some(p => p.nome === n)) errori.push(`INDICE.md: ${n} non esiste`);
  if (errori.length) fine();

  // versione della cache: impronta di tutti i file elencati in sw.js, così i telefoni si accorgono della pagina nuova
  const sw = readFileSync(join(RADICE, "sw.js"), "utf8");
  const vecchia = /versione (\w+)/.exec(sw)[1];
  const file = new Set(JSON.parse(/FILE = (\[.*?\]);/.exec(sw)[1]));
  file.delete("./");
  file.add("index.html");
  const h = createHash("md5");
  for (const f of [...file].sort()) h.update(f === "index.html" ? html : readFileSync(join(RADICE, f)));
  const nuova = h.digest("hex").slice(0, 10);

  if (soloControllo) {
    if (readFileSync(join(RADICE, "index.html"), "utf8") !== html) errori.push("index.html non corrisponde alle parti in sorgente/: modificare le parti, poi node sorgente/monta.mjs");
    if (nuova !== vecchia) errori.push("sw.js non aggiornato: node sorgente/monta.mjs");
    if (errori.length) fine();
    console.log(`Tutto uguale: ${parti.length} parti, versione ${nuova}`);
    return;
  }
  writeFileSync(join(RADICE, "index.html"), html);
  writeFileSync(join(RADICE, "sw.js"), sw.replaceAll(vecchia, nuova));
  console.log(`index.html ricomposto da ${parti.length} parti, versione ${vecchia === nuova ? nuova + " (invariata)" : vecchia + " -> " + nuova}`);
}

function fine() {
  for (const e of errori) console.error("ERRORE " + e);
  process.exit(1);
}
