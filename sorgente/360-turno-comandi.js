const aggiunta = a => !!a.fp || !a.p_ini && /^fuori programma/.test(a.note || ""); // messa durante il turno (Pausa, Fuori programma): con Indietro sparisce
function puoIndietro(){ // null = turno non iniziato; p = attività da riaprire (-1: si torna all'inizio del turno)
  const c = inCorso(); let p = -1;
  for (let i = (c>=0 ? c : S.seq.length) - 1; i >= 0; i--) if (S.seq[i].stato==="fatta") { p = i; break; }
  return c<0 && p<0 ? null : {p, c};
}
function indietro(){
  const r = puoIndietro(); if (!r || r.p >= 0 && altroInCorso()) return; const snap = JSON.stringify(S.seq), chiuso = S.chiuso, x = r.c>=0 ? S.seq[r.c] : null, p = r.p>=0 ? S.seq[r.p] : null;
  if (x && aggiunta(x)) { const d = S.seq[r.c+1], rip = p && d && d.stato==="prog" && d.note==="ripresa" && d.tipo===p.tipo && /(^| · )interrotta$/.test(p.note || "");
    S.seq.splice(r.c, rip ? 2 : 1); if (rip) p.note = p.note.replace(/(^| · )interrotta$/, ""); } // l'attività interrotta torna intera
  else if (x) Object.assign(x, {inizio:null, fine:null, fermo:0, fermoDa:null, eventi:[], stato:"prog"});
  if (p) { p.fine = null; p.stato = "corso"; } sel = p ? r.p : 0; S.chiuso = false; $("avv1").hidden = true;
  annulla = {snap, chiuso, ind:p ? nomeDi(p) + " di nuovo in corso dalle " + hm(D(p.inizio)) : "Turno riportato all'inizio", prima:annulla && annulla.ind ? annulla : null};
  msg(""); mostraUndo(); salva(); renderTutto();
}
$("bInd").addEventListener("click", indietro); $("bRia").addEventListener("click", indietro); // Riapri: l'ultima attività torna in corso, con Annulla
$("bPa").addEventListener("click", ()=>{ $("fRip").checked = false; fuoriProgramma("Attesa"); }); // (24/12, Cesare) Pausa = un'attesa che parte adesso
for (const x of ["bInd", "bPa", "bAv", "bRia"]) $(x).addEventListener("click", ()=>{ try { navigator.vibrate && navigator.vibrate(30); } catch(e) {} }); // (24/12, Cesare) vibrazione breve al tocco
// fuori programma (Cesare 10/12): con un tocco chiude quella in corso adesso e fa partire una nuova attività non programmata, messa subito dopo.
// Le attività programmate restano in coda e riprendono con "Avanti".
const RAPIDE = ["Attesa","Pausa","Manovra","Accessorie","Camminamento","Prova freno"];
function fuoriProgramma(tipo){
  if (altroInCorso()) { $("fuori").open = false; return; }
  const c = inCorso(), snap = JSON.stringify(S.seq), now = adesso(); if (c>=0 && !breveOk(S.seq[c], now, "fuori")) return;
  // (15/12, Cesare) "interrompi e riprendi dopo": l'attività in corso si divide; la ripresa (stesse località, durata residua) va subito dopo la nuova
  const rip = c>=0 && $("fRip").checked ? S.seq[c] : null, st0 = rip ? stima(rip, now) : null;
  const resto = rip ? Math.max(1, Math.round(st0 && st0.rem != null ? st0.rem : (+rip.dur || durDef(rip.tipo)))) : 0;
  let k = c>=0 ? c+1 : S.seq.findIndex(x=>x.stato==="prog"); if (k<0) k = S.seq.length;
  S.seq.forEach(x=>{ delete x.riaperta; }); mpLinFissa(true);
  const vic = c>=0 ? S.seq[c] : (k>0 ? S.seq[k-1] : S.seq[k]);
  const x = nuova(tipo, vic, "dopo"); Object.assign(x, {p_ini:null, p_fine:null, note:"fuori programma", fp:true});
  if (rip && siMuove(rip.tipo)) { x.da = ""; x.a = ""; } // interrotta a metà strada: il luogo non si conosce, si scrive a mano
  if (c>=0) { const a = S.seq[c]; if (a.fermoDa) { a.fermo += (now-D(a.fermoDa))/60000; a.fermoDa = null; } a.fine = now.toISOString(); a.stato = "fatta"; }
  x.inizio = now.toISOString(); x.stato = "corso"; S.seq.splice(k, 0, x); sel = k; S.chiuso = false;
  if (rip) { rip.note = rip.note ? rip.note + " · interrotta" : "interrotta";
    S.seq.splice(k+1, 0, {u:uid(), tipo:rip.tipo, treno:rip.treno||"", loco:rip.loco||"", da:rip.da||"", a:rip.a||"", ...(rip.lin ? {lin:rip.lin} : {}), p_ini:null, p_fine:null, dur:resto, inizio:null, fine:null, fermo:0, fermoDa:null, eventi:[], note:"ripresa", stato:"prog"}); }
  $("fRip").checked = false;
  annulla = {snap, c, n:k, t:now}; $("fuori").open = false; msg(""); mostraUndo(); salva(); renderTutto(); dopoPasso(c>=0 ? S.seq[c].u : null, x.u);
}
$("qk").append(...RAPIDE.map(tp=>{ const b = document.createElement("button"); b.className = "sm"; b.type = "button"; b.innerHTML = iconaDi({tipo:tp}) + "<span></span>"; b.lastChild.textContent = tp; b.addEventListener("click", ()=>fuoriProgramma(tp)); return b; }));
riempiTipi();
$("bQ").addEventListener("click", ()=>fuoriProgramma($("qT").value));
$("bFx").addEventListener("click", ()=>{ $("fuori").open = false; });
$("fuori").addEventListener("toggle", ()=>{ if (!$("fuori").open) return; const c = S && S.seq ? inCorso() : -1; $("fRip").checked = false; $("fRipL").hidden = c < 0;
  if (c >= 0) { const a = S.seq[c], st = stima(a, adesso()); $("fRipT").textContent = "Interrompi " + nomeDi(a) + " e riprendila dopo" + (st && st.rem != null ? " (restano " + mins(Math.max(1, st.rem)) + ")" : ""); } });
