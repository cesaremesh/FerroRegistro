// ===== (24/12, Cesare) SONNO: spia per il turno e deficit degli ultimi 14 giorni =====
// Il sonno abituale si compila da solo; si chiede qualcosa solo se un turno, con la fascia di rispetto (preparazione e viaggio, uguale prima e dopo), tocca quelle ore.
// Archivio turno.sonno {versione, dal, bisogno, abituali:[{dal, scritto, fascia, letto, sveglia}], notti:{"<giorno><n|g|p>":{sonni:[{a, b, auto?}], creato, aggiornato}}}.
// In notti ci sono SOLO quelle scritte dall'utente: le altre si ricalcolano. Cambiando gli orari abituali le notti già passate restano com'erano (per questo abituali è un elenco).
const SN_KEY = "turno.sonno", SN_P = 15*M, SN_H = 60*M, SN_G = 24*SN_H, SN_LIM = {fascia:[0,240], letto:[-300,240], sveglia:[240,720], bisogno:[300,600]};
const SN_BASE = {fascia:90, letto:-60, sveglia:420}; // minuti; letto e sveglia contati dalla mezzanotte
const snLeggi = () => { try { const v = JSON.parse(localStorage.getItem(SN_KEY) || "null"); if (v && v.dal && Array.isArray(v.abituali) && v.abituali.length) { if (!v.notti) v.notti = {}; return v; } } catch(e) {} return null; };
let SN = snLeggi(), snF = [], snB = null, snTr = null, snAnn = null, snAnnT = 0, snNuovo = Object.assign({bisogno:495}, SN_BASE); // snF = finestre libere, snB = quella aperta (bozza)
const snMin = x => { const d = new Date(x); return d.getHours()*60 + d.getMinutes(); }, snK = x => kDi(new Date(x)), snAl = (k, m) => { const [y, mo, g] = k.split("-").map(Number); return new Date(y, mo - 1, g, 0, m).getTime(); };
const snHm = x => hm(new Date(x)), snMm = m => { m = (m + 1440) % 1440; return pad(Math.floor(m/60)) + ":" + pad(m%60); }, snGg = x => { const d = new Date(x); return GIORNI[d.getDay()].slice(0, 3) + " " + d.getDate(); };
const snDur = ms => { const m = Math.max(0, Math.round(ms/M)); return Math.floor(m/60) + " h" + (m%60 ? " " + pad(m%60) : ""); }, snGiu = x => Math.floor(x/SN_P)*SN_P, snSu = x => Math.ceil(x/SN_P)*SN_P;
const snTot = L => L.reduce((q, x)=>q + x.b - x.a, 0);
function snSalva(){ try { localStorage.setItem(SN_KEY, JSON.stringify(SN)); return true; } catch(e) { SN = snLeggi(); msg("Memoria dell'app piena: il sonno non è stato salvato."); return false; } }
function snTurni(){ // turni veri (ferie, mutua e altre assenze sono ore libere), uniti se si toccano
  const o = oggi(), out = []; for (const b of blocchi(kPiu(o, -20), kPiu(o, 10))) { if (b.ass) continue; const a = +b.ini, z = +b.fin, u = out[out.length - 1]; if (u && a <= u.b) u.b = Math.max(u.b, z); else out.push({a, b:z}); } return out; }
const snNotte = t => { for (let k = snK(t.a); snAl(k, 0) < t.b; k = kPiu(k, 1)) if (t.a < snAl(k, 300) && t.b > snAl(k, 0)) return true; return false; }; // tocca la fascia 0-5
const snAbit = w => { let r = SN.abituali[0]; for (const x of SN.abituali) if (+new Date(x.dal) < w.e) r = x; return Object.assign({}, SN_BASE, r); };
const snUscita = w => w.aT ? w.e - w.I.fascia*M : w.e, snRientro = w => w.daT ? w.s + w.I.fascia*M : w.s; // ultimo e primo minuto in cui si può dormire
const snAbi = w => ({a:snAl(w.m, w.I.letto), b:snAl(w.m, w.I.sveglia)});
function snTocca(w){ if (w.tipo === "p") return ""; if (w.tipo === "g") return "notte"; const x = snAbi(w); return x.b > snUscita(w) ? "dopo" : x.a < snRientro(w) ? "prima" : ""; }
function snProposta(w, fino){ if (w.tipo === "p") return []; const t = snTocca(w); let {a, b} = snAbi(w), lim = snGiu(snUscita(w)); if (!t) return fino && b > fino ? (snGiu(fino) - a >= SN_P ? [{a, b:snGiu(fino)}] : []) : [{a, b}];
  if (t === "notte") { a = snSu(snRientro(w)); b = a + (snMin(w.s) < 180 ? 7 : 5)*SN_H; } else { if (b > lim) { b = lim; a = Math.min(a, b - 6*SN_H); } a = Math.max(a, snSu(snRientro(w))); }
  b = Math.min(b, lim, fino ? snGiu(fino) : Infinity); return b - a >= SN_P ? [{a, b}] : []; }
