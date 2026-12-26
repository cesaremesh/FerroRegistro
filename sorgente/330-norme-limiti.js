const IMP_KEY = "turno.impostazioni";
// (13/12 sera, Cesare) PROFILO: sezione specifica del CCNL (art. 27 p. 2.7), ruolo (macchinista PDM / capotreno PDB) e impresa.
// I moduli di ogni sezione arrivano precompilati dal testo del CCNL 22/05/2025 (pag. 58-67) e restano modificabili.
// continua = condotta CONTINUATIVA massima (2.1 c): limite vero nelle sezioni passeggeri). fine: nel merci è l'ora D.6 dall'inizio;
// nel passeggeri (A.6, B.6, C.6) il lavoratore lascia il servizio non oltre 1 ora dopo il lavoro massimo, quindi fine = lavoro + 60.
// dopo = minuti oltre la fine programmata entro cui si lascia il servizio (2.8.2: SP 2 h, SM 3 h).
const SEZ = {
  SM:  {nome:"Merci (SM)", rif:"D", dopo:180, lav:"D.1 a)", cond:"D.4 a)", fine:"D.6"},
  SP1: {nome:"Passeggeri a mercato, AV (SP1)", rif:"A", dopo:120, lav:"A.1 a)", cond:"A.4 a)", fine:"A.6"},
  SP2: {nome:"Passeggeri regionali e locali (SP2)", rif:"B", dopo:120, lav:"B.1 a)", cond:"B.4 a)", fine:"B.6"},
  SP3: {nome:"Passeggeri media-lunga percorrenza (SP3)", rif:"C", dopo:120, lav:"C.1 a)", cond:"C.4 a)", fine:"C.6"}};