function avanti(e, senza){
  const {c, n} = passi(); if (c<0 && n<0) return; if (altroInCorso()) return; if (n>=0 && senza !== true && mpLinFerma(n, ok=>avanti(null, !ok))) return; /* (24/12, Cesare) prima si sceglie la linea */
  const snap = JSON.stringify(S.seq), now = adesso(); if (c>=0 && !breveOk(S.seq[c], now, "avanti")) return;
  S.seq.forEach(x=>{ delete x.riaperta; }); mpLinFissa(true);
  if (c>=0) { const a = S.seq[c]; if (a.fermoDa) { a.fermo += (now-D(a.fermoDa))/60000; a.fermoDa = null; } a.fine = now.toISOString(); a.stato = "fatta"; }
  if (n>=0) { const x = S.seq[n]; x.inizio = now.toISOString(); x.stato = "corso"; if (gruppo(x.tipo)==="auto" && !x.dur) x.dur = durDef(x.tipo); sel = n; }
  S.chiuso = false; msg(""); annulla = {snap, c, n, t: now};
  mostraUndo(); salva(); renderTutto(); dopoPasso(c>=0 ? S.seq[c].u : null, n>=0 ? S.seq[n].u : null); /* (22/12, Cesare) posizione letta una volta */
}
function testoUndo(){ const {c, n, t, ind} = annulla; $("undo").querySelectorAll("button[data-d]").forEach(b=>{ b.hidden = !!ind; }); if (ind) { $("uT").textContent = ind; return; } $("uT").textContent = (c>=0 ? "Fine " + S.seq[c].tipo : "Inizio " + S.seq[n].tipo) + " alle " + hm(t) + (c>=0 && n>=0 ? " (e inizio della successiva)" : ""); }
function mostraUndo(){ testoUndo(); $("undo").hidden = false; clearTimeout(tUndo); tUndo = setTimeout(()=>{ $("undo").hidden = true; annulla = null; }, 45000); }
function sposta1(d){ if (annulla && annulla.ind) return; // corregge di d minuti l'orario del passaggio (fine della precedente e inizio della successiva insieme)
  if (!annulla) return; const {c, n} = annulla, t = new Date(annulla.t.getTime() + d*60000);
  const min = c>=0 && S.seq[c].inizio ? D(S.seq[c].inizio).getTime() + 60000 : -Infinity, max = adesso().getTime();
  if (t.getTime() < min || t.getTime() > max) { msg(t.getTime() > max ? "Non si può andare oltre l'ora attuale." : "Non si può andare prima dell'inizio dell'attività."); return; }
  annulla.t = t; if (c>=0) S.seq[c].fine = t.toISOString(); if (n>=0) S.seq[n].inizio = t.toISOString();
  msg(""); mostraUndo(); salva(); renderTutto();
}
$("bAv").addEventListener("click", avanti);
$("undo").querySelectorAll("button[data-d]").forEach(b=>b.addEventListener("click", ()=>sposta1(+b.dataset.d)));
$("bUn").addEventListener("click", ()=>{ if (!annulla) return; const u = annulla; if (JSON.parse(u.snap).some(a=>a.stato === "corso") && altroInCorso()) return; S.seq = JSON.parse(u.snap); if (u.ind) S.chiuso = u.chiuso; annulla = u.prima || null; clearTimeout(tUndo); $("undo").hidden = true; if (annulla) mostraUndo(); msg("Annullato."); salva(); renderTutto(); });