// finestre: le ore libere tra due turni, tagliate alle 18 perché in ognuna ci sia un solo sonno principale. tipo: n notte, g sonno dopo una notte di lavoro, p pausa in cui non ci si aspetta sonno
function snFinestre(ora){
  const T = snTurni(), i0 = Math.max(+new Date(SN.dal), snAl(kPiu(snK(ora), -17), 1080)), out = [], fine0 = snAl(kPiu(snK(ora), 2), 1080); let L = [], p = {b:Math.min(i0, T.length ? T[0].a : i0), v:true};
  { const k = snK(p.b); p.b = snAl(snMin(p.b) >= 1080 ? k : kPiu(k, -1), 1080); if (T.length && p.b >= T[0].a) p = null; }
  for (const t of T) { if (p && t.a > p.b) L.push([p.b, t.a, !p.v, true, !p.v && snNotte(p)]); p = t; }
  if (p) L.push([p.b, Math.max(fine0, snAl(kPiu(snK(p.b), 1), 1080)), !p.v, false, !p.v && snNotte(p)]);
  for (const [a, b, daT, aT, dopoN] of L) { let P = [], x = a;
    while (x < b) { let y = snAl(snK(x), 1080); if (y <= x) y = snAl(kPiu(snK(x), 1), 1080); y = Math.min(y, b); P.push([x, y]); x = y; }
    if (P.length > 1 && !dopoN && snMin(P[0][0]) >= 300 && snMin(P[0][0]) < 1080) { P[1][0] = P[0][0]; P.shift(); }
    if (P.length > 1 && P[P.length - 1][1] - P[P.length - 1][0] < 8*SN_H) { P[P.length - 2][1] = P[P.length - 1][1]; P.pop(); }
    P.forEach(([s, e], i)=>{ if (e <= i0) return; const w = {s, e, daT:daT && s === a, aT:aT && e === b, tipo:i === 0 && dopoN ? "g" : "n"}; w.I = snAbit(w); w.m = snMin(s) >= 300 ? kPiu(snK(s), 1) : snK(s);
      const n = snAbi(w); if (w.tipo === "n" && (n.a >= e || n.b <= s) || snUscita(w) - snRientro(w) < SN_H) w.tipo = "p";
      w.k = (w.tipo === "n" ? w.m : snK(s) + (w.tipo === "p" ? "T" + snHm(s) : "")) + w.tipo;
      const t = snTocca(w), pr = snProposta(w)[0], R = SN.notti[w.k]; w.quando = t === "dopo" ? snUscita(w) : pr ? pr.b : e; // da quando si può compilare o chiedere
      w.mano = !!(R && Array.isArray(R.sonni)); w.t = t;
      w.sonni = w.mano ? R.sonni.map(x=>Object.assign({}, x, {a:+new Date(x.a), b:+new Date(x.b)})).filter(x=>x.b > x.a) : !t && w.tipo === "n" && ora >= w.quando ? [Object.assign(n, {auto:true})] : [];
      w.conf = w.mano || w.tipo === "p" || w.sonni.length > 0; out.push(w); }); }
  return out; }
