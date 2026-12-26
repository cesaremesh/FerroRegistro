// ===== (22/12, Cesare) MESSAGGIO WHATSAPP PER I TRENI: solo attività Treno, partenza e arrivo. Sempre a mano; se lo attivi nelle impostazioni il messaggio si apre da solo a ogni partenza e arrivo, ma l'invio lo confermi tu in WhatsApp. =====
// turno.messaggi: {auto, nome, contatti:[{id, nome, num:"+39..."}], ultimo}. Contatti e nome stanno solo sul telefono, mai nel codice.
const WA_KEY = "turno.messaggi", WA_BASE = () => ({auto:false, nome:"", contatti:[]});
const waImp = () => { try { const v = Object.assign(WA_BASE(), JSON.parse(localStorage.getItem(WA_KEY)||"null")||{}); if (!Array.isArray(v.contatti)) v.contatti = []; return v; } catch(e) { return WA_BASE(); } };
const waSalvaImp = v => { let fine = null; dbSicuro(()=>{ const q = fdLeggi(WA_KEY) || {}, r = dbElenco("contatto", v.contatti, q.contatti), g = x => dbFirma({auto:!!x.auto, nome:x.nome}); if (g(q) !== g(v)) v.aggiornato = dbOra(); else if (q.aggiornato) v.aggiornato = q.aggiornato; fine = () => dbEliminati(r.tolti, r.qui); });
  try { localStorage.setItem(WA_KEY, JSON.stringify(v)); if (fine) dbSicuro(fine); return true; } catch(e) { return false; } };
// numero con prefisso internazionale; i cellulari italiani (3...) prendono +39 da soli
function waNum(v){ const s = String(v || "").replace(/[^\d+]/g, ""), d = s[0] === "+" ? s.slice(1) : s.startsWith("00") ? s.slice(2) : /^3\d{8,9}$/.test(s) ? "39" + s : ""; return /^[1-9]\d{7,14}$/.test(d) ? "+" + d : null; }
const waTreno = a => !!a && tipoN(a.tipo) === "Treno";
function waTesto(a, ev){ const pa = ev === "partenza", eff = D(pa ? a.inizio : a.fine), pr = pa ? D(a.p_ini) : fineProg(a), luogo = pa ? a.da : a.a, R = [(pa ? "Partenza" : "Arrivo") + " treno" + (a.treno ? " " + a.treno : "")];
  let o = eff ? "alle " + hm(eff) : ""; if (eff && pr && Math.abs(eff - pr) < 12*3600000) { const d = Math.floor(eff/M) - Math.floor(pr/M); o += " (programmata " + hm(pr) + ", " + (d ? (d > 0 ? "+" : "-") + Math.abs(d) + " min" : "in orario") + ")"; if (!pa) o = o.replace("programmata", "programmato"); }
  R.push([luogo, o].filter(Boolean).join(" ")); const nm = waImp().nome || mkNome(); if (nm) R.push("Macchinista: " + nm); return R.filter(Boolean).join("\n"); }
let waB = null, waCoda = [];
function waApri(a, ev){ if (!waTreno(a)) return; waB = {a, ev}; waDisegna(); apriDlg($("dWa")); }
function waDisegna(){ const B = waB, C = $("dWaC"), W = waImp(); C.textContent = ""; const el = (t, o) => Object.assign(document.createElement(t), o || {});
  const ev = el("div", {className:"waEv"}); for (const [k, t] of [["partenza", "Partenza"], ["arrivo", "Arrivo"]]) { const b = el("button", {type:"button", className:"sm" + (B.ev === k ? " on" : ""), textContent:t, disabled:!(k === "partenza" ? B.a.inizio : B.a.fine)}); b.setAttribute("aria-pressed", String(B.ev === k)); b.addEventListener("click", ()=>{ if (B.ev === k) return; B.ev = k; waDisegna(); }); ev.append(b); } C.append(ev);
  const ls = el("label", {htmlFor:"waD", textContent:"A chi"}), se = el("select", {id:"waD"}); for (const c of W.contatti) se.append(el("option", {value:c.id, textContent:c.nome + " · " + c.num})); se.append(el("option", {value:"", textContent:"Scelgo la chat in WhatsApp"})); se.value = W.contatti.some(c=>c.id === W.ultimo) ? W.ultimo : W.contatti.length ? W.contatti[0].id : ""; C.append(ls, se);
  if (!W.contatti.length) { const p = el("p", {className:"iNota", textContent:"Nessun contatto salvato. "}), b = el("button", {type:"button", className:"lk", textContent:"Aggiungi un contatto"}); b.addEventListener("click", ()=>{ waCoda = []; $("dWa").close(); apriSet("wa"); }); p.append(b); C.append(p); }
  const ta = el("textarea", {id:"waT", value:waTesto(B.a, B.ev)}); C.append(el("label", {htmlFor:"waT", textContent:"Messaggio, puoi cambiarlo"}), ta);
  C.append(el("p", {className:"iNota", textContent:frSim ? "Sei in simulazione: puoi provare il messaggio, ma WhatsApp non si apre." : "Si apre WhatsApp col messaggio già scritto: parte solo quando premi Invia lì."})); $("bWaOk").disabled = !!frSim; }
