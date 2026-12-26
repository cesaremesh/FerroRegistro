/* RIDISEGNA DI UN'ATTIVITÀ = NAVIGATORE: partenza e arrivo, percorso più breve subito, tappe se serve. Cambia solo l'attività di quel turno. */
function mpTipoK(t){ return ({"Manovra":"manovre", "Camminamento":"camminamenti", "Spostamento":"spostamenti", "Guida auto":"spostamenti"})[tipoN(t || "")] || null; }
/* (22/12, Cesare) SPOSTAMENTI NEI DUE SENSI: lo stesso elemento salvato al contrario (Da e A scambiati, tappe rovesciate, stessa durata). Nell'attività: manRif {id, inv:true}. */
function mpInv(l){ const o = {...l, da:l.a, a:l.da, via:(l.via || []).slice().reverse(), inv:true}; for (const [p, q] of [["daRif", "aRif"], ["locDa", "locA"]]) { delete o[p]; delete o[q]; if (l[q]) o[p] = l[q]; if (l[p]) o[q] = l[p]; } return o; }
const mpVersi = (k, L) => k === "spostamenti" ? L.flatMap(l=>[l, mpInv(l)]) : L, mpKVal = l => l.id + (l.inv ? "|r" : ""), mpKRif = l => ({id:l.id, ...(l.inv ? {inv:true} : {})}), mpRifVal = r => r && r.id ? mpKVal(r) : "";
const mpKNomeV = (k, l) => mpNomeK(l) + (l.nome && k === "spostamenti" ? " · " + mpNomeAuto(l) : "");
function mpKTrova(k, val){ return val ? mpVersi(k, (mpImp()[k] || []).filter(l=>l && l.id)).find(l=>mpKVal(l) === val) || null : null; }
function mpStdAtt(a){ const k = a && mpTipoK(a.tipo); if (!k || !a.manRif || !a.manRif.id) return null; const l = mpKTrova(k, mpRifVal(a.manRif)); return l ? {kind:k, l} : null; }
function mpStdPunti(l){ const P = [l.da, ...(l.via || []), l.a].map((n, i, A)=>mpRisolvi(n, i === 0 ? l.daRif : i === A.length - 1 ? l.aRif : null)); return P.length >= 2 && P.every(Boolean) ? P : null; }
const mpFirma = D => D.punti.map(s=>s.nome).join(">") + "|" + (D.retta ? 1 : 0);
function mpTrattaVicina(sx, sy){ const cv = $("mpCv"), V = MP.vista, W = cv.clientWidth, H = cv.clientHeight, wx = V.cx + (sx - W/2)/V.s, wy = V.cy - (sy - H/2)/V.s; let b = null, bd = 18/V.s;
  for (const t of MP.tratte || []) { if (!t.pts) continue; for (let i = 2; i < t.pts.length; i += 2) { const ax = t.pts[i-2], ay = t.pts[i-1], dx = t.pts[i] - ax, dy = t.pts[i+1] - ay, l2 = dx*dx + dy*dy, u = l2 ? Math.max(0, Math.min(1, ((wx - ax)*dx + (wy - ay)*dy)/l2)) : 0, d = Math.hypot(ax + u*dx - wx, ay + u*dy - wy); if (d < bd) { bd = d; b = t; } } }
  return b; }