const snDaFare = (w, ora) => !w.conf && !!w.t && ora >= w.quando, snPrese = () => snF.filter(w=>w.s < Date.now());
function snApri(w){ snB = {k:w.k, w, sel:0, mod:false, sonni:w.conf ? w.sonni.map(x=>Object.assign({}, x)) : snProposta(w, Date.now())}; }
function snProssima(){ const w = snF.filter(w=>snDaFare(w, Date.now())).pop(); if (w) snApri(w); else snB = null; }
const snUltima = () => snPrese().filter(w=>w.conf && (w.tipo !== "p" || w.e > Date.now())).pop();
const snTitolo = w => { const p = w.conf && w.sonni[0] || snProposta(w)[0] || {b:w.e}; return w.tipo === "g" ? "Dopo la notte, " + snGg(p.b) : w.tipo === "p" ? "Ore libere, " + snGg(w.s) : "Notte tra " + snGg(snAl(w.m, -60)) + " e " + snGg(snAl(w.m, 60)); };
function snPerche(w){ const ab = snMm(w.I.letto) + "-" + snMm(w.I.sveglia), q = w.mano ? "" : " Quando hai dormito?";
  if (!w.t) return w.mano ? "Corretto da te." : w.tipo === "p" ? "Tra due turni: segna qui un sonnellino." : w.conf ? "Sonno abituale, compilato da solo." : "Notte ancora in corso.";
  if (w.t === "notte") return "Il turno di notte ha preso il tuo sonno abituale (" + ab + ")." + q;
  if (w.t === "dopo") return "Per il turno delle " + snHm(w.e) + " dovevi essere in piedi alle " + snHm(snUscita(w)) + "." + q;
  return "Turno finito alle " + snHm(w.s) + ": prima delle " + snHm(snRientro(w)) + " non potevi dormire." + q; }
const snMax = w => Math.min(snGiu(snUscita(w)), snGiu(Date.now()));
function snSposta(i, lato, v){ const s = snB.sonni, x = s[i], w = snB.w; if (!x) return; v = Math.round(v/SN_P)*SN_P; const pa = x.a, pb = x.b;
  const lo = Math.max(snSu(snRientro(w)), ...s.filter(y=>y !== x && y.b <= x.a).map(y=>y.b)), hi = Math.min(snMax(w), ...s.filter(y=>y !== x && y.a >= x.b).map(y=>y.a)); if (hi - lo < SN_P) return;
  if (lato === "a") x.a = Math.max(lo, Math.min(v, x.b - SN_P)); else if (lato === "b") x.b = Math.min(hi, Math.max(v, x.a + SN_P)); else { const l = Math.min(x.b - x.a, hi - lo); x.a = Math.max(lo, Math.min(v, hi - l)); x.b = x.a + l; }
  if (x.a !== pa || x.b !== pb) { delete x.auto; snB.mod = true; } }
function snAggiungi(c){ // sonnellino: 1 ora nel posto toccato; col tasto 13:00-15:00 se è libero, altrimenti 1 ora nel buco più lungo
  const w = snB.w, s = snB.sonni.slice().sort((x, y)=>x.a - y.a), B = []; let p = snSu(snRientro(w)), l = SN_H; for (const x of s.concat({a:snMax(w), b:0})) { if (x.a - p >= SN_P) B.push([p, x.a]); p = Math.max(p, x.b); }
  let q; if (c == null) { const pom = snAl(snMin(w.e) < 900 && w.e < snAl(snK(w.e), 780) + 2*SN_H ? kPiu(snK(w.e), -1) : snK(w.e), 780); q = B.find(q=>q[0] <= pom && q[1] >= pom + 2*SN_H);
    if (q) { l = 2*SN_H; c = pom + SN_H; } else { q = B.sort((x, y)=>(y[1] - y[0]) - (x[1] - x[0]))[0]; if (q) c = (q[0] + q[1])/2; } } else q = B.find(q=>c >= q[0] && c <= q[1]);
  if (!q) return false; l = Math.min(l, q[1] - q[0]); const a = Math.max(q[0], Math.min(Math.round((c - l/2)/SN_P)*SN_P, q[1] - l)), n = {a, b:a + l}; s.push(n); s.sort((x, y)=>x.a - y.a); snB.sonni = s; snB.sel = s.indexOf(n); snB.mod = true; return true; }

