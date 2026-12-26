// ===== (23/12, Cesare) CASSAFORTE: fino a 5 turni da tenere da parte (per il futuro, o prima di accettarli). =====
// Non sono giorni del Mese: niente ore, indennità, notti, riposi. Solo il report normativa.
// Archivio turno.cassaforte {versione, posti}, già pronto per un server: ogni turno ha id fisso, creato/aggiornato in UTC e il fuso degli orari senza Z;
// un turno eliminato lascia {id, eliminato, aggiornato}, così un'altra copia dei dati non lo fa tornare.
// Per i calcoli ogni turno ha la chiave "<data>~<id>" in MD, che nessun conteggio legge (i conteggi leggono solo <data> e <data>~2).
const CA_KEY = "turno.cassaforte", CA_MAX = 5;
let CAS = (()=>{ try { const v = JSON.parse(localStorage.getItem(CA_KEY) || "null"); if (v && Array.isArray(v.posti)) return v; } catch(e) {} return {versione:1, posti:[]}; })();
let caInfo = "", caSel = null; // caSel = id della carta scelta
const caPosto = c => Number.isInteger(c.posto) && c.posto >= 0 && c.posto < CA_MAX ? c.posto : -1;
const caPosti = () => CAS.posti.filter(c=>c && c.id && !c.eliminato), caK = c => c.data + "~" + c.id, caNome = c => c.nome || "Turno di " + giornoIt(c.data), caDi = id => caPosti().find(c=>c.id === id);
// le 5 carte: ognuna sta nel suo posto (0-4); chi non ne ha uno valido, o lo trova occupato, va nel primo libero
function caMazzo(){ const M = Array(CA_MAX).fill(null), senza = []; caPosti().forEach(c=>{ const i = caPosto(c); if (i >= 0 && !M[i]) M[i] = c; else senza.push(c); }); senza.forEach(c=>{ const i = M.indexOf(null); if (i >= 0) M[i] = c; }); return M; }
const caLibero = i => { const M = caMazzo(); return i != null && i >= 0 && !M[i] ? i : M.indexOf(null); };
const caMD = () => { Object.keys(MD).forEach(k=>{ if (/~c/.test(k)) delete MD[k]; }); caPosti().forEach(c=>{ MD[caK(c)] = {s:Object.assign({}, c.s, {id:caK(c), data:caK(c)}), p:c.p || undefined}; }); };
function caScrivi(c){ // c = turno toccato; se la memoria è piena si torna a com'era
  if (c) c.aggiornato = new Date().toISOString(); let ok = true;
  try { localStorage.setItem(CA_KEY, JSON.stringify(CAS)); } catch(e) { ok = false; try { CAS = JSON.parse(localStorage.getItem(CA_KEY) || "null") || {versione:1, posti:[]}; } catch(_) {} caInfo = "Memoria dell'app piena: la cassaforte non è stata salvata."; }
  caMD(); return ok; }
caMD();
window.frCassaAperta = () => !!(S && S.cassa); // nativo.js: con un turno della cassaforte aperto gli avvisi del turno vero restano com'erano
function caPulito(s, d){ const o = clona(s) || vuoto(d); o.id = o.data = d; ["cassa", "scambio", "attivita", "cur", "limiti", "deadline", "primaAssenza"].forEach(x=>delete o[x]); return o; }
function caCrea(nome, data, d, posto){ // una carta nuova toglie l'Annulla di prima (rimetterebbe una carta di troppo); d = {s, p} già nella data giusta; posto = carta voluta (se è occupata, la prima libera)
  if (caPosti().length >= CA_MAX) return null; if (mAnnulla && mAnnulla.cassa) { mAnnulla = null; clearTimeout(mAnnT); $("mAnn").hidden = true; }
  const ora = new Date().toISOString(), s = caPulito(d.s, data), p = d.p ? clona(d.p) : null; if (p) delete p.esempio;
  if (!s.seq.length && p && p.attivita && !s.svuotato) s.seq = p.attivita.map(daProg);
  const c = {id:fdId("c"), nome:nome || "", data, fuso:"Europe/Rome", posto:caLibero(posto), creato:ora, aggiornato:ora, s, p}; CAS.posti.push(c); return caScrivi(c) ? c : null; }