$("bWaX").addEventListener("click", ()=>$("dWa").close());
$("bWaOk").addEventListener("click", ()=>{ if (frSim || !waB) return; const W = waImp(), c = W.contatti.find(c=>c.id === $("waD").value), t = $("waT").value.trim(); if (!t) return;
  if (c && W.ultimo !== c.id) { W.ultimo = c.id; waSalvaImp(W); }
  const l = document.createElement("a"); l.href = "https://wa.me/" + (c ? c.num.replace(/\D/g, "") : "") + "?text=" + encodeURIComponent(t); l.target = "_blank"; l.rel = "noopener"; document.body.append(l); l.click(); l.remove(); $("dWa").close(); });
$("dWa").addEventListener("close", ()=>{ waB = null; const n = waCoda.shift(); if (n) setTimeout(()=>waApri(...n), 0); });
// avviso automatico (spento di base): arrivo del treno finito, poi partenza di quello iniziato. Un treno interrotto o ripreso non è un arrivo né una partenza.
function waAuto(fu, nu){ if (!waImp().auto || !S || !S.seq) return; const f = S.seq.find(a=>a.u === fu), n = S.seq.find(a=>a.u === nu), Q = [];
  if (waTreno(f) && f.stato === "fatta" && !/(^|· )interrotta$/.test(f.note || "")) Q.push([f, "arrivo"]); if (waTreno(n) && n.stato === "corso" && n.note !== "ripresa") Q.push([n, "partenza"]);
  if (!Q.length || document.querySelector("dialog[open]")) return; waCoda = Q.slice(1); waApri(...Q[0]); }
// tasto nel pannello del Turno: la partenza del treno in corso, oppure l'arrivo dell'ultimo treno finito (entro 2 ore)
function waAdesso(){ if (!S || !S.seq) return null; const c = inCorso(); if (c >= 0 && waTreno(S.seq[c])) return [S.seq[c], "partenza"];
  for (let i = (c >= 0 ? c : S.seq.length) - 1; i >= 0; i--) { const a = S.seq[i]; if (a.stato !== "fatta" || !waTreno(a)) continue; const e = new Date() - D(a.fine); return e >= 0 && e < 2*3600000 ? [a, "arrivo"] : null; } return null; }
function waTasto(){ const b = $("bWa"), x = waAdesso(); b.hidden = !x; if (x) b.lastChild.textContent = "WhatsApp: " + x[1] + (x[0].treno ? " " + x[0].treno : " treno"); }
$("bWa").addEventListener("click", ()=>{ const x = waAdesso(); if (x) waApri(...x); });
$("bWaA").addEventListener("click", ()=>{ const a = S && S.seq && S.seq[sel]; if (waTreno(a) && a.inizio) waApri(a, a.fine ? "arrivo" : "partenza"); });
let bozzaWa = null;
function setWa(C){ const B = bozzaWa, n = document.createElement("p"); n.className = "iNota"; n.textContent = "Per avvisare della partenza e dell'arrivo di un treno: solo per le attività Treno, dal tasto WhatsApp nel Turno o nell'attività. Il messaggio è già scritto e puoi cambiarlo; parte solo quando premi Invia in WhatsApp. Contatti e nome restano sul telefono."; C.append(n);
  const box = document.createElement("div"); box.className = "sI"; const r = document.createElement("div"); r.className = "r tx"; const l = document.createElement("label"); l.htmlFor = "sWa_auto"; l.textContent = "Avviso automatico"; const sm = document.createElement("small"); sm.textContent = "Attivo: a ogni partenza e arrivo di un treno il messaggio si apre da solo, da confermare. Spento: lo apri tu col tasto"; l.append(sm);
  const se = document.createElement("select"); se.id = "sWa_auto"; for (const [v, t] of [["", "Spento"], ["1", "Attivo"]]) { const o = document.createElement("option"); o.value = v; o.textContent = t; se.append(o); } se.value = B.auto ? "1" : ""; se.addEventListener("change", ()=>{ B.auto = !!se.value; }); r.append(l, se); box.append(r); C.append(box);
  const h = document.createElement("h3"); h.className = "yH"; h.textContent = "Contatti"; C.append(h);
  if (!B.contatti.length) { const p = document.createElement("p"); p.className = "hint"; p.textContent = "Nessun contatto: aggiungi per esempio la Sala Operativa."; C.append(p); }
  B.contatti.forEach((c, i)=>{ const w = document.createElement("div"); w.className = "waC"; const a = document.createElement("input"), t = document.createElement("input"), x = document.createElement("button"); a.type = "text"; a.maxLength = 40; a.placeholder = "Nome"; a.value = c.nome || ""; a.autocomplete = "off"; a.setAttribute("aria-label", "Nome del contatto " + (i + 1)); a.addEventListener("input", ()=>{ c.nome = a.value; });
    t.type = "tel"; t.maxLength = 24; t.placeholder = "Numero, es. +39 333 1234567"; t.value = c.num || ""; t.autocomplete = "off"; t.setAttribute("aria-label", "Numero del contatto " + (i + 1)); t.addEventListener("input", ()=>{ c.num = t.value; });
    x.type = "button"; x.className = "sm"; x.setAttribute("aria-label", "Togli " + (c.nome || "il contatto")); x.append(icona("x")); x.addEventListener("click", ()=>{ B.contatti.splice(i, 1); disegnaSet(); }); w.append(a, x, t); C.append(w); });
  const az = document.createElement("div"); az.className = "btns"; const b = document.createElement("button"); b.type = "button"; b.className = "sm"; b.textContent = "Aggiungi contatto"; b.addEventListener("click", ()=>{ B.contatti.push({id:fdId("w"), nome:"", num:""}); setErr = ""; disegnaSet(); const v = $("dSetC").querySelectorAll(".waC input[type=text]"); v[v.length - 1].focus(); }); az.append(b); C.append(az);
  const p2 = document.createElement("p"); p2.className = "iNota"; p2.append("Il nome del macchinista nel messaggio si scrive nel "); const lk = document.createElement("button"); lk.type = "button"; lk.className = "lk"; lk.textContent = "Profilo"; lk.addEventListener("click", ()=>vaiSet("n:profilo")); p2.append(lk, "."); C.append(p2); }