const snPiuMeno = (k, meno, piu, val) => `<div class="snSt"><button type="button" data-k="${k}-" aria-label="${meno}"><i class="fi meno" aria-hidden="true"></i></button><b${val == null ? ` id="snO${k}"` : ""}>${val == null ? "" : val}</b><button type="button" data-k="${k}+" aria-label="${piu}"><i class="fi piu" aria-hidden="true"></i></button></div>`;
const snRighe = I => [["fascia", "Fascia di rispetto", "Preparazione e viaggio, prima e dopo il turno", "Fascia più corta", "Fascia più lunga"], ["letto", "Mi addormento", "Di solito, senza turni vicini", "Mi addormento prima", "Mi addormento dopo"],
  ["sveglia", "Mi sveglio", "Di solito, senza turni vicini", "Mi sveglio prima", "Mi sveglio dopo"], ["bisogno", "Il tuo bisogno", "Ore di sonno al giorno", "Meno bisogno", "Più bisogno"]].map(([k, t, s, a, b])=>`<div class="snI"><div><h3>${t}</h3><p>${s}</p></div>${snPiuMeno(k, a, b, k === "letto" || k === "sveglia" ? snMm(I[k]) : snDur(I[k]*M))}</div>`).join("");
const snIoggi = () => Object.assign({}, SN_BASE, SN.abituali[SN.abituali.length - 1], {bisogno:SN.bisogno || 495});
function renderSonno(){
  if (snTr) return; const ora = Date.now(); $("snDati").hidden = !SN;
  if (!SN) { $("snIns").innerHTML = '<h3>I tuoi orari abituali</h3><p>Controllali una volta: le notti senza turni vicini si compileranno da sole così. Poi ti chiedo gli orari solo quando un turno tocca il tuo sonno.</p><div style="margin-top:16px">' + snRighe(snNuovo) + '</div><button type="button" class="go" data-k="inizia">Inizia</button>'; return; }
  snF = snFinestre(ora); const w = snB && snF.find(w=>w.k === snB.k && w.s < ora); if (w && snB.mod) snB.w = w; else if (w && (snB.tenuta || snDaFare(w, ora))) { const t = snB.tenuta, sel = snB.sel; snApri(w); snB.tenuta = t; snB.sel = Math.min(sel, Math.max(0, snB.sonni.length - 1)); } else snProssima();
  snDisIns(); snDisInd(ora); snDisLista(ora); $("snImp").innerHTML = snRighe(snIoggi()); }
function snDisIns(){ const el = $("snIns");
  if (!snB) { const u = snUltima(), x = u && u.sonni[u.sonni.length - 1]; el.innerHTML = "<h3>Niente da fare</h3><p>" + (x ? "Ultimo sonno: " + snHm(x.a) + "-" + snHm(x.b) + (x.auto ? ", abituale. " : ", scritto da te. ") : "") + "Ti chiedo gli orari solo quando un turno tocca il tuo sonno.</p>" + (u ? '<div class="snAz"><button type="button" data-k="nap">Aggiungi sonnellino</button><button type="button" data-k="ult">Correggi</button></div>' : ""); return; }
  const w = snB.w, L = w.e - w.s, passo = L > 26*SN_H ? 6 : L > 12*SN_H ? 4 : 2; let h = "";
  for (let k = snK(w.s); snAl(k, 0) < w.e; k = kPiu(k, 1)) for (let o = 0; o < 24; o += passo) { const p = (snAl(k, o*60) - w.s)/L*100; if (p > 4 && p < 96) h += `<span style="left:${p}%">${o}</span>`; }
  el.innerHTML = `<h3>${snTitolo(w)}</h3><p>${snPerche(w)}</p><p class="snTot" id="snTot"></p>
  <div class="snOre" id="snOre"><div><p>Addormentato</p>${snPiuMeno("a", "Addormentato 15 minuti prima", "Addormentato 15 minuti dopo")}</div><div><p>Sveglio</p>${snPiuMeno("b", "Sveglio 15 minuti prima", "Sveglio 15 minuti dopo")}</div></div>
  <div class="snCapi"><span>${w.daT ? "Fine turno" : "Libero"}<br>${snGg(w.s)}, ${snHm(w.s)}</span><span>${w.aT ? "Inizio turno" : "Libero"}<br>${snGg(w.e)}, ${snHm(w.e)}</span></div><div class="snBar" id="snBar"></div><div class="snTac" aria-hidden="true">${h}</div>
  ${(w.aT || w.daT) && w.I.fascia ? `<div class="snLeg"><i class="snFa" aria-hidden="true"></i>Fascia di rispetto, ${snDur(w.I.fascia*M)}</div>` : ""}
  <button type="button" class="go" data-k="ok"></button><div class="snAz"><button type="button" data-k="piu">Sonnellino</button><button type="button" data-k="via"></button>${w.mano ? `<button type="button" data-k="abi">${w.t || w.tipo === "p" ? "Azzera" : "Torna all'abituale"}</button>` : ""}${snDaFare(w, Date.now()) ? "" : '<button type="button" data-k="esci">Chiudi</button>'}</div>`;
  snDisBar(); }