function caDaMese(k){ chiudiGio(); const {s} = giornoDati(k);
  if (caPosti().length >= CA_MAX) caInfo = "Cassaforte piena: elimina un turno per fare posto.";
  else { const c = caCrea("", dataDi(k), datiPer(datiDi(k), k, dataDi(k), !concT(s))); if (c) { caInfo = "Copiato in cassaforte: " + etTurno(k) + ". Nel Mese il turno resta com'è."; caSel = c.id; } } // un turno in corso o da fare si conserva come programmato, uno concluso con gli orari effettivi
  location.hash = "cassaforte"; }
function caApri(c, mod){ const {s, p} = clona(MD[caK(c)]); version++; // le letture dell'archivio ancora in arrivo non valgono più
  modifica = false; base = null; sporco = false; selCal = null; S = Object.assign(s, {cassa:c.id}); PRG = p || null; sel = 0; if (!S.orig && S.seq.length && !concT(S)) S.orig = clona(S.seq);
  msg(""); location.hash = "turno"; if (mod) $("bMod").click(); }
function caSalvaAperto(){ const c = caDi(S.cassa); if (!c) return; S.mec = mecDi(); S.aggiornato = new Date().toISOString(); c.s = caPulito(S, c.data);
  $("save").textContent = caScrivi(c) ? "Salvato in cassaforte alle " + hm(new Date()) + "." : caInfo; }
function caBanda(vista){ const c = S && S.cassa && (vista === "T" || vista === "A") ? caDi(S.cassa) : null; $("caB").hidden = !c; if (!c) return;
  $("caBT").textContent = "In cassaforte: " + caNome(c) + (c.nome ? ", " + giornoIt(c.data) : "") + ". Non conta nel Mese."; $("caBX").hidden = modifica; }
$("caBX").addEventListener("click", ()=>{ location.hash = "cassaforte"; });
$("bCa").addEventListener("click", ()=>{ location.hash = "cassaforte"; });
const caVia = c => { const ora = new Date().toISOString(), i = CAS.posti.findIndex(x=>x.id === c.id); if (i >= 0) CAS.posti[i] = {id:c.id, eliminato:ora, aggiornato:ora}; return caScrivi(); };
// (23/12, Cesare) stesso aspetto del Mese: ogni turno è una carta uguale alla casella del suo giorno, i posti liberi restano vuoti come nel mazzo
function caCarta(c, i){
  const b = document.createElement("button"); b.type = "button"; b.dataset.posto = i; const riga = (cl, t) => { const s = document.createElement("span"); s.className = cl; s.textContent = t; b.append(s); return s; };
  if (!c) { b.className = "mG caP"; b.append(icona("piu")); b.setAttribute("aria-label", "Posto " + (i + 1) + " libero: inserisci un turno a mano"); return b; }
  const k = caK(c), bl = bloccoDi(k), n = bl ? irrCassa(k).tutte.length : 0; b.dataset.k = k;
  b.className = "mG" + (bl ? " lav" + (notturno(bl) ? " not" : "") : ""); const nn = riga("n", +c.data.slice(8, 10)); if (bl) nn.insertAdjacentHTML("beforeend", n ? ICO_PER : notturno(bl) ? ICO_LUNA : ICO_SOLE);
  riga("sm", MESI[+c.data.slice(5, 7) - 1].slice(0, 3)); if (bl) { riga("o", hm(bl.pIni)); riga("o f", hm(bl.pFin)); } if (c.nome) riga("caN", c.nome);
  b.setAttribute("aria-label", caNome(c) + ", " + giornoIt(c.data) + (bl ? ", turno " + hm(bl.pIni) + "-" + hm(bl.pFin) : ", senza orari") + (n ? ", " + repConta(n) : "")); return b; }