// (25/12, Cesare) pressione lunga sul tasto Sonno: diventa il carrello di FerroMercato, e un'altra lo riporta a Sonno. Cambia solo il tasto: per entrare si tocca
let tastoMk = (()=>{ try { return localStorage.getItem("turno.tastoSonno") === "mercato"; } catch(e) { return false; } })();
function tastoSonno(){ const t = $("tS"), n = tastoMk ? "FerroMercato" : "Sonno"; t.classList.toggle("mk", tastoMk); t.setAttribute("href", tastoMk ? "#mercato" : "#sonno"); t.setAttribute("aria-label", n); t.title = n; }
tastoSonno();
let vistaPrima = null;
// (25/12, Cesare) assenza del giorno aperto nel Turno (anche del 2° turno dello stesso giorno), o null: lì non c'è niente e non si aggiungono turni. Si toglie dal Mese
function assT(){ if (!S || S.cassa || !S.data) return null; if (S.assenza) return S.assenza; const s = nTurno(S.data) === 2 && giornoDati(dataDi(S.data)).s; return s && s.assenza || null; }
function renderTutto(){ perOggi(); avPulisci();
  document.querySelectorAll(".bmVelo").forEach(x=>x.remove()); { const mm = $("mpMini"); if (mm) mm.hidden = true; }
  const vista = location.hash === "#analisi" && crOk() ? "N" : location.hash === "#attivita" ? "A" : location.hash === "#indennita" ? "I" : location.hash === "#mese" ? "M" : location.hash === "#settimana" ? "W" : location.hash === "#anno" ? "Y" : location.hash === "#mercato" ? "K" : location.hash === "#cassaforte" ? "C" : location.hash === "#mappa" ? "R" : location.hash === "#sonno" ? "S" : location.hash === "#crea" && avEditor() ? "Z" : "T";
  if (vista === "W" && !LARGO.matches) { if (settV) meseV = settV.slice(0,7); location.replace(location.pathname + location.search + "#mese"); return; } // (19/12) la Settimana c'è solo in orizzontale
  if (S && S.cassa && !modifica && vista !== "T" && vista !== "A") { carica($("dd").value || oggi()); return; } // (23/12) uscendo dal turno in cassaforte si torna al giorno di prima
  document.body.classList.toggle("largo", vista === "M" || vista === "W");
  document.body.classList.toggle("inMod", vista === "T" && !!S && modifica);
  document.body.classList.toggle("soloR", vista === "T" && soloRiep());
  document.body.classList.toggle("finT", !modifica && !!S && !S.cassa && finito()); // turno finito: Riapri e Riepilogo
  document.body.classList.toggle("vuotoG", vista === "T" && !!S && (!S.seq.length && !S.assenza || !!assT()) && !modifica);
  { const a = vista === "T" && !modifica && assT(); document.body.classList.toggle("assG", !!a); $("assN").hidden = !a; $("assN").textContent = a ? nomeAss(a) : ""; } // (25/12, Cesare) giorno senza niente: solo la data e Costruisci turno
  { const ord = {S:-1, Y:0, N:.5, M:1, W:1.5, K:1.2, C:1.2, T:2, A:2, I:2, R:3, Z:4}; if (vistaPrima && vistaPrima !== vista && ord[vistaPrima] !== ord[vista]) anima($("v" + vista), ord[vista] > ord[vistaPrima] ? 1 : -1); vistaPrima = vista; }
  try { avRiquadro(vista); } catch(e) { console.warn("accordi", e); }
  setTimeout(()=>{ try { suggerisci(vista); } catch(e) {} }, 0); // (17/12) suggerimenti del primo avvio
  $("vT").hidden = vista!=="T"; $("vA").hidden = vista!=="A"; $("vI").hidden = vista!=="I"; $("vM").hidden = vista!=="M"; $("vW").hidden = vista!=="W"; $("vY").hidden = vista!=="Y"; $("vN").hidden = vista!=="N"; $("vK").hidden = vista!=="K"; $("vC").hidden = vista!=="C"; $("bCa").hidden = vista!=="M"; caBanda(vista); $("vR").hidden = vista!=="R"; $("vS").hidden = vista!=="S"; $("vZ").hidden = vista!=="Z"; document.body.classList.toggle("crea", vista==="Z");
  $("bMk").hidden = vista!=="M"; try { mkPallino(); } catch(e) {} // (19/12) FerroMercato: icona nella testata del Mese, col pallino se c'è una novità
  // (14/12, Cesare) barra in basso: Anno / Mese / Turno. "Indennità turno" (pressione lunga su Turno) e Attività tengono acceso il tasto Turno.
  $("tT").className = vista==="T" || vista==="A" || vista==="I" ? "on" : "";
  $("tM").className = vista==="M" || vista==="W" || vista==="K" && !tastoMk || vista==="C" ? "on" : ""; $("tY").className = vista==="Y" ? "on" : ""; $("tR").classList.toggle("on", vista==="R"); $("tS").classList.toggle("on", vista === (tastoMk ? "K" : "S")); $("stripw").hidden = $("lim").hidden = $("hDd").hidden = vista==="M" || vista==="W" || vista==="Y" || vista==="N" || vista==="K" || vista==="C" || vista==="R" || vista==="S" || vista==="Z"; if (S && S.cassa) $("hDd").hidden = true;
  if (vista!=="M" && rfrSel) rfrSel = null;
  $("h1").classList.toggle("lungo", vista==="I");
  if (S && S.data) { const due = nTurno(S.data) === 2 || !!giornoInfo(id2(S.data)); $("nTur").hidden = !due; $("nTur").querySelectorAll("button").forEach(b=>b.classList.toggle("on", +b.dataset.n === nTurno(S.data))); }
  if (vista==="R") { $("h1").textContent = MP && MP.turno ? "Mappa turno" : "Mappa"; /* (22/12, Cesare) */ $("hIco").innerHTML = ""; $("bTorna").hidden = true; mpDock(); setTimeout(renderMappa, 0); return; } // (19/12) mappa ferroviaria (il suo codice sta in fondo allo script)
  if (vista==="S") { $("h1").textContent = "Sonno"; $("hIco").innerHTML = ""; $("bTorna").hidden = true; $("guida").hidden = true; $("dock").hidden = true; document.body.classList.remove("conDock"); renderSonno(); return; } // (24/12, Cesare)
  if (vista==="Z") { $("h1").textContent = "Accordi"; $("hIco").innerHTML = ""; $("bTorna").hidden = true; $("guida").hidden = true; $("dock").hidden = true; document.body.classList.remove("conDock"); crApri(); return; }
  $("bTorna").setAttribute("aria-label", vista==="N" ? "Torna ad Analisi avanzata" : "Torna al turno");
  if (vista==="N") { $("h1").textContent = "Analisi"; $("hIco").innerHTML = ""; $("bTorna").hidden = false; $("guida").hidden = true; $("dock").hidden = true; document.body.classList.remove("conDock"); setTimeout(renderAnalisi, 0); return; }
  if (vista==="C") { $("h1").textContent = "Cassaforte"; $("hIco").innerHTML = ""; $("bTorna").hidden = true; $("guida").hidden = true; $("dock").hidden = true; document.body.classList.remove("conDock"); renderCassa(); return; }
  if (vista==="K") { $("h1").textContent = "FerroMercato"; $("hIco").innerHTML = ""; $("bTorna").hidden = true; $("guida").hidden = true; $("dock").hidden = true; document.body.classList.remove("conDock"); renderMercato(); return; }
  if (vista==="M" || vista==="W" || vista==="Y") { $("h1").textContent = vista==="M" ? (meseInd ? "Indennità mensili" : "Mese") : vista==="W" ? "Settimana" : (annoInd ? "Indennità anno" : "Anno"); $("hIco").innerHTML = ""; $("bTorna").hidden = true; $("guida").hidden = true; $("dock").hidden = true; document.body.classList.remove("conDock"); if (vista==="M") renderMese(); else if (vista==="W") renderSett(); else renderAnno(); return; }
  $("bTorna").hidden = vista!=="A";
  if (vista==="I") { $("h1").textContent = "Indennità turno"; $("hIco").innerHTML = ""; renderTesta(); $("guida").hidden = true; $("dock").hidden = true; document.body.classList.remove("conDock"); renderInd(); return; }
  $("h1").textContent = vista==="T" ? "Turno" : "Attività"; if (vista==="T" || !S.seq.length) $("hIco").innerHTML = vista==="T" ? LOCO : "";
  renderTesta(); renderGuida(); if (vista==="T") renderTurno(); else renderAtt();
  try { if (vista==="T" && !S.cassa) mpMini(); else $("mpMini").hidden = true; } catch(e) {} // (19/12) mappa piccola dei giri del turno
  if (vista==="T") { // (19/12) FerroMercato: si può mettere un turno non ancora iniziato; nota dello scambio applicato
    const C = !modifica && S && !S.cassa && dataDi(S.data) >= oggi() && S.seq.length && S.seq.every(a=>a.stato==="prog") && nTurno(S.data) === 1 ? mkTurno(S.data) : null; $("bMkT").hidden = !C || !!C.ass;
    const sc = S && !S.cassa && S.scambio, n = $("fmTN"); n.hidden = !sc; if (sc) n.textContent = "Turno avuto con uno scambio FerroMercato" + (sc.con ? " con " + sc.con : "") + ", applicato il " + dataIt(dataDi(sc.il)) + ". Il turno di prima si rimette dalla pagina FerroMercato (icona nella testata del Mese)."; }
}