function snDisBar(){ const w = snB.w, L = w.e - w.s, s = snB.sonni, x = s[snB.sel], P = v => Math.max(0, Math.min(100, (v - w.s)/L*100)), ora = Date.now(), q = k => $("snIns").querySelector(`[data-k="${k}"]`);
  $("snBar").innerHTML = (w.e > ora ? `<div class="snFut" style="left:${P(ora)}%"></div>` : "") + (w.aT && w.I.fascia ? `<div class="snFa pri" style="left:${P(snUscita(w))}%"></div>` : "") + (w.daT && w.I.fascia ? `<div class="snFa dop" style="width:${P(snRientro(w))}%"></div>` : "") + s.map((y, i)=>`<div class="snB${i === snB.sel ? " sel" : ""}" style="left:${P(y.a)}%;width:${P(y.b) - P(y.a)}%"></div>`).join("");
  $("snTot").textContent = snDur(snTot(s)); $("snOre").style.visibility = x ? "visible" : "hidden"; if (x) { $("snOa").textContent = snHm(x.a); $("snOb").textContent = snHm(x.b); }
  q("ok").textContent = w.conf ? "Salva" : s.length ? "Conferma" : "Conferma: non ho dormito"; q("via").textContent = s.length > 1 ? "Togli questo" : "Non ho dormito"; q("via").disabled = !s.length; }
function snDisInd(ora){ const el = $("snInd"), T = snTurni().find(t=>t.b > ora), testa = (c, t, s) => `<div class="snSpia"><i class="${c}" aria-hidden="true"></i><div><h3>${t}</h3><p>${s}</p></div></div>`;
  if (!T) { el.innerHTML = testa("", "Nessun turno in programma", "La spia valuta il prossimo turno del Mese."); return; }
  const quale = (T.a <= ora ? "Turno in corso: " : "Prossimo turno: ") + snGg(T.a) + ", " + snHm(T.a) + "-" + snHm(T.b), i0 = T.a - 2*SN_G, V = snF.filter(w=>w.e > i0 && w.s < T.a && !w.conf);
  if (V.some(w=>snDaFare(w, ora)) || +new Date(SN.dal) > i0 + SN_H) { el.innerHTML = testa("", "Mancano dati", quale) + "<p>Completa il sonno delle 48 ore prima del turno e la spia si accende.</p>"; return; }
  if (V.length || T.a - ora > 2*SN_G) { el.innerHTML = testa("", "In attesa", quale) + "<p>La spia si accende dopo l'ultimo sonno prima del turno.</p>"; return; }
  const D0 = snF.filter(w=>w.conf).flatMap(w=>w.sonni).filter(x=>x.a < T.a), nel = o => D0.reduce((q, x)=>q + Math.max(0, Math.min(x.b, T.a) - Math.max(x.a, T.a - o)), 0), s24 = nel(SN_G), s48 = nel(2*SN_G), ult = Math.max(i0, ...D0.map(x=>x.b)), veg = T.b - ult;
  const R = [["Sonno nelle 24 h prima", s24, "minimo 5 h", s24 >= 5*SN_H], ["Sonno nelle 48 h prima", s48, "minimo 12 h", s48 >= 12*SN_H], ["Sveglio a fine turno da", veg, "massimo " + snDur(s48), veg <= s48]], n = R.filter(r=>!r[3]).length;
  el.innerHTML = testa(n > 1 ? "r" : n ? "a" : "v", n > 1 ? n + " soglie superate" : n ? "Attenzione: una soglia superata" : "Soglie rispettate", quale) + R.map(r=>`<div class="snRe${r[3] ? "" : " no"}"><span>${r[0]}</span><b>${snDur(r[1])}</b><small>${r[2]}</small><small>${r[3] ? "rispettata" : "superata"}</small></div>`).join("") + (D0.some(x=>x.auto && x.b > i0) ? "<p>Usa anche notti compilate da sole: correggile se hai dormito diversamente.</p>" : ""); }