function renderCassa(){
  const L = $("caL"), M = caMazzo(), P = M.filter(Boolean); if (mTr && mTr.el && L.contains(mTr.el)) $("caHold").append(mTr.el); L.textContent = ""; $("caIn").textContent = caInfo; caInfo = "";
  $("caN").textContent = P.length ? P.length + (P.length === 1 ? " carta su " : " carte su ") + CA_MAX : "Cassaforte vuota: " + CA_MAX + " posti liberi.";
  if (!P.some(c=>c.id === caSel)) caSel = P.length ? P[0].id : null;
  M.forEach((c, i)=>{ const b = caCarta(c, i); L.append(b); if (!c) { b.addEventListener("click", ()=>caDlg("nuovo", null, i)); return; }
    const k = caK(c); if (c.id === caSel) b.classList.add("sel");
    premiMese(b, ()=>k, ()=>caMenu(c), ()=>{ const t = frOraVera(), due = ultimoTocco.k === k && t - ultimoTocco.t < 450; ultimoTocco = due ? {k:null, t:0} : {k, t}; if (due) return caApri(c); caSel = c.id; renderCassa(); }); });
  const c = P.find(x=>x.id === caSel), T = $("caS"), V = $("caV"), B = $("caBt"); T.textContent = V.textContent = B.textContent = ""; if (!c) return;
  const k = caK(c), b = bloccoDi(k), n = c.s.seq.length, h = document.createElement("b"); h.textContent = c.nome || giornoIt(c.data) + " " + c.data.slice(0, 4);
  T.append(h, ": " + [c.nome ? giornoIt(c.data) + " " + c.data.slice(0, 4) : "", b ? hm(b.ini) + "-" + hm(b.fin) + " (" + durIt(b.fin - b.ini) + ")" : "senza orari", n + " attività", b && b.codice ? b.codice : "", b && b.conc ? "orari effettivi" : ""].filter(Boolean).join(" · ") + ".");
  if (b) irrCassa(k).tutte.forEach(v=>{ const d = document.createElement("div"), s = document.createElement("small"); d.textContent = fraseIrr(v, k); s.textContent = v.cit; d.append(s); V.append(d); });
  mkBottone(B, "Apri turno", ()=>caApri(c)); mkBottone(B, "Report normativa", ()=>repApri(repCassa(c))); }
// menu della carta (tenuta premuta e lasciata ferma), come il menu del giorno nel Mese
const menuG = (t, n) => { const L = $("dGioL"); L.textContent = ""; $("dGioT").textContent = t; $("dGioN").textContent = n;
  return (tx, sub, fn, cl) => { const b = document.createElement("button"); b.type = "button"; if (cl) b.className = cl; b.textContent = tx; const s = document.createElement("small"); s.textContent = sub; b.append(s); L.append(b);
    b.addEventListener("click", ()=>{ if (cl && !b.dataset.ok) { b.dataset.ok = "1"; b.firstChild.textContent = "Tocca di nuovo per confermare"; return; } chiudiGio(); fn(); }); }; };
function caMenu(c){ caSel = c.id; renderCassa(); const b = bloccoDi(caK(c)), voce = menuG(caNome(c), (c.nome ? giornoIt(c.data) + (b ? " " : "") : "") + (b ? hm(b.pIni) + "-" + hm(b.pFin) : c.nome ? "" : "Senza orari") + ".");
  voce("Modifica turno", "Apre il turno in modifica", ()=>caApri(c, true)); voce("Report normativa", "Irregolarità con i riferimenti, da copiare", ()=>repApri(repCassa(c)));
  if (c.s.seq.length) voce("Copia nel Mese", "Scegli il giorno; la carta resta in cassaforte", ()=>caDlg("mese", c)); voce("Nome e data", "Cambia il nome della carta o il giorno del turno", ()=>caDlg("dati", c));
  voce("Elimina dalla cassaforte", "Il turno si perde", ()=>{ if (caVia(c)) caInfo = "Eliminato dalla cassaforte: " + caNome(c) + "."; renderTutto(); }, "stop"); apriDlg($("dGio")); }

// ----- TRASCINARE: tenendo premuto un turno e muovendo il dito, in fondo al Mese compaiono le 5 carte. Dal Mese a una carta, da una carta a un giorno, da carta a carta.
const eCassa = k => /~c/.test(k || ""), caDaK = k => caPosti().find(c=>caK(c) === k);
function caVassoio(si){ const V = $("caVas"); V.hidden = !si; V.textContent = ""; if (!si) return;
  const t = document.createElement("p"); t.textContent = caPosti().length >= CA_MAX && !eCassa(mTr.src) ? "Cassaforte piena" : "Cassaforte"; const g = document.createElement("div"); g.className = "caMz"; caMazzo().forEach((c, i)=>{ const b = caCarta(c, i); if (c && caK(c) === mTr.src) b.classList.add("trSrc"); g.append(b); }); V.append(t, g); }