function mpEdSceltaStd(T, kind){ const D = MP.dis, o = mpImp(), L = mpVersi(kind, (o[kind] || []).filter(l=>l && l.id)); if (!L.length) return;
  let V = L; const pr = mpLocPrec(mpSeqDi(D.k), D.idx), s0 = D.punti[0], LO = new Set([pr && pr.loc, pr && s0 && mpLocDiS(s0, o)].filter(Boolean)); if (LO.size) V = L.filter(l=>(kind === "spostamenti" ? LO.has(mpKLoc(l, o)[0]) : mpKLoc(l, o).some(x=>LO.has(x))) || (D.std && mpKVal(l) === mpKVal(D.std))); /* (22/12, Cesare) località dove è finita l'attività precedente */ if (!V.length) return;
  const lb = document.createElement("label"); lb.className = "mpEdSel"; lb.append(kind === "manovre" ? "Instradamento" : kind === "camminamenti" ? "Camminamento" : "Spostamento");
  const se = document.createElement("select"), o0 = document.createElement("option"); o0.value = ""; o0.textContent = "Percorso libero"; se.append(o0);
  for (const l of V) { const op = document.createElement("option"); op.value = mpKVal(l); op.textContent = mpKNomeV(kind, l) + (l.min ? " · " + l.min + " min" : ""); se.append(op); }
  se.value = D.std && mpFirma(D) === D.std.firma && V.some(l=>mpKVal(l) === mpKVal(D.std)) ? mpKVal(D.std) : "";
  se.addEventListener("change", ()=>{ const l = L.find(l=>mpKVal(l) === se.value); if (!l) { D.std = null; mpDisTesto(); return; } const P = mpStdPunti(l); if (!P) { msg("Le località di " + mpNomeK(l) + " non sono sulla mappa caricata."); se.value = ""; return; }
    mpEdPush(); D.punti = P; D.agg = []; D.retta = kind !== "manovre" || !!l.aria; D.std = {kind, ...mpKRif(l), nome:mpNomeK(l), min:l.min}; mpDisCalcola(); D.std.firma = mpFirma(D); mpDisTesto(); mpRidisegna(); });
  lb.append(se); T.append(lb); }