// modifica come bozza (Cesare 10/12): le modifiche fatte con "Modifica turno" diventano definitive solo con "Salva";
// "Annulla" torna a com'era prima di entrare, "Turno originale" rimette il programmato iniziale (fatte e in corso restano).
let base = null, baseRif = null, sporco = false;
function salvaB(){ if (modifica) { sporco = true; mostraBozza(); } else salva(); } // in modifica resta bozza (solo in memoria)
const finito = () => !!S && S.seq.length > 0 && S.seq.every(a=>a.stato==="fatta");
function chiudiSeFinito(){ // (25/12, Cesare) Termina sull'ultima attività chiude il servizio, riaprirne una lo riapre: niente tasto Fine servizio
  if (finito()) { S.chiuso = true; S.fine_servizio = (S.seq.filter(a=>a.fine).at(-1)||{}).fine || null; } else if (inCorso() >= 0) { S.chiuso = false; S.fine_servizio = null; } }
function salva(auto){ if (!modifica && !S.cassa) chiudiSeFinito(); if (S.chiuso && !S.cassa) baPresto(1500); /* (24/12) servizio chiuso: la copia di nomi e percorsi */ // auto = nessuna modifica tua (turno preso dal programmato, impostazioni cambiate): la data dell'ultima modifica resta quella che è
  if (S.cassa) { caSalvaAperto(); return; } // (23/12) turno in cassaforte: si salva lì, mai nei giorni
  if (!modifica) mpLinFissa(); const now = new Date(), c = inCorso(); if (!S.fuso) S.fuso = DB_FUSO; if (auto !== true) S.aggiornato = now.toISOString(); // (23/12, Cesare) prima di scrivere: sul telefono restava la data del salvataggio precedente
  try { salvaCampi(now, c); } finally { try { localStorage.setItem(KEY(S.data), JSON.stringify(S)); } catch(e) {} dbSicuro(()=>dbEliminati([], [["turno", S.data]])); } // si scrive comunque, anche se un calcolo non riesce
  if (!db) { $("save").textContent = "Salvataggio: solo su questo telefono (archivio non raggiungibile)."; return; }
  if (db.locale) { $("save").textContent = "Salvato sul telefono alle "+hm(new Date())+"."; return; }
  db.collection("servizi").doc(S.data).set(JSON.parse(JSON.stringify(S)))
    .then(()=>{$("save").textContent = "Salvato alle "+hm(new Date())+".";})
    .catch(()=>{$("save").textContent = "Salvataggio non riuscito: riprovo al prossimo cambiamento.";});
}
function salvaCampi(now, c){
  // campi per le skill: attivita (fatte) e cur (in corso, con eta)
  S.attivita = S.seq.filter(a=>a.stato==="fatta").map(a=>({tipo:a.tipo, treno:a.treno, loco:a.loco, da:a.da, a:a.a, inizio:a.inizio, fine:a.fine, fermo:Math.round(a.fermo||0), note:a.note}));
  if (c>=0) { const a = S.seq[c], s = stima(a, now); S.cur = {tipo:a.tipo, treno:a.treno, loco:a.loco, da:a.da, a:a.a, inizio:a.inizio, dur:a.dur, fermo:Math.round(a.fermo||0), eta: s&&s.eta ? s.eta.toISOString() : null, percentuale: s ? s.pct : 0}; } else S.cur = null;
  S.mec = mecDi(); const lm = limiti(); // per le skill: modulo e limiti del giorno
  S.limiti = lm ? {d1:lm.d1, d6:lm.d6, fine_max:lm.fine_max.toISOString(), senza_avviso:lm.senza_avviso.toISOString(), avviso:lm.avviso.toISOString()} : null;
  S.deadline = deadline().map(d=>({treno:d.treno, tipo:d.tipo, stazione:d.stazione, entro:d.entro.toISOString(), dubbio:d.dubbio, effettivo: d.eff ? d.eff.toISOString() : null})); // per le skill
}
const msg = (t, fatto) => { $("msg").textContent = t || ""; $("msg").classList.toggle("fatto", !!fatto); }; // fatto = è andato tutto bene: non in rosso
const oraSu = (base, v) => { const b = base || new Date(), [h,m] = v.split(":"), n = new Date(b); n.setHours(+h,+m,0,0); if (n - b > 12*3600000) n.setDate(n.getDate()-1); if (b - n > 12*3600000) n.setDate(n.getDate()+1); return n; };
const adesso = () => { const d = new Date(); d.setSeconds(0,0); return d; };