function waLeggiBozza(){ const L = []; for (const c of bozzaWa.contatti) { const nome = String(c.nome || "").trim(), raw = String(c.num || "").trim(); if (!nome && !raw) continue; const num = waNum(raw); if (!num) return "Numero non valido" + (nome ? " per " + nome : "") + ": scrivilo col prefisso internazionale, per esempio +39 o +41."; L.push({...c, nome:nome || num, num}); }
  bozzaWa.contatti = L; bozzaWa.nome = String(bozzaWa.nome || "").trim(); return ""; }

// ===== (19/12, Cesare) NOTIFICHE NUOVE (solo nell'app Android: le programma nativo.js con questi calcoli) =====
// 1) promemoria inizio turno, anticipo regolabile; 3) turno rimasto aperto: fine programmata + 2 h se non chiuso; 8) promemoria mensile della copia di sicurezza.
const NOT_KEY = "turno.notifiche", NOT_BASE = () => ({inizio:true, anticipo:60, aperto:true, copia:true});
const notImp = () => { try { return Object.assign(NOT_BASE(), JSON.parse(localStorage.getItem(NOT_KEY)||"null")||{}); } catch(e) { return NOT_BASE(); } };
window.frAvvisiExtra = () => { const N = notImp(), out = [], ora = new Date(), td = oggi(), iniziato = s => !!(s && s.seq && s.seq.some(a=>a.stato !== "prog"));
  if (N.inizio) for (let i = 0; i <= 7; i++) { const k = kPiu(td, i); for (const id of [k, id2(k)]) { const b = bloccoDi(id); if (!b || b.ass) continue; const {s} = giornoDati(id); if (iniziato(s)) continue;
    const q = new Date(b.pIni.getTime() - N.anticipo*M); if (q > ora) out.push({quando:q, titolo:"Turno alle " + hm(b.pIni), testo:giornoIt(id) + (b.codice ? " · " + b.codice : "") + ": inizia tra " + mins(N.anticipo) + ".", k:id}); } }
  if (N.aperto) for (const k of [kPiu(td, -1), td]) for (const id of [k, id2(k)]) { const b = bloccoDi(id); if (!b || b.ass) continue; const {s} = giornoDati(id); if (!iniziato(s) || concT(s)) continue;
    const q = new Date(b.pFin.getTime() + 2*3600000); if (q > ora) out.push({quando:q, titolo:"Turno ancora aperto", testo:"Il turno di " + giornoIt(id) + " doveva finire alle " + hm(b.pFin) + ": se hai finito, chiudilo con Termina.", k:id}); }
  try { out.push(...pvNotifica()); } catch(e) {}
  if (N.copia) { let u = null; try { u = localStorage.getItem("turno.ultimaCopia") || localStorage.getItem("turno.copiaDa"); if (!u) { u = new Date().toISOString(); localStorage.setItem("turno.copiaDa", u); } } catch(e) {}
    const q = new Date(u || Date.now()); q.setDate(q.getDate() + 30); q.setHours(10, 0, 0, 0); if (q <= ora) { q.setTime(ora.getTime()); if (q.getHours() >= 10) q.setDate(q.getDate() + 1); q.setHours(10, 0, 0, 0); }
    out.push({quando:q, titolo:"Copia di sicurezza", testo:"È passato un mese dall'ultima copia: tocca per esportare tutti i dati e conservarli fuori dal telefono.", azione:"copia"}); }
  return out; };
window.frApri = k => { if (!k) return; vaiTurno(k); };
window.frEsportaTutto = () => esportaTutto();

carica($("dd").value);