// (23/12, Cesare) sotto il dito va la casella stessa, con la sua grafica, solo più grande
function caFantasma(gh){
  const el = mTr.el, R = el.getBoundingClientRect(), carta = eCassa(mTr.src), due = el.classList.contains("split"); let c;
  if (due) { const b = bloccoDi(mTr.src), not = notturno(b), h = el.querySelector('.hf[data-k="' + mTr.src + '"]'), n = document.createElement("span"); c = document.createElement("button"); c.className = "mG lav" + (not ? " not" : ""); n.className = "n"; n.textContent = +dataDi(mTr.src).slice(8, 10);
    const ic = el.querySelectorAll(".n .mu")[nTurno(mTr.src) - 1]; if (ic) n.append(ic.cloneNode(true)); c.append(n); [b.pIni, b.pFin].forEach((t, i)=>{ const s = document.createElement("span"); s.className = i ? "o f" : "o"; s.textContent = hm(t); c.append(s); }); if (!h) return; }
  else { c = el.cloneNode(true); c.classList.remove("trPr", "trSrc", "trDst", "sel", "oggi", "rfrA"); c.querySelectorAll(".bds,.fmS").forEach(x=>x.remove()); }
  c.removeAttribute("data-k"); c.style.width = R.width + "px"; c.style.height = R.height + "px"; c.style.minHeight = "0"; c.tabIndex = -1;
  gh.textContent = ""; gh.className = "mGhost caGh" + (carta ? " caMz" : ""); gh.setAttribute("aria-hidden", "true"); gh.append(c); }
// dove si può lasciare oltre ai giorni: tutta la fascia delle carte (vale la più vicina), l'icona della cassaforte, l'icona di FerroMercato
function caSotto(x, c, e){
  mTr.posto = null; mTr.icona = null; if (!x) return null; const ic = x.closest("#bCa,#bMk"); if (ic) { mTr.icona = ic.id; return ic; }
  if (!x.closest("#caVas")) return null; const vic = c || [...document.querySelectorAll("#caVas .mG")].map(b=>{ const q = b.getBoundingClientRect(); return [Math.abs(e.clientX - q.left - q.width/2), b]; }).sort((a, b)=>a[0] - b[0])[0][1];
  mTr.posto = +vic.dataset.posto; return vic; }
function caMercato(k){ // come "Metti su FerroMercato" nel menu del giorno, con le stesse condizioni
  if (dataDi(k) < oggi()) return msg("Su FerroMercato vanno solo i turni da oggi in poi."); if (nTurno(k) === 2 || giornoInfo(id2(dataDi(k)))) return msg("Un giorno con due turni non si può mettere su FerroMercato."); mkNuova(k); }
function caInizio(){ // il trascinamento parte: una carta porta sul Mese del suo turno, dove si sceglie il giorno
  if (eCassa(mTr.src) && location.hash === "#cassaforte") { mTr.torna = true; $("caHold").append(mTr.el); meseInd = false; rfrSel = rfrCand = null; meseV = dataDi(mTr.src).slice(0, 7); location.hash = "mese"; }
  caVassoio(true); }
function caLascia(m){ // -> true se il rilascio riguarda la cassaforte
  const c = eCassa(m.src) ? caDaK(m.src) : null;
  if (m.icona === "bMk") { if (c) { caInfo = "Per FerroMercato porta prima il turno su un giorno del Mese."; caSel = c.id; location.hash = "cassaforte"; } else caMercato(m.src); return true; }
  if (m.icona === "bCa" && !c) { caPrendi(m.src, null); return true; }
  if (c) { if (m.posto != null) caScambiaPosti(c, m.posto); else if (m.dst) { caSuGiorno(c, m.dst, m.met && dataDi(m.met) === m.dst ? m.met : null); return true; } if (m.torna) { caSel = c.id; location.hash = "cassaforte"; } return true; }
  if (m.posto == null) return false; caPrendi(m.src, m.posto); return true; }