function snDisLista(ora){ const k0 = snMin(ora) >= 1080 ? kPiu(snK(ora), 1) : snK(ora), bis = (SN.bisogno || 495)*M, P = snPrese(), tutti = P.filter(w=>w.conf).flatMap(w=>w.sonni); let deb = 0, n = 0, na = 0, h = "", righe = 0;
  for (let i = 0; i < 15 && righe < 14; i++) { const k = kPiu(k0, -i), b = snAl(k, 1080), a = snAl(kPiu(k, -1), 1080), dentro = x => x > a && x <= b; if (b <= +new Date(SN.dal)) break; // giorno = dalle 18 alle 18, in base all'ora del risveglio
    const W = P.filter(w=>{ const p = w.conf ? w.sonni[0] : snProposta(w)[0]; return dentro(p ? p.b : Math.min(w.e, w.tipo === "n" ? snAbi(w).b : w.e)); }), manca = W.find(w=>!w.conf), fare = manca && snDaFare(manca, ora), S1 = tutti.filter(x=>dentro(x.b)), o = snTot(S1), abi = !manca && S1.some(x=>x.auto);
    if (!W.length && !S1.length || manca && !fare) continue; righe++; if (!manca) { deb += bis - o; n++; if (abi) na++; }
    h += `<button type="button" class="snG" data-w="${(manca || W.find(w=>w.tipo !== "p") || W[0] || {}).k || ""}"><span>${snGg(b)}</span><span><small>${manca ? "toccato dal turno" : S1.map(x=>snHm(x.a) + "-" + snHm(x.b) + (x.auto ? " abituale" : "")).join(", ") || "niente sonno"}</small><span class="b"><i class="${abi ? "abi" : ""}" style="width:${manca ? 0 : Math.min(100, o/(10*SN_H)*100)}%"></i><u style="left:${bis/(10*SN_H)*100}%"></u></span></span><b class="${manca ? "sc" : ""}">${manca ? "Scegli" : snDur(o)}</b></button>`; }
  $("snL").innerHTML = h; $("snDeb").innerHTML = `<p>Deficit di sonno</p><p class="snTot" style="margin:4px 0">${snDur(deb)}</p><p>Calcolato su ${n} ${n === 1 ? "giorno" : "giorni"} di 14${na ? ", di cui " + na + " con sonno abituale (barra a righe)" : ""}. La tacca bianca è il tuo bisogno.</p>`; }
function snRegola(I, k){ const n = k.slice(0, -1), [lo, hi] = SN_LIM[n]; return {n, v:Math.max(lo, Math.min(hi, I[n] + (k.endsWith("+") ? 15 : -15)))}; }
function snVia(){ clearTimeout(snAnnT); snAnn = null; $("snAn").hidden = true; }
const snFuoco = (box, k) => { const b = box.querySelector(`[data-k="${k}"]`); if (b) b.focus({preventScroll:true}); }; // dopo il ridisegno il fuoco resta sullo stesso tasto
$("snIns").addEventListener("click", e=>{ const t = e.target.closest("[data-k]"), k = t && t.dataset.k; if (!k) return; const ora = Date.now();
  if (!SN) { if (k === "inizia") { const {bisogno, ...I} = snNuovo, q = new Date().toISOString(), g = kPiu(oggi(), snMin(ora) >= 1080 ? -2 : -3), dal = new Date(snAl(g, 1080)).toISOString(); SN = {versione:1, dal, bisogno, abituali:[Object.assign({dal, scritto:q}, I)], notti:{}}; snSalva(); }
    else { const r = snRegola(snNuovo, k); snNuovo[r.n] = r.v; } renderSonno(); return snFuoco($("snIns"), k); }
  if (k === "nap" || k === "ult") { const u = snUltima(); if (!u) return; snApri(u); snB.tenuta = true; if (k === "nap" && !snAggiungi()) { snProssima(); msg("Nelle ore libere di oggi non c'è posto per un sonnellino."); } return snDisIns(); }
  if (!snB) return; const w = snB.w, i = snB.sel, x = snB.sonni[i], prima = SN.notti[w.k] ? clona(SN.notti[w.k]) : null, q = new Date(ora).toISOString();
  const fatto = tx => { if (!snSalva()) return renderSonno(); snB = null; const kk = w.k; snAnn = ()=>{ if (prima) SN.notti[kk] = prima; else delete SN.notti[kk]; snSalva(); snB = null; }; $("snAnT").textContent = tx; $("snAn").hidden = false; clearTimeout(snAnnT); snAnnT = setTimeout(snVia, 8000); renderSonno(); };
  if (k === "ok") { const L = snB.sonni; if (L.length === 1) delete L[0].auto; // salvata così com'è = confermata
    SN.notti[w.k] = Object.assign({}, prima || {creato:q}, {sonni:L.map(x=>Object.assign({}, x, {a:new Date(x.a).toISOString(), b:new Date(x.b).toISOString()})), aggiornato:q}); return fatto("Segnato: " + snDur(snTot(L))); }
  if (k === "abi") { delete SN.notti[w.k]; return fatto(w.t || w.tipo === "p" ? "Azzerato" : "Rimesso il sonno abituale"); }
  if (k === "esci") { snB = null; return renderSonno(); }
  if (k === "piu") snAggiungi(); else if (k === "via") { snB.sonni.splice(i, 1); snB.sel = 0; snB.mod = true; } else if (x) snSposta(i, k[0], x[k[0]] + (k[1] === "+" ? SN_P : -SN_P));
  snDisBar(); });
