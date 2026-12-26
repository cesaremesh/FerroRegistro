function pasquaDi(y){ const a = y%19, b = Math.floor(y/100), c = y%100, d = Math.floor(b/4), e = b%4, f = Math.floor((b+8)/25), g = Math.floor((b-f+1)/3), hh = (19*a+b-d-g+15)%30,
  i = Math.floor(c/4), k = c%4, l = (32+2*e+2*i-hh-k)%7, m = Math.floor((a+11*hh+22*l)/451), n = hh+l-7*m+114; return new Date(y, Math.floor(n/31)-1, n%31+1); }
const stessoG = (a, b) => a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();
const ePasqua = d => stessoG(d, pasquaDi(d.getFullYear()));
function eFestivo(d){ // (13/12, Cesare) K: festivi, elenco modificabile nelle impostazioni
  const k = pad(d.getDate()) + "/" + pad(d.getMonth()+1);
  return (perIn ? INDS : indsDi(kDi(d))).festivi.some(f=>f===k || (/^pasquetta$/i.test(f) && stessoG(d, new Date(pasquaDi(d.getFullYear()).getTime() + 864e5)))); }
const inNotte = t => { const x = t.getHours() + t.getMinutes()/60, a = INDS.notteDa, b = INDS.notteA; return a > b ? (x >= a || x < b) : (x >= a && x < b); };
const oreArr = m => Math.floor(m/60) + (m%60 > 30 ? 1 : 0); // frazione oltre 30' = ora intera (art. 75 e 77)
const r2 = v => Math.round(v*100)/100;
const FS = {"":"Nessuno", trasferta:"Trasferta", ar_senza:"Assenza residenza senza RFR", ar_con:"Assenza residenza con RFR", ar_notte:"Accompagnamento notte"};
const fsDi = T => T.fuoriSede != null ? T.fuoriSede : (T.trasferta === true ? "trasferta" : ""); // i giorni vecchi con la casella Trasferta spuntata restano in trasferta
const GIORNI = ["domenica","lunedì","martedì","mercoledì","giovedì","venerdì","sabato"];
const MESI = ["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
const eur = v => v.toFixed(2).replace(".", ",") + " €";
function sovrap(a0, a1, b0, b1){ return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0)); }
function calcInd(T, soloEff){ const x = conGiorno(T && T.data, ()=>calcIndG(T, soloEff)); return AV.length ? avInd(T, x) : x; }
function calcIndG(T, soloEff){
  if (!T || T.assenza || !T.seq) return null; // ferie e mutua: nessuna indennità (art. 81: niente ind. turno in malattia)
  const now = new Date(), P = INDS; let ini = null, fine = null, stima = false, pf = null;
  for (const a of T.seq) {
    const i = D(a.inizio) || (soloEff ? null : D(a.p_ini)); if (!i) continue;
    let f = D(a.fine); if (!f) { stima = true; f = a.stato==="corso" ? new Date(Math.max(now, i.getTime() + (a.dur||0)*M)) : (soloEff ? null : (D(a.p_fine) || new Date(i.getTime() + (a.dur||0)*M))); }
    if (!f) continue; if (!ini || i < ini) ini = i; if (!fine || f > fine) fine = f;
  }
  if (!ini || !fine) return null;
  // (12/12) straordinario = solo lo sforo oltre la fine del turno ORIGINARIO programmato (rifDi), altrimenti la fine programmata delle attività
  const R = rifDi(T); if (R) pf = D(R.fine);
  else for (const a of T.seq) { const i = D(a.p_ini); if (!i) continue; const f = D(a.p_fine) || new Date(i.getTime() + (a.dur||0)*M); if (!pf || f > pf) pf = f; }
  // (13/12 sera) minuti di notte, di domenica, di Pasqua e di festivo
  let notM = 0, domM = 0, pasM = 0, fesM = 0; const g = new Date(ini); g.setHours(0,0,0,0); g.setDate(g.getDate()-1);
  for (; g < fine; g.setDate(g.getDate()+1)) {
    const n0 = new Date(g); n0.setHours(P.notteDa,0,0,0); const n1 = new Date(g); if (P.notteA <= P.notteDa) n1.setDate(n1.getDate()+1); n1.setHours(P.notteA,0,0,0);
    notM += sovrap(ini, fine, n0, n1) / M;
    const e = new Date(g); e.setDate(e.getDate()+1); const md = sovrap(ini, fine, g, e) / M;
    if (g.getDay() === 0) { if (ePasqua(g)) pasM += md; else domM += md; }
    if (eFestivo(g)) fesM += md;
  }
  notM = Math.round(notM); domM = Math.round(domM); pasM = Math.round(pasM); fesM = Math.round(fesM);
  const sD = P.sogliaDom*60, mezza = (m, imp) => m <= 0 ? 0 : m > sD ? imp : imp/2; // art. 76: oltre 2 h intera, fino a 2 h metà
  const domGG = (domM > 0 ? (domM > sD ? 1 : 0.5) : 0) + (pasM > 0 ? (pasM > sD ? 1 : 0.5) : 0);
  const oraB = P.divOra ? P.retribMensile / P.divOra : 0; // retribuzione oraria per straordinario e festivo (art. 74 e 76)
  let strM = pf ? Math.round((fine - pf)/M) : 0; if (strM < 0 || strM > 720) strM = 0;
  let strV = 0; for (let k = 0; k < strM; k++) { const t = new Date(pf.getTime() + k*M), d0 = new Date(t); d0.setHours(0,0,0,0);
    const fes = t.getDay() === 0 || eFestivo(d0), n = inNotte(t); strV += oraB * (1 + (fes ? (n ? P.strFesNot : P.strFesDiu) : (n ? P.strFerNot : P.strFerDiu))/100) / 60; }
  // (13/12 sera, Cesare) N: trattamento fuori sede, una sola scelta (non cumulabili, art. 77 p.4)
  const fs = fsDi(T), dur = Math.round((fine - ini)/M);
  const trV = fs === "trasferta" ? (dur > P.sogliaTrasf*60 ? P.trasferta : dur > P.sogliaForf*60 ? P.forfait : 0) : 0;
  const arRate = {ar_senza:P.arSenza, ar_con:P.arCon, ar_notte:P.arNotte}[fs] || 0, arM = arRate && dur >= P.sogliaAR*60 ? dur : 0;
  const v = {notturno: r2(oreArr(notM)*P.notturno), domenicale: mezza(domM, P.domenicale) + mezza(pasM, P.pasqua), festivo: r2(fesM/60*oraB*P.festivoPct/100), turno: P.turno,
             trasferta: trV, assenza: r2(oreArr(arM)*arRate), pernott: arRate && notM > 0 ? P.pernott : 0, straord: r2(strV)};
  return {v, notM, domGG, domM: domM + pasM, pasqua: pasM > 0, fesM, strM, arM, arRate, fs, tras: fs !== "", dur, stima, ticket: P.ticket, notRate: P.notturno, sogliaAR: P.sogliaAR, senza: !P.retribMensile && (strM > 0 || fesM > 0), tot: Object.values(v).reduce((x,y)=>x+y, 0)};
}
const VOCI = [["notturno","Notturno"],["domenicale","Domenicale"],["festivo","Festivo"],["turno","Ind. turno"],["trasferta","Trasferta"],["assenza","Assenza residenza"],["pernott","Pernottazione"],["straord","Straordinario"]];
const zeroV = () => Object.fromEntries(VOCI.map(([k])=>[k, 0]));
const COLORI = {notturno:"#5b8def", domenicale:"#e5677a", festivo:"#ff8a3d", turno:"#4cb782", trasferta:"#f5b400", assenza:"#3fc1c9", pernott:"#c9a26b", straord:"#a77bd9", accordi:"#b0bec5"}; // un colore per voce (Cesare 10/12)
function barre(el, r, det, scala){
  el.textContent = ""; const max = Math.max(scala||1, ...VOCI.map(([k])=>r.v[k]), r.v.accordi || 0); // turno: scala fissa (50 €) per confrontare i giorni
  (r.v.accordi ? VOCI.concat([["accordi","Accordi aziendali"]]) : VOCI).map(([k,l])=>[k,l,r.v[k]]).sort((a,b)=>b[2]-a[2]).forEach(([k,l,val])=>{
    const lb = document.createElement("div"); lb.className = "bl" + (val ? "" : " z"); lb.textContent = l;
    const d = det[k]; if (d) { const sm = document.createElement("small"); sm.textContent = d; lb.append(sm); }
    const t = document.createElement("div"); t.className = "bt" + (val ? "" : " z"); t.style.setProperty("--c", COLORI[k]);
    const f = document.createElement("div"); f.className = "bf"; f.style.width = (val/max*72) + "%";
    const vv = document.createElement("span"); vv.className = "bv"; vv.textContent = eur(val); t.append(f, vv); el.append(lb, t);
  });
}
const oreMin = m => Math.floor(m/60) + ":" + pad(m%60);
let meseCache = {mese:null, docs:{}}, meseTok = 0;
function caricaMese(){
  const mese = S.data.slice(0,7); if (meseCache.mese === mese) return; meseCache = {mese, docs:{}}; const tok = ++meseTok;
  const [y, m] = mese.split("-").map(Number), n = new Date(y, m, 0).getDate();
  for (let d = 1; d <= n; d++) { const k = mese + "-" + pad(d); try { const l = JSON.parse(localStorage.getItem(KEY(k))||"null"); if (l && l.seq) meseCache.docs[k] = l; } catch(e) {} }
  if (!db) return;
  Promise.all(Array.from({length:n}, (_, i)=>{ const k = mese + "-" + pad(i+1);
    return db.collection("servizi").doc(k).get().then(s=>{ if (s.exists && s.data().seq) meseCache.docs[k] = s.data(); }).catch(()=>{}); }))
    .then(()=>{ if (tok === meseTok && location.hash === "#indennita") renderInd(); });
}
function dettInd(r){ // righe piccole sotto le voci
  return {notturno: r.notM ? oreMin(r.notM) + " h di notte" : "", domenicale: r.domM ? (r.pasqua ? "Pasqua, " : "") + oreMin(r.domM) + " h di domenica" : "",
    festivo: r.fesM ? oreMin(r.fesM) + " h di festivo" : "", straord: r.strM ? oreMin(r.strM) + " h oltre il programmato" : "",
    trasferta: r.fs === "trasferta" ? oreMin(r.dur) + " h fuori sede" : "", assenza: r.arM ? oreMin(r.arM) + " h" : r.arRate ? "sotto le " + String(r.sogliaAR).replace(".", ",") + " h" : "", pernott: r.v.pernott ? "fuori residenza di notte" : ""};
}
const notaBase = r => r.senza ? " Straordinario e festivo sono a 0 €: scrivi la retribuzione mensile nelle impostazioni (ingranaggio)." : "";
function renderInd(){ // (13/12 sera) solo il turno: il mese è nella scheda Mese (pressione lunga sul tasto)
  const r = calcInd(S, false), fs = $("iFs");
  $("iL1").textContent = (nTurno(S.data) === 2 ? "2° turno del " : "Turno del ") + dataDi(S.data).split("-").reverse().slice(0,2).join("/");
  if (!r) { $("iT1").textContent = "—"; $("iS1").textContent = S.assenza ? nomeAss(S.assenza) + ": " + oreMin(Math.round(oreAss(S.assenza, S.data)*60)) + " h, nessuna indennità." : "Nessuna attività con orari in questo giorno.";
    barre($("iB1"), {v:zeroV()}, {}, 50); $("iK1").textContent = ""; avElencoInd($("iAc1")); fs.parentNode.hidden = true; return; }
  fs.parentNode.hidden = false; fs.value = r.fs;
  $("iT1").textContent = eur(r.tot); $("iS1").textContent = r.stima ? "Stima: il turno non è ancora finito" : "Turno svolto";
  barre($("iB1"), r, dettInd(r), 50);
  $("iK1").textContent = "Più ticket " + eur(r.ticket) + " (non entra nel netto)." + notaBase(r); avElencoInd($("iAc1"), r.acc);
}
function indMese(mese){ // (13/12 sera, Cesare) O: indennità del mese, giorno per giorno e totale. Notturno e assenza residenza: ore sommate nel mese, poi arrotondate.
  const [y, m] = mese.split("-").map(Number), n = new Date(y, m, 0).getDate(), giorni = {};
  const tot = {v:zeroV(), tot:0, ticket:0, n:0, notM:0, domGG:0, strM:0, fesM:0, gT:0, gA:0, arPer:{}, notPer:{}, senza:false};
  for (let g = 1; g <= n; g++) for (const k of [mese + "-" + pad(g), id2(mese + "-" + pad(g))]) { const {s} = giornoDati(k); const x = calcInd(s, !(S && k === S.data && dataDi(k) <= oggi())); if (!x) continue; // giorni futuri: niente stime
    giorni[k] = x; tot.n++; for (const [kk] of VOCI) if (kk !== "notturno" && kk !== "assenza") tot.v[kk] += x.v[kk]; if (x.v.accordi) tot.v.accordi = (tot.v.accordi || 0) + x.v.accordi; if (x.acc) tot.acc = (tot.acc || []).concat(x.acc);
    tot.ticket += x.ticket; tot.notM += x.notM; tot.notPer[x.notRate] = (tot.notPer[x.notRate]||0) + x.notM; if (x.senza) tot.senza = true; tot.domGG += x.domGG; tot.strM += x.strM; tot.fesM += x.fesM; if (x.fs === "trasferta" && x.v.trasferta) tot.gT++;
    if (x.arRate) { tot.arPer[x.arRate] = (tot.arPer[x.arRate]||0) + x.arM; if (x.arM) tot.gA++; } }
  tot.v.notturno = r2(Object.entries(tot.notPer).reduce((s,[rt, mm])=>s + oreArr(mm)*rt, 0)); // un importo cambiato a metà mese: ore sommate e arrotondate per ciascun importo
  tot.v.assenza = r2(Object.entries(tot.arPer).reduce((s,[rt, mm])=>s + oreArr(mm)*rt, 0));
  for (const kk of Object.keys(tot.v)) tot.v[kk] = r2(tot.v[kk]);
  tot.tot = Object.values(tot.v).reduce((a,b)=>a+b, 0); return {giorni, tot};
}
$("iFs").addEventListener("change", e=>{ S.fuoriSede = e.target.value; delete S.trasferta; salva(); renderInd(); });