const iniziaSel = senza => {
  if (altroInCorso()) return;
  if (senza !== true && mpLinFerma(sel, ok=>iniziaSel(!ok))) return;
  const a = S.seq[sel], c = inCorso(), now = adesso();
  if (c>=0 && c!==sel && !breveOk(S.seq[c], now, "inizia")) return;
  mpLinFissa(true);
  if (c>=0 && c!==sel) { const b = S.seq[c]; if (b.fermoDa) { b.fermo += (now-D(b.fermoDa))/60000; b.fermoDa=null; } b.fine = now.toISOString(); b.stato="fatta"; msg(`Una sola attività alla volta: ${b.tipo}${b.treno?" "+b.treno:""} terminata alle ${hm(now)}.`); } else msg("");
  if (S.seq.slice(0,sel).some(x=>x.stato==="prog") ) { /* quelle saltate restano programmate: si possono togliere dalla vista turno */ }
  a.inizio = now.toISOString(); a.stato = "corso"; S.chiuso = false;
  if (gruppo(a.tipo)==="auto" && !a.dur) a.dur = durDef(a.tipo);
  salva(); renderTutto(); dopoPasso(c>=0 && c!==sel ? S.seq[c].u : null, a.u);
};
$("bGo").addEventListener("click", ()=>iniziaSel());
$("bEnd").addEventListener("click", ()=>{ const a = S.seq[sel], now = adesso(); if (!breveOk(a, now, "termina")) return; mpLinFissa(true); if (a.fermoDa) { a.fermo += (now-D(a.fermoDa))/60000; a.fermoDa=null; }
  a.fine = now.toISOString(); a.stato = "fatta"; const n = S.seq.findIndex((x,i)=>i>sel && x.stato==="prog"); if (n>=0) sel = n; msg(""); salva(); renderTutto(); dopoPasso(a.u, null); });
$("bZero").addEventListener("click", ()=>{ // riporta l'attività a programmata: cancella inizio, fine, soste ed eventi
  const b = $("bZero"); if (b.dataset.ok!=="1") { b.dataset.ok="1"; b.textContent="Azzerare? Tocca ancora"; setTimeout(()=>{ if (b.dataset.ok==="1") { b.dataset.ok=""; b.textContent="Azzera"; } }, 4000); return; }
  const a = S.seq[sel]; Object.assign(a, {inizio:null, fine:null, fermo:0, fermoDa:null, eventi:[], stato:"prog"}); msg(`${a.tipo}${a.treno?" "+a.treno:""} azzerata: torna programmata.`); salva(); renderTutto(); });