$("snIns").addEventListener("pointerdown", e=>{ const b = e.target.closest("#snBar"); if (!b || !snB) return; const r = b.getBoundingClientRect(), w = snB.w, k = (w.e - w.s)/r.width, px = e.clientX - r.left; let m = null; // il bordo più vicino al dito, altrimenti tutto il blocco
  snB.sonni.forEach((x, i)=>{ const a = (x.a - w.s)/k, c = (x.b - w.s)/k, d = Math.min(22, (c - a)/3); if (px >= a - 24 && px <= a + d && (!m || Math.abs(px - a) < m.q)) m = {i, lato:"a", q:Math.abs(px - a), v:x.a}; if (px <= c + 24 && px >= c - d && (!m || Math.abs(px - c) < m.q)) m = {i, lato:"b", q:Math.abs(px - c), v:x.b}; if (!m && px > a && px < c) m = {i, lato:"m", q:99, v:x.a}; });
  snTr = Object.assign(m || {vuoto:true}, {x0:e.clientX, y0:e.clientY, k, c:w.s + px*k, id:e.pointerId}); if (m) { snB.sel = m.i; snDisBar(); try { b.setPointerCapture(e.pointerId); } catch(_) {} } });
window.addEventListener("pointermove", e=>{ if (!snTr || e.pointerId !== snTr.id) return; if (Math.hypot(e.clientX - snTr.x0, e.clientY - snTr.y0) > 6) snTr.mosso = true; if (snTr.mosso && !snTr.vuoto && snB) { snSposta(snTr.i, snTr.lato, snTr.v + (e.clientX - snTr.x0)*snTr.k); snDisBar(); } });
window.addEventListener("pointerup", e=>{ if (!snTr || e.pointerId !== snTr.id) return; if (snTr.vuoto && !snTr.mosso && snB && snAggiungi(snTr.c)) snDisBar(); snTr = null; });
window.addEventListener("pointercancel", ()=>{ snTr = null; });
$("snL").addEventListener("click", e=>{ const b = e.target.closest("[data-w]"), w = b && snF.find(w=>w.k === b.dataset.w); if (!w) return; snApri(w); snB.tenuta = true; snDisIns(); window.scrollTo({top:0, behavior:matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth"}); });
$("snImp").addEventListener("click", e=>{ const t = e.target.closest("[data-k]"), k = t && t.dataset.k; if (!k || !SN) return; const r = snRegola(snIoggi(), k), q = new Date(); let u = SN.abituali[SN.abituali.length - 1];
  if (r.n === "bisogno") SN.bisogno = r.v; else { if (snK(+new Date(u.scritto || u.dal)) !== snK(+q)) SN.abituali.push(u = Object.assign({}, u, {dal:q.toISOString()})); u[r.n] = r.v; u.scritto = q.toISOString(); } // lo stesso giorno si corregge, dal giorno dopo vale da lì in poi
  snVia(); snSalva(); snB = null; renderSonno(); snFuoco($("snImp"), k); });
$("snAnB").addEventListener("click", ()=>{ const f = snAnn; snVia(); if (f) { f(); renderSonno(); } });
window.addEventListener("hashchange", ()=>{ if (location.hash !== "#sonno") { snB = null; snTr = null; snVia(); } });