const RUOLI = {PDM:"Macchinista", PDB:"Capotreno", PPT:"Tecnico polifunzionale treno (PPT)"};
// (13/12 sera, Cesare) ruoli per sezione: nel merci macchinista o PPT (modulo MEC3: limiti di lavoro e fine servizio del modulo, niente condotta);
// nel passeggeri macchinista o capotreno. PDB e PPT fanno scorta, non condotta: niente limiti di condotta.
const ruoliDi = sez => sez === "SM" ? ["PDM", "PPT"] : ["PDM", "PDB"];
const senzaCond = r => r === "PDB" || r === "PPT";
const sezDi = () => SEZ[IMP.sezione] || SEZ.SM;
const citaCCNL = k => "CCNL 22/05/2025, 2.7." + sezDi()[k];
const modulo = (nome, lav, fine, cond, cont) => ({nome, diurno:{lavoro:lav[0], fine:fine[0], condotta:cond[0], continua:cont[0]}, notturno:{lavoro:lav[1], fine:fine[1], condotta:cond[1], continua:cont[1]}});
const modSP = (nome, lav, cond, cont) => modulo(nome, lav, [lav[0]+60, lav[1]+60], cond, cont);
const NN = [null, null];
function moduliSez(sez, ruolo){ // minuti; [diurno 5-24, notturno 0-5]
  if (sez === "SM" && ruolo === "PPT") return [modulo("MEC3", [510,420], [600,480], NN, NN)];
  if (sez === "SM") return [modulo("MEC3", [510,420], [600,480], [390,330], NN), modulo("MEC4", [510,420], [600,480], [390,330], NN), modulo("MEC2", [600,480], [660,540], NN, NN)];
  if (ruolo === "PDB") { const l = sez === "SP2" ? [540,480] : [600,480]; return [modSP("MEB1", l, NN, NN), modSP("MEB2", l, NN, NN)]; }
  if (sez === "SP1") return [modSP("MEC1", [510,420], [420,420], [330,330]), modSP("MEC2", [600,480], NN, [360,360])];
  if (sez === "SP2") return [modSP("MEC1", [510,420], [330,330], [300,300]), modSP("MEC4", [510,420], [330,330], [300,300]), modSP("MEC2", [600,480], NN, [330,330])];
  return [modSP("MEC1", [510,420], [390,390], [270,270]), modSP("MEC4", [510,420], [390,390], [270,270]), modSP("MEC2", [600,480], NN, [360,360])]; // SP3
}
// Predefinito = com'era prima (merci, MEC3 e MEC2): per chi usa già l'app non cambia niente.
// (14/12, Cesare) riposo settimanale (art. 27 p. 2.4): soglia 48 h (2.4.1; con accordo anche 35 h, 2.4.3) e 3.538 ore annue (2.4.2, verificato sul PDF a pag. 57);
// servizi notturni: 79 per anno (2.7.x.5 c). Tutti impostabili (Normativa), vanno con l'accordo.
const NORM_BASE = {rsOre:48, rsAnno:3538, nottiAnno:79, ferieAnno:20, permAnno:4};
// (17/12, Cesare: "Vai così") CONTROLLI SU PIÙ GIORNI (P5). Limiti per sezione, verificati sul testo del CCNL 22/05/2025 (art. 27 p. 2.7, pag. 58-67):
// riposo giornaliero in residenza (x.2 a): SP 14 h dopo turno diurno, SM 16 h (D.2 a, 14 solo con accordo D.2 b); 18 h dopo turno che tocca 0-5;
// SM: 22 h dopo ciascuno di 2 servizi notturni consecutivi non intervallati da RS, 18 h se il 2° è seguito da RFR (D.2 a, 3° alinea).
// RFR (x.3): almeno 7 h che toccano 0-5 (SP2, SP3: anche 6 h se almeno 4 h stanno in 0-5); max 2 tra due RS e 5 al mese (SP2 capotreno 4);
// assenza dalla residenza andata + RFR + ritorno max 24 h; lavoro complessivo andata + ritorno (x.1 a): SM 16 h, SP1 17, SP2 16, SP3 17.
// Servizi notturni (x.5): SP 2 tra due RS e 11 al mese; SM 3 tra due RS (il 3° non consecutivo al precedente e non più di 1 h in 0-5) e 12 al mese.
// Ripresa dopo l'RS (1.11 e 2.4.4): se il turno prima dell'RS finisce tra le 0 e le 6, il turno dopo non inizia prima delle 6.
const GIORNI_VOCI = [["rgD","h"],["rgN","h"],["rg2N","h"],["rg2NR","h"],["rfrMin","h"],["rfrTraRS",""],["rfrMese",""],["assMax","h"],["rfrSomma","h"],["nTraRS",""],["nMese",""]];
function giorniSez(sez, ruolo){
  const sm = sez === "SM";
  return {rgD: sm ? 16 : 14, rgN: 18, rg2N: sm ? 22 : 0, rg2NR: sm ? 18 : 0, rfrMin: 7, rfrTraRS: 2, rfrMese: sez === "SP2" && ruolo === "PDB" ? 4 : 5,
          assMax: 24, rfrSomma: sez === "SM" || sez === "SP2" ? 16 : 17, nTraRS: sm ? 3 : 2, nMese: sm ? 12 : 11};
}
function giorniNorm(g, sez, ruolo){ const b = giorniSez(sez, ruolo), o = {};
  GIORNI_VOCI.forEach(([k])=>{ const v = g && g[k]; o[k] = typeof v === "number" && isFinite(v) && v >= 0 && v <= 99 ? v : b[k]; }); return o; }
const IMP_BASE = () => ({versione:1, sezione:"SM", ruolo:"PDM", impresa:"", ...NORM_BASE, giorni: giorniSez("SM", "PDM"), predefinito:"MEC3", equipaggi:[
  modulo("MEC3", [510,420], [600,480], [390,330], NN), modulo("MEC2", [600,480], [660,540], NN, NN)]});