// (20/12, Cesare) SIGLE, SEGNALI BASSI, INSTRADAMENTI DI MANOVRA, CAMMINAMENTI, ESPORTA/IMPORTA dei punti e percorsi (formato in DATI.md).
// Sigla di una località: scelta a mano (turno.mappa.imp.sigle) oppure fatta dal nome (Domodossola II → DO2, Novara Boschetto → NB).
const MP_ROM = {I:1, II:2, III:3, IV:4, V:5, VI:6, VII:7, VIII:8};
function mpSiglaAuto(nome){ let num = ""; const w = String(nome || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\b(FS|SBB|CFF|FFS|RFI)\b/g, "").split(/[\s\-\/.']+/).filter(Boolean);
  const p = w.filter(x=>{ if (MP_ROM[x]) { num = String(MP_ROM[x]); return false; } if (/^\d+$/.test(x)) { num = x; return false; } return !/^(di|del|della|dei|de|la|le|il|lo|d)$/i.test(x); });
  const s = (p.length > 1 ? p.slice(0, 3).map(x=>x[0]).join("") : (p[0] || "X").slice(0, 2)).replace(/[^A-Za-z]/g, "") || "X";
  return s.toUpperCase() + num; }
const mpSigla = (nome, o) => ((o || mpImp()).sigle || {})[nome] || mpSiglaAuto(nome);
function mpSiglaCampo(B, nome){ const i = document.createElement("input"); i.className = "mpSigla"; i.maxLength = 6; i.autocomplete = "off"; i.setAttribute("aria-label", "Sigla di " + nome); i.value = mpSigla(nome, B);
  i.addEventListener("input", ()=>{ const v = i.value.trim().toUpperCase(); if (!B.sigle) B.sigle = {}; if (!v || v === mpSiglaAuto(nome)) delete B.sigle[nome]; else B.sigle[nome] = v; }); return i; }
function mpLocVicina(x, y){ let b = null, bd = Infinity; for (const s of MP.rete.S) { if (s.poi) continue; const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; b = s; } } return b; }
const mpGeo = (x, y) => ({lat:+mpLat(y).toFixed(6), lon:+(x/MP_R*180/Math.PI).toFixed(6)});
function mpRinomina(o, v, n){ if (v === n) return; const r = x => x === v ? n : x; o.pref = (o.pref || []).map(r); if (o.base === v) o.base = n;
  for (const k of ["linee", "manovre", "camminamenti", "spostamenti"]) for (const l of o[k] || []) { l.da = r(l.da); l.a = r(l.a); if (l.via) l.via = l.via.map(r); if (l.vn) l.vn = r(l.vn); } }
function mpRifDi(nome, o){ if (!nome) return null; const p = ((o || mpImp()).poi || []).find(p=>p.nome === nome); if (p) return {id:p.id, lat:p.lat, lon:p.lon};
  const s = MP.rete && MP.rete.S.find(s=>s.nome === nome); return s ? mpGeo(s.x, s.y) : null; }
function mpRisolvi(nome, rif){ if (!MP.rete) return null; const S = MP.rete.S; // prima il punto (id), poi il nome, poi il punto più vicino alle coordinate
  if (rif && rif.id) { const s = S.find(s=>s.pid === rif.id); if (s) return s; if (!(mpImp().poi || []).some(p=>p.id === rif.id) && !S.some(s=>s.nome === nome && !s.poi)) return null; } // punto eliminato: da sistemare
  const s = S.find(s=>s.nome === nome); if (s) return s;
  if (rif && rif.lat != null && rif.lon != null) { const x = mpX(rif.lon), y = mpY(rif.lat); let b = null, bd = 3000; for (const t of S) { const d = Math.hypot(t.x - x, t.y - y); if (d < bd) { bd = d; b = t; } } return b; }
  return null; }
// (20/12, Cesare) punto eliminato: chi lo usa (linee, manovre, camminamenti, spostamenti) resta "da sistemare", in arancione, finché non scegli un altro punto
function mpUsiPunto(s){ const o = mpImp(), n = {linee:0, manovre:0, camminamenti:0, spostamenti:0}, usa = (l, nm, r) => l[nm] === s.nome || (r && s.pid && l[r] && l[r].id === s.pid);
  for (const k in n) for (const l of o[k] || []) if (usa(l, "da", "daRif") || usa(l, "a", "aRif") || (l.via || []).includes(s.nome)) n[k]++;
  const nomi = {linee:["linea", "linee"], manovre:["manovra", "manovre"], camminamenti:["camminamento", "camminamenti"], spostamenti:["spostamento", "spostamenti"]};
  return Object.entries(n).filter(([, v])=>v).map(([k, v])=>v + " " + nomi[k][v === 1 ? 0 : 1]); }
function mpPuntoCe(nome, rif, B){ if (rif && rif.id) return (B.poi || []).some(p=>p.id === rif.id); return !!(MP.tutte && MP.tutte.some(x=>x.nome === nome)); }
function mpDaSistemare(box, l, B){ if (!MP.tutte) return;
  for (const [nn, r, et] of [["da", "daRif", "partenza"], ["a", "aRif", "arrivo"]]) { if (mpPuntoCe(l[nn], l[r], B)) continue;
    const w = document.createElement("div"); w.className = "mpSist"; const p = document.createElement("p"); p.textContent = "Da sistemare: il punto di " + et + " “" + l[nn] + "” non c'è più. Scegli il punto al suo posto."; const i = document.createElement("input"); i.autocomplete = "off"; i.placeholder = "Nuovo punto di " + et; i.setAttribute("aria-label", "Nuovo punto di " + et);
    w.append(p, i); box.append(w); mpSuggSotto(i, w, nm=>{ l[nn] = nm; const g = mpRifDi(nm, B); if (g) l[r] = g; else delete l[r]; disegnaSet(); }, true); box.classList.add("sist"); } }
const MP_KIND = {manovre:{tit:"Instradamenti di manovra", pag:"man", col:"#F28E1C", via:true}, camminamenti:{tit:"Camminamenti", pag:"cam", col:"#8DC63F", via:false}, spostamenti:{tit:"Spostamenti", pag:"spo", col:"#8C8C8C", via:false}};
// (20/12, Cesare) SPOSTAMENTI (auto, traghetto, autozug; la vettura su treno resta un'attività a parte): per ora in linea d'aria, con la durata in minuti e senza km
const MP_MEZZO = {auto:["Automobile", "M3 15v-3.5L5.5 6h13l2.5 5.5V15zM3 11.5h18M6.5 18a1.5 1.5 0 1 0 0.01 0M17.5 18a1.5 1.5 0 1 0 0.01 0"],
  traghetto:["Traghetto", "M3 13h18l-2.5 5h-13zM7 13V9h9v4M10 9V6h3M2 21c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5"],
  autozug:["Autozug", "M7 12V9.5L8.5 7h7L17 9.5V12zM2 15h20M4 15v-3h16v3M6 18a1.5 1.5 0 1 0 0.01 0M18 18a1.5 1.5 0 1 0 0.01 0"]};
const mpMezzoSvg = m => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (MP_MEZZO[m] || MP_MEZZO.auto)[1] + '"/></svg>';
const mpKAperte = new Set();