$("bStop").addEventListener("click", ()=>{ const a = S.seq[sel];
  if (a.fermoDa) { const m=(new Date()-D(a.fermoDa))/60000; a.fermo += m; a.eventi.push({tipo:"riparto",ora:new Date().toISOString(),min:+m.toFixed(1)}); a.fermoDa=null; }
  else { a.fermoDa = new Date().toISOString(); a.eventi.push({tipo:"fermo",ora:a.fermoDa}); }
  salva(); renderTutto(); });
// solo per i treni: al posto della durata si scrive l'arrivo programmato (la durata si ricava)
function campiTreno(t){ $("wArr").hidden = !t; $("wDur").hidden = t; $("lPi").textContent = t ? "Partenza programmata" : "Inizio programmato"; }
// completamento regolabile: con l'attività in corso si trascina la barra per correggere la percentuale (diventa un evento "pos" manuale)
let regolando = false;
function regolaDa(e){
  const a = S.seq[sel]; if (!a || a.stato!=="corso" || !(+a.dur>0)) return;
  e.preventDefault(); regolando = true; const tr = $("track"); try { tr.setPointerCapture(e.pointerId); } catch(_) {}
  const pctDa = ev => { const r = tr.getBoundingClientRect(); return Math.round(Math.min(100, Math.max(0, (ev.clientX - r.left) / r.width * 100))); };
  let pct = pctDa(e);
  const mostra = () => { $("fill").style.width = pct+"%"; $("knob").style.left = pct+"%"; $("nP").textContent = pct+"%"; const rem = a.dur*(1-pct/100); $("nR").textContent = mins(rem); $("nE").textContent = hm(new Date(Date.now()+rem*60000)); };
  mostra();
  const muovi = ev => { pct = pctDa(ev); mostra(); };
  const fine = () => { tr.removeEventListener("pointermove", muovi); tr.removeEventListener("pointerup", fine); tr.removeEventListener("pointercancel", fine); regolando = false;
    const now = new Date(), ferm = (a.fermo||0) + (a.fermoDa ? (now - D(a.fermoDa))/60000 : 0);
    a.eventi = a.eventi || []; a.eventi.push({tipo:"pos", metodo:"manuale", ora: now.toISOString(), pct, rem: +(a.dur*(1-pct/100)).toFixed(1), fermo: ferm});
    salva(); renderTutto(); };
  tr.addEventListener("pointermove", muovi); tr.addEventListener("pointerup", fine); tr.addEventListener("pointercancel", fine);
}
// (10/12) avanzamento solo automatico dall'orologio: la barra non si trascina più
$("bPrev").addEventListener("click", ()=>{ sel--; msg(""); renderTutto(); });
$("bNext").addEventListener("click", ()=>{ sel++; msg(""); renderTutto(); });
$("bSave").addEventListener("click", ()=>{
  if ($("fI").value && !$("fF").value && altroInCorso()) return; // orario d'inizio senza fine = attività in corso
  { const a = S.seq[sel]; if ($("fI").value && $("fF").value) { const b0 = D(a.inizio) || D(a.p_ini) || (PRG && D(PRG.inizio)) || new Date(), i0 = oraSu(b0, $("fI").value), f0 = oraSu(i0, $("fF").value);
    if (f0 >= i0 && !breveOk(Object.assign({}, a, {tipo:$("fT").value, inizio:i0.toISOString()}), f0, "salva")) return; } }
  const cop0 = baVale(S.seq[sel]) ? S.seq[sel].cop : null, ctl0 = S.seq[sel].ctl, tp0 = S.seq[sel].tipo, is0 = mpRifVal(S.seq[sel].manRif), rf0 = clona({da:S.seq[sel].da, a:S.seq[sel].a, via:S.seq[sel].via, lin:S.seq[sel].lin, aria:S.seq[sel].aria, daRif:S.seq[sel].daRif, aRif:S.seq[sel].aRif, manRif:S.seq[sel].manRif, std:S.seq[sel].std});
  const a = S.seq[sel], g0 = gruppo(a.tipo), fo = (voci().find(x=>x.a===a)||{}).fin; // fine prima della modifica, per l'effetto domino
  if ($("fPr").value) a.presa = $("fPr").value; else delete a.presa;
  a.tipo = $("fT").value; a.treno = $("fN").value.trim(); a.loco = $("fL").value.trim(); const luoPrima = luogoDopo(a); { const d0 = a.da, a0 = a.a; a.da = $("fDa").value.trim(); a.a = $("fA").value.trim(); if (a.da !== d0 || a.a !== a0) { delete a.via; delete a.lin; }
    try { for (const [n, r] of [["da", "daRif"], ["a", "aRif"]]) { const p = (mpImp().poi || []).find(p=>p.nome === a[n]); if (p) a[r] = {id:p.id, lat:p.lat, lon:p.lon}; else delete a[r]; } } catch(e) {} } /* (20/12, Cesare) Da/A su un tuo punto: l'attività lo segue se lo rinomini o lo sposti */
  { const v = $("rIs") && !$("rIs").hidden ? $("fIs").value : "", k = mpTipoK(a.tipo), l = k && mpKTrova(k, v); if (l && a.da === l.da && a.a === l.a) { if (mpRifVal(a.manRif) !== v) { delete a.via; delete a.aria; } a.manRif = mpKRif(l); delete a.std; } else delete a.manRif; } /* (21/12, Cesare) instradamento, camminamento o spostamento scelto */
  { const v = $("rIs") && !$("rIs").hidden ? $("fIs").value : "", tolto = is0 && !v && ![...$("fIs").options].some(o=>o.value === is0); // (24/12, Cesare) turno svolto, luoghi non toccati: nomi e percorso restano quelli della sua copia
    if (cop0 && a.tipo === tp0 && a.da === (rf0.da || "") && a.a === (rf0.a || "") && (v === is0 || tolto)) for (const c in rf0) { if (rf0[c] == null) { if (c !== "da" && c !== "a") delete a[c]; } else a[c] = rf0[c]; }
    if (ctl0) { if (baVale(a)) a.ctl = {...ctl0, ok:1}; else delete a.ctl; } }
  propagaLuogo(sel, luoPrima); /* (22/12, Cesare) l'attività dopo parte da dove finisce questa */
  a.note = $("fNo").value.trim(); /* (21/12) la nota si salva di nuovo: un commento l'aveva inghiottita nella v1.0.220 */
  a.dur = +$("fD").value || 0;
  const base = D(a.inizio) || D(a.p_ini) || (PRG && D(PRG.inizio)) || new Date();
  a.p_ini = $("fPi").value ? oraSu(base, $("fPi").value).toISOString() : null;
  if ((gruppo(a.tipo)==="treno"||gruppo(a.tipo)==="vettura"||gruppo(a.tipo)==="scorta") && a.p_ini && $("fAr").value) { const pi = D(a.p_ini); let ar = oraSu(pi, $("fAr").value); if (ar < pi) ar = new Date(ar.getTime() + 86400000); a.dur = Math.round((ar-pi)/60000); a.p_fine = ar.toISOString(); }
  if ($("fI").value) { a.inizio = oraSu(base, $("fI").value).toISOString(); if (a.stato==="prog") a.stato = "corso"; } else if (a.stato!=="prog" && !$("fI").value) { a.inizio = null; a.fine = null; a.stato = "prog"; }
  if ($("fF").value && a.inizio) { const f = oraSu(D(a.inizio), $("fF").value); if (f < D(a.inizio)) { msg("La fine è prima dell'inizio: correggi l'orario."); return; } a.fine = f.toISOString(); a.stato = "fatta"; }
  else if (!$("fF").value && a.stato==="fatta") { a.fine = null; a.stato = "corso"; }
  let avviso = "";
  if (S.seq.filter(x=>x.stato==="corso").length > 1) { const b = S.seq.find(x=>x!==a && x.stato==="corso"); avviso = `Solo un'attività alla volta può essere in corso: ${b.tipo}${b.treno?" "+b.treno:""} è ancora in corso. Terminala, o scrivi anche l'orario di fine di questa.`; a.stato = "prog"; a.inizio = null; a.fine = null; }
  if (a.stato==="prog" && a.p_ini) { if (a.dur && !((gruppo(a.tipo)==="treno"||gruppo(a.tipo)==="vettura"||gruppo(a.tipo)==="scorta") && $("fAr").value)) a.p_fine = new Date(D(a.p_ini).getTime() + a.dur*M).toISOString(); dominoDopo(a, fo); }
  msg(avviso); salva(); document.activeElement.blur(); renderTutto(); $("save").textContent += avviso ? "" : " Modifiche salvate.";
});
$("fT").addEventListener("change", ()=>{ const g = gruppo($("fT").value); $("rTr").hidden = !(g==="treno"||g==="loco"||g==="vettura"||g==="scorta"); $("fN").parentElement.hidden = !(g==="treno"||g==="vettura"||g==="scorta"); $("fL").parentElement.hidden = g==="vettura"; campiTreno(g==="treno"||g==="vettura"||g==="scorta"); if (!$("fD").value) $("fD").value = durDef($("fT").value); });
document.documentElement.dataset.skin = "banco"; // unico tema: banco di guida (Cesare 8/12; stile Ottocento provato e scartato il 10/12)