// Conto alla rovescia del lavoro continuativo (Cesare 10/12): limite 6 h. Parte dall'inizio della prima attività svolta,
// durante una Pausa in corso è sospeso, e riparte da 6 h quando la pausa finisce. Usa solo gli orari effettivi.
// (12/12, Cesare) "Manca Pausa": nel turno (fatto + previsto) un tratto di oltre 6 h senza pausa.
// Pausa = attività "Pausa" (qualsiasi durata) oppure un vuoto senza attività di almeno 30' (i PDF dei turni non scrivono la pausa: è un buco). Ipotesi sui 30'.
// (12/12, Cesare) il turno PROGRAMMATO supera i massimi del CCNL 22/05/2025, punto 2.7 della sezione del profilo (13/12 sera: non più solo merci).
// Lavoro giornaliero (D.1/A.1/B.1/C.1 a), condotta effettiva e continuativa (D.4/A.4/B.4/C.4 a), treni + accessorie sulla locomotiva).
// Deroghe aziendali (lettere b) non considerate: si impostano a mano nei moduli.
// Condotta continuativa (2.1 c): si interrompe con una pausa di almeno 15' senza operazioni al treno o una sosta di almeno 30'.
// Qui: un'attività non di condotta (o un vuoto) di almeno 15' interrompe; quelle più brevi non interrompono e non si contano. Approssimazione.
function contMax(att){ let run = 0, max = 0, fp = null;
  for (const a of att) { const g = gruppo(a.tipo), cond = g === "treno" || g === "loco";
    if (fp && a.ini && (a.ini - fp) >= 15*M) run = 0; // vuoto di almeno 15'
    if (cond) { run += a.dur; if (run > max) max = run; } else if (a.dur >= 15) run = 0;
    if (a.ini) fp = new Date(a.ini.getTime() + a.dur*M); else if (fp) fp = new Date(fp.getTime() + a.dur*M); }
  return max; }