function caScambiaPosti(c, i){ const M = caMazzo(), da = M.indexOf(c), x = M[i]; if (da === i) return; if (x) { x.posto = da; x.aggiornato = new Date().toISOString(); } c.posto = i; caScrivi(c); }
const caIniziato = s => !!(s && s.seq && s.seq.some(a=>a.inizio) && !concT(s));
function caAnnulla(fn){ if (mAnnulla) mAnnulla.cassa = fn; }
const caRimetti = v => { const i = CAS.posti.findIndex(x=>x.id === v.id); if (i >= 0) CAS.posti[i] = v; else CAS.posti.push(v); caScrivi(v); };
function caPrendi(k, posto){ // turno del Mese -> cassaforte: nel Mese il giorno resta vuoto
  const {s} = giornoDati(k), et = etTurno(k); if (caIniziato(s)) { msg("Il turno è già iniziato: concludilo prima di spostarlo in cassaforte."); renderMese(); return null; }
  if (caPosti().length >= CA_MAX) { msg("Cassaforte piena: elimina una carta per fare posto."); renderMese(); return null; }
  const c = caCrea("", dataDi(k), datiPer(datiDi(k), k, dataDi(k), !concT(s)), posto); if (!c) { msg(caInfo); caInfo = ""; renderMese(); return null; }
  caSel = c.id; operaG([k], ()=>{ RFR = RFR.filter(r=>!r.includes(k)); scriviG(k, null); }, "Spostato in cassaforte: " + et + ".", dataDi(k)); caAnnulla(()=>caVia(c)); return c; }
function caMettiSu(c, a, testo, prendi){ // carta -> giorno a (libero, o da sostituire); prendi = il turno che c'era va al posto della carta
  const v = clona(c), k0 = prendi ? {s:giornoDati(a).s, d:datiDi(a)} : null; let nuovo = null; if (!caVia(c)) { msg(caInfo); caInfo = ""; return; }
  if (k0) nuovo = caCrea("", dataDi(a), datiPer(k0.d, a, dataDi(a), !concT(k0.s)), caPosto(v)); if (k0 && !nuovo) { caRimetti(v); msg(caInfo); caInfo = ""; return; }
  operaG([a], ()=>{ RFR = RFR.filter(r=>!r.includes(a)); scriviG(a, datiPer({s:caPulito(v.s, v.data), p:clona(v.p)}, v.data, a, !concT(v.s))); }, testo, a); caAnnulla(()=>{ if (nuovo) caVia(nuovo); caRimetti(v); }); }
function caSuGiorno(c, g, metà){ if (assNo(g)) return;
  const i1 = giornoInfo(g), i2 = giornoInfo(id2(g)), tgt = metà || g, it = giornoInfo(tgt), et = etTurno(caK(c)), dove = giornoIt(g), ok = a => caMettiSu(c, a, "Spostato dalla cassaforte a " + giornoIt(a) + ": " + caNome(c) + ".");
  if (!i1 && !i2) return ok(g);
  const voce = menuG("Sposta su " + dove, "Dalla cassaforte: " + et + ". Il " + (+g.slice(8, 10)) + " c'è già " + (i1 && i1.assenza ? nomeAss(i1.assenza).toLowerCase() : i2 ? "due turni" : "un turno") + ".");
  if (i1 && !i1.assenza && !i2) voce("Metti come secondo turno", "I due turni restano nello stesso giorno (casella divisa)", ()=>ok(id2(g)));
  if (it && !it.assenza && !caIniziato(giornoDati(tgt).s)) voce("Scambia i turni", "Il turno di " + giornoIt(tgt) + " va in cassaforte al posto di questo", ()=>caMettiSu(c, tgt, "Scambiati: " + et + " è nel Mese, il turno di " + giornoIt(tgt) + " è in cassaforte.", true));
  voce("Sostituisci " + (it && it.assenza ? nomeAss(it.assenza).toLowerCase() : "il turno"), (it && it.assenza ? nomeAss(it.assenza) : "Il turno di " + giornoIt(tgt)) + " si perde (lo recuperi con Annulla subito dopo)", ()=>ok(tgt), "stop");
  voce("Lascia stare", "La carta resta in cassaforte", ()=>{}); apriDlg($("dGio")); }