function mostraBozza(){ const b = $("bozza"); b.hidden = !modifica; b.textContent = sporco ? "Modifiche non ancora salvate: tocca Salva per renderle definitive, Annulla per scartarle." : "Modifica in corso: niente è definitivo finché non tocchi Salva."; }
const originale = () => S.orig ? JSON.parse(JSON.stringify(S.orig)) : null;
$("bTut").addEventListener("click", ()=>{ tuttoT = !tuttoT; if (tuttoT) segY = scrollY; renderTurno(); if (tuttoT) segui(true); else window.scrollTo(0, segY); });
$("bMod").addEventListener("click", ()=>{ if (!modifica && assT()) return;
  if (!modifica) { msg(""); modifica = true; conOrari = oraIni = null; base = JSON.stringify(S.seq); baseRif = JSON.stringify(S.rif || null); sporco = false; if (!S.orig) S.orig = originale() || JSON.parse(JSON.stringify(S.seq)); }
  else { if (!PRG && !S.rif) { const r = progPiano(S.seq); if (r) S.rif = r; } // turno creato da zero: questo diventa il turno originario
    modifica = false; selCal = null; base = null; sporco = false; S.svuotato = !S.seq.length; /* turno svuotato di proposito: non ricaricare il programmato */ salva(); msg("Modifiche salvate."); }
  renderTutto(); });