function impNorm(j){ // controlla un oggetto impostazioni (dal telefono o da un file importato): null se non valido
  if (!j || !Array.isArray(j.equipaggi) || !j.equipaggi.length) return null;
  const ok = v => typeof v === "number" && isFinite(v) && v > 0 && v < 24*60, nomi = new Set(), eq = [];
  for (const e of j.equipaggi) {
    const nome = String(e && e.nome || "").trim(); if (!nome || nomi.has(nome.toUpperCase())) return null; nomi.add(nome.toUpperCase());
    const f = {}; for (const fa of ["diurno","notturno"]) { const x = e[fa] || {};
      if (!ok(x.lavoro) || !ok(x.fine)) return null; if (x.condotta != null && !ok(x.condotta)) return null; if (x.continua != null && !ok(x.continua)) return null;
      f[fa] = {lavoro:Math.round(x.lavoro), fine:Math.round(x.fine), condotta: x.condotta == null ? null : Math.round(x.condotta), continua: x.continua == null ? null : Math.round(x.continua)}; }
    eq.push({nome, diurno:f.diurno, notturno:f.notturno});
  }
  const pd = eq.some(e=>e.nome===j.predefinito) ? j.predefinito : eq[0].nome;
  const sezione = SEZ[j.sezione] ? j.sezione : "SM", ruolo = ruoliDi(sezione).includes(j.ruolo) ? j.ruolo : "PDM"; // impostazioni vecchie (senza profilo) = merci, macchinista
  const nv = (k, lo, hi) => typeof j[k] === "number" && isFinite(j[k]) && j[k] >= lo && j[k] <= hi ? j[k] : NORM_BASE[k];
  return {versione:1, sezione, ruolo, impresa: String(j.impresa||"").trim().slice(0,40), rsOre: nv("rsOre", 1, 240), rsAnno: nv("rsAnno", 0, 8784), nottiAnno: nv("nottiAnno", 0, 366), ferieAnno: nv("ferieAnno", 0, 60), permAnno: nv("permAnno", 0, 20), giorni: giorniNorm(j.giorni, sezione, ruolo),
          predefinito:pd, equipaggi:eq, aggiornato: j.aggiornato || null};
}
let IMP = (()=>{ const r = localStorage.getItem(IMP_KEY); let n = null; try { const j = JSON.parse(r||"null"); n = fdConserva(j, impNorm(j)); } catch(e) {} if (r && !n) fdMettiDaParte(IMP_KEY, r); return n || IMP_BASE(); })(); // (20/12) formato dati stabile
function impSalva(nuove){ return perSalva(nuove, INDS); }
const equip = n => IMP.equipaggi.find(e=>e.nome===n) || IMP.equipaggi.find(e=>e.nome===IMP.predefinito) || IMP.equipaggi[0];
const mecDi = () => conGiorno(S.data, ()=>equip(S.mec || (PRG && PRG.mec)).nome); // un modulo cancellato o sconosciuto ricade sul predefinito
function limiti(){ return AV.length ? avLimiti() : conGiorno(S.data, limitiG); }
function limitiG(){ // dal programmato: fine max con avviso = primo tra inizio + ora D.6 e fine + 3 h; senza avviso (2.8.3) = inizio + min(D.1 + 2 h, D.6)
  let ini, fin, notte;
  if (S.rif && S.rif.inizio && S.rif.fine && !(PRG && S.rif.inizio === PRG.inizio && S.rif.fine === PRG.fine)) { ini = D(S.rif.inizio); fin = D(S.rif.fine); notte = ini.getHours() < 5 || fin.toDateString() !== ini.toDateString() || fin.getHours() < 5; }
  else if (PRG && PRG.inizio && PRG.fine) { ini = D(PRG.inizio); fin = D(PRG.fine); notte = PRG.fascia==="notturno"; }
  else { // senza programmato importato: inizio e fine del turno come è ora (programmato inserito o corretto a mano, Cesare 10/12)
    const base = S.seq.filter(a=>a.p_ini);
    if (!base.length) return null;
    ini = new Date(Math.min(...base.map(a=>D(a.p_ini).getTime()))); fin = new Date(Math.max(...base.map(a=>(fineProg(a)||D(a.p_ini)).getTime())));
    notte = ini.getHours() < 5 || fin.toDateString() !== ini.toDateString() || fin.getHours() < 5; // tocca la fascia 0-5
  }
  const E = equip(mecDi()), L = E[notte ? "notturno" : "diurno"], Z = sezDi(), merci = Z === SEZ.SM;
  // 2.8.2: si lascia il servizio entro fine programmata + 3 h (merci, e non oltre l'ora D.6) o + 2 h (passeggeri, e non oltre il lavoro massimo + 1 h).
  // 2.8.3 (senza avviso): non oltre il lavoro massimo + 2 h; nel merci comunque non oltre D.6.
  return {mec: E.nome, notte, d1: L.lavoro, d6: L.fine/60, condotta: L.condotta, continua: L.continua || null, fine_max: new Date(Math.min(ini.getTime() + L.fine*60000, fin.getTime() + Z.dopo*60000)),
          senza_avviso: new Date(ini.getTime() + (merci ? Math.min(L.lavoro + 120, L.fine) : L.lavoro + 120)*60000), avviso: new Date(fin.getTime() - 2*3600000)};
}
// DEADLINE dei treni (Cesare 10/12: solo deadline, l'M40 resta alla skill rimodula-turno). Stesse regole della skill:
// (Cesare 13/12) niente stazioni di confine fisse: qualsiasi stazione può essere di cambio volante o di origine, quindi si sceglie treno per treno:
// treno IN ARRIVO (cambio volante) = deadline sull'arrivo (inizio delle accessorie prima del treno); treno CON ORIGINE = deadline sulla partenza.
// Deadline = Fine max − tempo dalla presa in carico (orario programmato) alla fine dell'ultima attività, vuoti compresi (Cesare 10/12).
function deadline(){
  const LM = limiti(); if (!LM) return [];
  const out = [], V = voci(); // (Cesare 10/12) contano anche i vuoti: dal momento della presa in carico alla fine dell'ultima attività
  const fineUlt = Math.max(...V.map((v,k)=>{ const f = fineProg(v.a) || v.fin; return f ? f.getTime() : 0; }));
  S.seq.forEach((a,k)=>{
    if (!["treno","scorta"].includes(gruppo(a.tipo)) || !a.presa) return; // (12/12, Cesare) di default nessuna deadline: si sceglie treno per treno
    let k0 = k; while (k0>0 && gruppo(S.seq[k0-1].tipo)==="loco") k0--;
    // treni salvati con la vecchia scelta "Automatica": deadline sulla partenza, con l'avviso di scegliere arrivo o origine nel treno
    const dubbio = a.presa === "auto", tipo = a.presa === "arrivo" ? "arrivo" : "origine", kk = tipo==="arrivo" ? k0 : k;
    const pk = D(S.seq[kk].p_ini) || V[kk].ini; if (!pk || !fineUlt) return;
    const resto = (fineUlt - pk.getTime())/M;
    const entro = new Date(LM.fine_max.getTime() - resto*M), x = S.seq[kk];
    const prog = D(x.p_ini), eff = x.inizio ? D(x.inizio) : null;
    out.push({k, treno:a.treno||"", tipo, dubbio, stazione:a.da||"", entro, prog, eff, fatto: !!eff});
  });
  return out;
}
const etDl = d => (d.tipo==="arrivo" ? "arrivo a " : "partenza da ") + (d.stazione||"?") + " entro " + hm(d.entro);
function cambiaMec(m){
  S.mec = m;
  // (10/12) i tipi "Condotta MEC2/MEC3/CH" non esistono più: il modulo vale per tutto il turno, il tipo è solo "Treno"
  salva(); renderTutto();
}