function oltreLimiti(){ return conGiorno(S.data, oltreLimitiG); }
function oltreLimitiG(){
  const out = [], LM = limiti(); if (!LM) return out;
  let att, ini, fin;
  if (PRG && PRG.attivita && PRG.attivita.length) { att = PRG.attivita.map(q=>({tipo:q.tipo, dur:+q.durata||0, ini:D(q.inizio)})); ini = D(PRG.inizio); fin = D(PRG.fine); }
  else { const base = S.seq.filter(a=>a.p_ini); if (!base.length) return out; att = base.map(a=>({tipo:a.tipo, dur:+a.dur||0, ini:D(a.p_ini)}));
    ini = new Date(Math.min(...base.map(a=>D(a.p_ini).getTime()))); fin = new Date(Math.max(...base.map(a=>(fineProg(a)||D(a.p_ini)).getTime()))); }
  const mec = LM.mec, notte = LM.notte;
  let durata = Math.round((fin - ini)/M);
  if (att.some(a=>gruppo(a.tipo)==="aula")) durata -= att.filter(a=>a.tipo==="Pausa").reduce((x,a)=>x+a.dur,0); // scuola/ufficio: la pausa non è lavoro (Cesare 7/12)
  if (durata > LM.d1) out.push(["Superato limite " + mins(LM.d1) + " di lavoro giornaliero (programmato " + mins(durata) + ")", citaCCNL("lav") + " " + mec + (notte ? " notturno" : " diurno")]);
  if (LM.condotta) { const lim = LM.condotta, cond = PRG && typeof PRG.condotta_effettiva === "number" ? PRG.condotta_effettiva : att.filter(a=>{ const g = gruppo(a.tipo); return g==="treno" || g==="loco"; }).reduce((x,a)=>x+a.dur,0); // dal file importato quando c'è
    if (cond > lim) out.push(["Superato limite " + mins(lim) + " di condotta effettiva (programmata " + mins(cond) + ")", citaCCNL("cond") + " " + mec + (notte ? " fascia 0-5" : " fascia 5-24")]); }
  if (LM.continua) { const cc = contMax(att); // (13/12 sera) passeggeri: condotta continuativa
    if (cc > LM.continua) out.push(["Superato limite " + mins(LM.continua) + " di condotta continuativa (programmata " + mins(cc) + " senza interruzioni di almeno 15')", citaCCNL("cond") + " " + mec]); }
  return out;
}
const citaFine = () => "CCNL 22/05/2025, 2.7." + conGiorno(S.data, sezDi).fine + " e 2.8.2";
function oltreFine(){ // programmato (anche rimodulato) che finisce dopo la fine max -> [testo, riferimento] oppure null
  const LM = limiti(), pp = progPiano(S.seq), fr = pp ? D(pp.fine) : null, RF = rifDi(S); if (!LM || !fr || fr <= LM.fine_max) return null;
  return [(RF && Math.abs(D(RF.fine) - fr) >= M ? "Programmato rimodulato" : "Programmato") + " oltre la fine max: finisce alle " + hm(fr) + ", fine max " + hm(LM.fine_max) + " (+" + mins((fr - LM.fine_max)/M) + ")", citaFine()]; }