// finestra unica: turno nuovo a mano, nome e data, metti nel Mese
let caD = null;
function caDlg(modo, c, posto){ caD = {modo, c, posto}; const C = $("dCaC"); C.textContent = ""; $("dCaT").textContent = modo === "nuovo" ? "Nuovo turno in cassaforte" : modo === "dati" ? "Nome e data" : "Copia nel Mese"; $("bCaOk").textContent = modo === "nuovo" ? "Scrivi le attività" : modo === "dati" ? "Salva" : "Copia nel Mese";
  const campo = (et, e, id) => { const l = document.createElement("label"); l.textContent = et; l.htmlFor = e.id = id; C.append(l, e); return e; }, inp = (t, v) => { const e = document.createElement("input"); e.type = t; e.value = v; return e; };
  if (modo !== "mese") { const n = campo("Nome", inp("text", c ? c.nome : ""), "caFn"); n.maxLength = 40; n.placeholder = "Facoltativo, per riconoscerlo"; }
  const d = campo(modo === "mese" ? "In che giorno" : "Data del turno", inp("date", c ? c.data : oggi()), "caFd"); d.addEventListener("change", caDove);
  const n = document.createElement("p"); n.className = "iNota"; n.id = "caFt"; C.append(n); caDove(); apriDlg($("dCa")); }
function caDove(){ // nel Mese: se il giorno è occupato si sceglie dove metterlo
  const v = $("caFd").value, ok = $("bCaOk"), t = $("caFt"); ["caFs", "caFsL"].forEach(i=>{ const e = $(i); if (e) e.remove(); }); ok.disabled = !v; t.textContent = ""; if (!v) return;
  if (caD.modo !== "mese") { t.textContent = caD.c && v !== caD.c.data ? "Gli orari delle attività passano a questo giorno." : ""; return; }
  const i1 = giornoInfo(v), i2 = giornoInfo(id2(v)); t.textContent = "In cassaforte ne resta una copia." + (v !== caD.c.data && concT(caD.c.s) ? " In un altro giorno va come turno programmato, senza gli orari effettivi." : ""); if (assDi(v)) { t.textContent = assTesto(v); ok.disabled = true; return; } if (!i1 && !i2) return;
  const l = document.createElement("label"), s = document.createElement("select"); l.id = "caFsL"; l.htmlFor = s.id = "caFs"; l.textContent = "Il giorno è occupato: " + (i1 && i1.assenza ? nomeAss(i1.assenza).toLowerCase() : i2 ? "due turni" : etTurno(v));
  const o = (val, tx) => { const x = document.createElement("option"); x.value = val; x.textContent = tx; s.append(x); }; o("", "Scegli dove metterlo"); if (i1 && !i1.assenza && !i2) o(id2(v), "Come secondo turno"); if (i1) o(v, i1.assenza ? "Al posto di " + nomeAss(i1.assenza).toLowerCase() : i2 ? "Al posto del 1° turno" : "Al posto di quel turno"); if (i2) o(id2(v), "Al posto del 2° turno");
  s.addEventListener("change", ()=>{ ok.disabled = !s.value; }); ok.disabled = true; t.before(l, s); }
$("bCaX").addEventListener("click", ()=>$("dCa").close());
$("bCaOk").addEventListener("click", ()=>{ const {modo, c} = caD, v = $("caFd").value; if (!v) return;
  if (modo === "mese") { const a = $("caFs") ? $("caFs").value : v; if (!a || assDi(v)) return; $("dCa").close(); meseInd = false; meseV = v.slice(0, 7);
    operaG([a], ()=>{ RFR = RFR.filter(r=>!r.includes(a)); scriviG(a, datiPer({s:caPulito(c.s, c.data), p:clona(c.p)}, c.data, a, v !== c.data || !concT(c.s))); }, "Copiato dalla cassaforte in " + giornoIt(a) + ": " + caNome(c) + ".", a); location.hash = "mese"; return; }
  const nome = $("caFn").value.trim(); $("dCa").close();
  if (modo === "nuovo") { const x = caCrea(nome, v, {s:vuoto(v), p:null}, caD.posto); if (x) caSel = x.id; if (x) caApri(x, true); else renderTutto(); return; }
  if (v !== c.data) { const n = giorniTra(c.data, v); c.s = spostaDate(c.s, n); if (c.p) { c.p = spostaDate(c.p, n); c.p.data = v; } c.data = v; c.s = caPulito(c.s, v); } c.nome = nome; caScrivi(c); renderTutto(); });