$("bAnn").addEventListener("click", ()=>{ if (base) S.seq = JSON.parse(base); if (baseRif !== null) { const r = JSON.parse(baseRif); if (r) S.rif = r; else delete S.rif; baseRif = null; } modifica = false; selCal = null; base = null; sporco = false; msg("Modifiche annullate."); renderTutto(); });
$("bOrig").addEventListener("click", ()=>{ const b = $("bOrig");
  if (b.dataset.ok!=="1") { b.dataset.ok="1"; b.classList.add("ok"); b.textContent = "Ripristinare? Tocca ancora"; setTimeout(()=>{ if (b.dataset.ok==="1") { b.dataset.ok=""; b.classList.remove("ok"); b.textContent = "Turno originale"; } }, 4000); return; }
  b.dataset.ok=""; b.classList.remove("ok"); b.textContent = "Turno originale";
  const o = originale(); if (!o) { msg("Non ho il turno originale per questo giorno."); return; }
  const tenute = S.seq.filter(a=>a.stato!=="prog"), usate = new Set(tenute.map(a=>a.u));
  S.seq = tenute.concat(o.filter(a=>!usate.has(a.u)).map(a=>Object.assign(a, {inizio:null, fine:null, fermo:0, fermoDa:null, eventi:[], stato:"prog"})));
  selCal = null; salvaB(); msg("Rimesso il turno originale: tocca Salva per confermarlo."); renderTutto(); });
$("bTorna").addEventListener("click", ()=>{ if (location.hash === "#analisi") anTorna(); else location.hash = "turno"; });
$("orNo").addEventListener("click", ()=>{ conOrari = false; selCal = null; renderTutto(); });
$("orSi").addEventListener("click", ()=>{ conOrari = true; selCal = null; mettiOrari(); renderTutto(); });

$("bAdd").addEventListener("click", ()=>{ const primo = !S.seq.length; S.seq.push(nuova($("aT").value, S.seq.at(-1), "dopo")); salvaB(); if (primo && modifica && conOrari) mettiOrari(); renderTutto(); }); // in modifica resta bozza: Annulla la toglie davvero
$("bCos").addEventListener("click", ()=>{ if (!modifica) $("bMod").click(); scrollTo(0, 0); });

function carica(d){
  if (meseCache.mese !== d.slice(0,7)) meseCache.mese = null; if ($("dd").value !== dataDi(d)) $("dd").value = dataDi(d);
  modifica = false; base = null; sporco = false; selCal = null; if (annulla && S && S.data !== d) { annulla = null; clearTimeout(tUndo); $("undo").hidden = true; }
  let loc = null; try { loc = JSON.parse(localStorage.getItem(KEY(d))||"null"); } catch(e) {}
  S = loc || vuoto(d); unaSola(); PRG = null; sel = Math.max(0, prossima());
  renderTutto();
  if (!db) return;
  const tok = ++version;
  db.collection("servizi").doc(d).get().then(s=>{
    if (tok!==version) return;
    if (s.exists && s.data().seq) { S = JSON.parse(JSON.stringify(s.data())); if (unaSola()) salva(); sel = Math.max(0, prossima()); renderTutto(); }
    return db.collection("turni").doc(d).get().then(p=>{
      if (tok!==version) return;
      if (p.exists) { PRG = p.data(); if (!S.seq.length && !S.svuotato) { S.seq = (PRG.attivita||[]).map(daProg); sel = 0; salva(true); } }
      if (!S.orig && S.seq.length && !S.seq.some(a=>a.stato!=="prog")) S.orig = JSON.parse(JSON.stringify(S.seq)); // il turno originale: com'era prima di ogni modifica
      renderTutto();
    });
  }).catch(()=>{ msg("Non riesco a leggere l'archivio: uso i dati di questo telefono."); });
}
$("dd").value = oggi();
$("nTur").addEventListener("click", e=>{ const b = e.target.closest("button"); if (!b || !S) return; const k = b.dataset.n === "2" ? id2(S.data) : dataDi(S.data); if (k !== S.data) { selMese = k; msg(""); carica(k); } });
$("dd").addEventListener("change", ()=>{ if ($("dd").value) { msg(""); carica($("dd").value); } });
window.addEventListener("hashchange", ()=>{ msg(""); renderTutto(); });
// (12/12, Cesare) IMPOSTAZIONI: tasto sempre nello stesso posto (a destra delle schede); il pannello dipende dalla scheda aperta.
// Turno: moduli di equipaggio e loro limiti diurni e notturni. Attività e Indennità: in arrivo.
// Le modifiche restano una bozza finché non si preme Salva; salvate sul telefono (localStorage turno.impostazioni) e incluse in Esporta/Importa.
const durOpz = (se, v) => { // durate da 1 h a 16 h ogni 15' (scelta col selettore del telefono, niente tastiera)
  const vv = new Set(); for (let m = 60; m <= 960; m += 15) vv.add(m); if (v) vv.add(v);
  [...vv].sort((a,b)=>a-b).forEach(m=>{ const o = document.createElement("option"); o.value = m; o.textContent = mins(m); se.append(o); }); se.value = v || 480; };