function mancaPausa(){
  const V = voci().filter(v=>v.ini && v.fin).sort((x,y)=>x.ini-y.ini); let da = null, fin = null, peggio = null;
  const chiudi = () => { if (da && fin && (fin-da) > 6*3600000 && (!peggio || (fin-da) > (peggio.a-peggio.da))) peggio = {da, a:fin}; };
  for (const v of V) { if (v.a.tipo === "Pausa") { chiudi(); da = null; fin = null; continue; }
    if (fin && (v.ini - fin) >= 30*M) { chiudi(); da = null; fin = null; }
    if (!da) da = v.ini; if (!fin || v.fin > fin) fin = v.fin; }
  chiudi();
  // (19/12) un'attività rimasta "in corso" (o con orari sbagliati) per più di 16 h non è lavoro senza pausa: si segnala da controllare
  const lunga = V.find(v=>v.fin - v.ini > 16*3600000); if (lunga) return {lunga};
  return peggio;
}
function continuo(now){
  const fatte = S.seq.filter(a=>a.inizio && (a.stato==="fatta" || a.stato==="corso")).sort((x,y)=>D(x.inizio)-D(y.inizio));
  if (!fatte.length) return null; let da = null;
  for (const a of fatte) {
    if (a.tipo === "Pausa") { if (a.stato === "corso" || !a.fine) return {pausa: D(a.inizio)}; da = D(a.fine); }
    else if (!da) da = D(a.inizio);
  }
  if (inCorso() < 0 && !S.seq.some(a=>a.stato==="prog")) return null; // turno finito
  return da ? {da, limite: new Date(da.getTime() + 6*3600000)} : null;
}
