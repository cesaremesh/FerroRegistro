// --- PDF (A4, Helvetica) ---
function pdfT(t){ return String(t==null ? "" : t).replace(/→/g,"->").replace(/[–—]/g,"-").replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/€/g,"\x80").replace(/·/g,"\xb7").replace(/[^\x00-\xff]/g,"?").replace(/[\\()]/g,"\\$&"); }
const rgb = c => { const m = /^#?([0-9a-f]{6})$/i.exec(c||""); const v = m ? parseInt(m[1],16) : 0x999999; return [(v>>16)/255, (v>>8&255)/255, (v&255)/255].map(x=>x.toFixed(3)).join(" "); };
// (25/12, Cesare) verso dell'estratto del turno: "v" verticale (di base) o "o" orizzontale; si cambia col tasto nel foglio e vale anche per Condividi ed Esporta
let pdfVerso = (()=>{ try { return localStorage.getItem("turno.pdfVerso") === "o" ? "o" : "v"; } catch(e) { return "v"; } })();
const pdfMisure = () => pdfVerso === "v" ? [595.28, 841.89] : [841.89, 595.28];
function creaPdf(pagine){ // pagine: contenuti (testo latin1) già pronti
  const [W, H] = pdfMisure(), o = [];
  o[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  o[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  o[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
  const kids = []; let n = 5;
  pagine.forEach(c=>{ const pg = n++, ct = n++; kids.push(pg + " 0 R");
    o[pg] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${ct} 0 R >>`;
    o[ct] = `<< /Length ${c.length} >>\nstream\n${c}\nendstream`; });
  o[2] = `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${kids.length} >>`;
  let s = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n"; const off = [];
  for (let i = 1; i < n; i++) { off[i] = s.length; s += `${i} 0 obj\n${o[i]}\nendobj\n`; }
  const x = s.length;
  s += `xref\n0 ${n}\n0000000000 65535 f \n` + off.slice(1).map(v=>String(v).padStart(10,"0") + " 00000 n \n").join("") + `trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b;
}
// (25/12, Cesare) DETTAGLI: gli stessi fogli del PDF disegnati nell'app (su Android la WebView non apre i PDF). Legge solo i comandi scritti da pagineTurno.
function disegnaFoglio(p, gira){ // gira = coricato, per il telefono tenuto in verticale
  const k = 3, cv = document.createElement("canvas"), x = cv.getContext("2d"), [W, H] = pdfMisure(), RGB = (r, g, b) => "rgb(" + [r, g, b].map(v=>Math.round(v*255)).join(",") + ")"; cv.width = (gira ? H : W)*k; cv.height = (gira ? W : H)*k;
  x.scale(k, k); if (gira) { x.translate(H, 0); x.rotate(Math.PI/2); } x.fillStyle = "#ffffff"; x.fillRect(0, 0, W + 1, H + 1); const Y = v => H - v, n = "(-?[\\d.]+) ";
  const re = new RegExp("BT /F(\\d) " + n + "Tf " + n + n + n + "rg (0 1 -1 0 )?" + n + n + "T[dm] \\(((?:\\\\[\\s\\S]|[^\\\\)])*)\\) Tj ET|" + n + n + n + "rg " + n + n + n + n + "re f|" + n + n + n + "RG " + n + "w " + n + n + "m " + n + n + "l S", "g");
  for (const m of p.matchAll(re)) {
    if (m[1]) { x.save(); x.translate(+m[7], Y(+m[8])); if (m[6]) x.rotate(-Math.PI/2); x.fillStyle = RGB(m[3], m[4], m[5]); x.font = (m[1] === "2" ? "700 " : "400 ") + m[2] + "px Helvetica, Arial, sans-serif"; x.fillText(m[9].replace(/\\([\s\S])/g, "$1").replace(/\x80/g, "€"), 0, 0); x.restore(); }
    else if (m[10]) { x.fillStyle = RGB(m[10], m[11], m[12]); x.fillRect(+m[13], Y(+m[14] + +m[16]), +m[15], +m[16]); }
    else { x.strokeStyle = RGB(m[17], m[18], m[19]); x.lineWidth = +m[20]; x.beginPath(); x.moveTo(+m[21], Y(+m[22])); x.lineTo(+m[23], Y(+m[24])); x.stroke(); } }
  return cv; }
const detGira = () => pdfVerso === "o" && innerHeight > innerWidth; // foglio orizzontale col telefono in verticale: coricato
function apriDettagli(){ const F = $("detF"); F.textContent = ""; F.classList.remove("gr"); $("dDetT").textContent = finito() ? "Riepilogo turno" : "Dettagli turno"; const gira = detGira(), vt = pdfVerso === "v", bv = $("bDetV"); F._g = gira;
  bv.setAttribute("aria-label", vt ? "Passa al foglio orizzontale" : "Passa al foglio verticale"); bv.title = bv.getAttribute("aria-label"); bv.classList.toggle("vt", vt); $("detN").textContent = gira ? "Gira il telefono per leggerlo dritto. Tocca il foglio per ingrandirlo." : "Tocca il foglio per ingrandirlo.";
  pagineTurno().forEach((p, i, P)=>{ const cv = disegnaFoglio(p, gira); cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Estratto del turno, foglio " + (i + 1) + " di " + P.length); F.append(cv); });
  apriDlg($("dDet")); $("dDet").scrollTop = 0; }
window.addEventListener("resize", ()=>{ if ($("dDet").open && $("detF")._g !== detGira()) apriDettagli(); }); // telefono girato
$("bDet").addEventListener("click", apriDettagli); $("bRiep").addEventListener("click", apriDettagli); $("bDetX").addEventListener("click", ()=>$("dDet").close());
$("bDetV").addEventListener("click", ()=>{ pdfVerso = pdfVerso === "v" ? "o" : "v"; try { localStorage.setItem("turno.pdfVerso", pdfVerso); } catch(e) {} apriDettagli(); });
$("bDetC").addEventListener("click", ()=>{ if (frSim) $("dDet").close(); condividi("turno_" + S.data.replace("~", "_") + ".pdf", new Blob([pdfTurno()], {type:"application/pdf"}), "application/pdf"); });
$("detF").addEventListener("click", e=>{ const cv = e.target.closest("canvas"), F = $("detF"), D0 = $("dDet"); if (!cv) return; const r = cv.getBoundingClientRect(), fx = (e.clientX - r.left)/r.width, fy = (e.clientY - r.top)/r.height; F.classList.toggle("gr"); // ingrandisce attorno al punto toccato
  const q = cv.getBoundingClientRect(); F.scrollLeft += q.left + fx*q.width - innerWidth/2; D0.scrollTop += q.top + fy*q.height - innerHeight/2; });
const pdfTurno = () => creaPdf(pagineTurno());
function pagineTurno(){ // turno mai iniziato: estratto senza orari effettivi
  const mai = S.seq.length > 0 && S.seq.every(a=>a.stato==="prog");
  const vt = pdfVerso === "v", [W, H] = pdfMisure(), X0 = 40, XW = Math.floor(W) - 2*X0 + (vt ? 0 : 1);
  const f = !vt ? 11 : mai ? 10 : 9, fT = vt ? 8 : 9, K = vt ? {at:20, tr:122, da:160, pi:mai ? 385 : 282, ef:340, du:mai ? 470 : 400, st:442, nDa:mai ? 42 : 24, nNo:100} : {at:26, tr:165, da:220, pi:mai ? 590 : 470, ef:555, du:mai ? 700 : 640, st:693, nDa:mai ? 62 : 44, nNo:130}; // carattere e colonne nei due versi
  const pagine = []; let c = "", y = 0;
  const T = (x, yy, t, sz, bold, col) => { c += `BT /${bold ? "F2" : "F1"} ${sz} Tf ${col ? rgb(col) : "0 0 0"} rg ${x.toFixed(1)} ${yy.toFixed(1)} Td (${pdfT(t)}) Tj ET\n`; };
  const R = (x, yy, w, h, col) => { c += `${rgb(col)} rg ${x.toFixed(1)} ${yy.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f\n`; };
  const Lh = (yy, col) => { c += `${rgb(col||"#bbbbbb")} RG 0.5 w ${X0} ${yy.toFixed(1)} m ${X0+XW} ${yy.toFixed(1)} l S\n`; };
  const taglia = (t, n) => { t = String(t||""); return t.length > n ? t.slice(0, n-1) + "." : t; };
  const nuovaPag = () => { if (c) pagine.push(c); c = ""; y = H - 36; };
  const Q = riepilogo(), RW = righeTurno();
  nuovaPag();
  T(X0, y - 4, "Turno del " + dataIt(S.data), 18, true); T(X0 + XW - 66, y - 2, "FerroRegistro", 10, false, "#777777"); y -= 26;
  const testa = ["Equipaggio " + Q.mec, Q.RF ? "Programmato " + hm(D(Q.RF.inizio)) + "-" + hm(D(Q.RF.fine)) : "Programmato non caricato", Q.LM ? "Fine max " + hm(Q.LM.fine_max) : "", Q.fp && !mai && (concluso() || !Q.RF || hm(Q.fp) !== hm(D(Q.RF.fine))) ? (concluso() ? "Fine servizio " : "Fine prevista ") + hm(Q.fp) : ""].filter(Boolean); // (Cesare 13/12) fine prevista uguale alla fine programmata = doppione, non si scrive
  T(X0, y, testa.join("   \xb7   "), vt ? 10 : 12); y -= 15;
  if (concluso()) { T(X0, y, "Servizio chiuso", 11, true, "#1d7f45"); y -= 13; }
  // (13/12 sera, Cesare) TIMELINE su scala oraria. Dall'alto: orari verticali (inizio/fine servizio rossi, partenza/arrivo treni neri),
  // barra delle attività col numero della riga dell'elenco, banda grigia = turno programmato, scala delle ore (tacche ogni 15') sotto.
  const TL = RW.map(r=>{ const i = r.ei || r.pi; if (!i) return null; let f = r.ei ? (r.ef || new Date(i.getTime() + Math.max(1, r.dm||0)*M)) : (r.pf || new Date(i.getTime() + Math.max(1, r.dm||0)*M));
    if (f <= i) f = new Date(i.getTime() + M); return {r, i, f}; }).filter(Boolean);
  if (TL.length) {
    const pI = Q.RF ? D(Q.RF.inizio) : null, pF = Q.RF ? D(Q.RF.fine) : null, haP = pI && pF && pF > pI;
    const ts = TL.map(z=>z.i.getTime()).concat(TL.map(z=>z.f.getTime()), haP ? [pI.getTime(), pF.getTime()] : []);
    const q15 = 15*M, tA = new Date(Math.floor(Math.min(...ts)/q15)*q15), tB = new Date(Math.ceil(Math.max(...ts)/q15)*q15);
    const sp = Math.max(q15, tB - tA), xt = t => X0 + XW * (t - tA) / sp, L = (x1, y1, x2, y2, col, w) => { c += `${rgb(col)} RG ${w||0.5} w ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S\n`; };
    const TR = (x, yy, t, sz, bold, col) => { c += `BT /${bold ? "F2" : "F1"} ${sz} Tf ${col ? rgb(col) : "0 0 0"} rg 0 1 -1 0 ${x.toFixed(1)} ${yy.toFixed(1)} Tm (${pdfT(t)}) Tj ET\n`; }; // testo verticale, dal basso in alto
    const yL = y - 30, hB = 20, yB = yL - 5 - hB; // scritte verticali da yL in su, barra da yB a yB + hB
    // orari sopra: inizio/fine servizio (rossi) e partenza/arrivo di ogni treno (neri)
    const OR = [{t:new Date(Math.min(...TL.map(z=>z.i.getTime()))), k:"s"}, {t:new Date(Math.max(...TL.map(z=>z.f.getTime()))), k:"s"}];
    TL.forEach(({r, i, f})=>{ if (["treno","scorta"].includes(gruppo(r.a.tipo))) OR.push({t:i, k:"p"}, {t:f, k:"a"}); });
    const visti = new Set(), lab = OR.filter(o=>{ const kk = hm(o.t); if (visti.has(kk)) return false; visti.add(kk); return true; }).sort((u, v)=>u.t - v.t); // servizio prima: vince sui doppioni
    let px = -99; lab.forEach(o=>{ const x = xt(o.t), xx = Math.max(x, px + 10); px = xx; const col = o.k === "s" ? "#c0281c" : "#222222";
      L(x, yB + hB, x, yB + hB + 3, col, 0.7); if (Math.abs(xx - x) > 0.5) L(x, yB + hB + 3, xx - 1, yL, "#aaaaaa", 0.3);
      TR(xx + 3, yL + 1, hm(o.t), fT, true, col); });
    TL.forEach(({r, i, f})=>{ const x1 = xt(i), w = Math.max(0.8, xt(f) - x1); R(x1, yB, w, hB, r.col);
      const nt = String(r.n), lw = nt.length * fT * .56; if (w >= lw + 2) T(x1 + (w - lw)/2, yB + 7, nt, fT, true, ["#D9D9D9","#F3E3A1","#B9B9B9","#8FB8E0"].includes(r.col.toUpperCase()) ? "#222222" : "#ffffff"); });
    // banda grigia sottile: durata del turno programmato
    const yG = yB - 6; if (haP) R(xt(pI), yG, Math.max(0.8, xt(pF) - xt(pI)), 4, "#b5b5b5");
    // scala delle ore sotto
    const yS = yG - 2; L(X0, yS, X0 + XW, yS, "#999999", 0.4);
    for (let t = tA.getTime(); t <= tB.getTime(); t += q15) { const x = xt(t), ora = new Date(t).getMinutes() === 0;
      L(x, yS, x, yS - (ora ? 7 : 4), ora ? "#555555" : "#999999", ora ? 0.7 : 0.4);
      if (ora) T(x - fT*1.25, yS - 17, hm(new Date(t)), fT, false, "#444444"); }
    // numeri delle attività troppo strette per la barra: sotto la scala, sfalsati su due righe, con un filo fino alla barra
    let liv = 0, ultX = -99, stretti = 0; TL.forEach(({r, i, f})=>{ const x1 = xt(i), w = xt(f) - x1, nt = String(r.n), lw = nt.length * fT * .56; if (w >= lw + 2) return;
      const xc = x1 + w/2; liv = xc - ultX < 12 ? (liv + 1) % 2 : 0; ultX = xc; stretti = 18; const yn = yS - 28 - liv*9;
      L(xc, yB, xc, yn + 8, "#cccccc", 0.3); T(xc - lw/2, yn, nt, 8.5, true, "#333333"); });
    T(X0, yS - 30 - stretti, "Rosso: inizio e fine servizio. Nero: partenza e arrivo dei treni." + (haP ? " Banda grigia: turno programmato." : "") + " I numeri rimandano all'elenco.", vt ? 7.5 : 8.5, false, "#777777");
    y = yS - 48 - stretti;
  } else y -= 6;
  // tabella
  const C = [[X0,"N"],[X0+K.at,"Attività"],[X0+K.tr,"Treno"],[X0+K.da,"Da -> A"],[X0+K.pi, mai ? "Orario" : "Prog."]].concat(mai ? [] : [[X0+K.ef,"Effettivo"]], [[X0+K.du,"Durata"]], mai ? [] : [[X0+K.st,"Stato"]]);
  const intest = () => { C.forEach(([xx,t])=>T(xx, y, t, f - .5, true, "#555555")); y -= 6; Lh(y, "#888888"); y -= 14; };
  intest();
  RW.forEach(r=>{
    const due = vt && r.da && r.al && r.da !== r.al && (r.da + " -> " + r.al).length > K.nDa, st = (vt || RW.length > 10 ? 13 : 16) + (due ? 11 : 0), alta = r.note ? st + 12 : st; // due = partenza e arrivo su due righe, se in una non ci stanno
    if (y - alta < 40) { nuovaPag(); intest(); }
    R(X0 + K.at - 7, y - 3, 3, 13, r.col);
    T(X0, y, r.n, f); T(X0+K.at, y, taglia(r.tipo, 21), f, true); T(X0+K.tr, y, taglia(r.treno, 8), f);
    if (due) { T(X0+K.da, y, taglia(r.da, K.nDa), f); T(X0+K.da, y - 11, taglia("-> " + r.al, K.nDa), f); }
    else T(X0+K.da, y, taglia(r.da && r.al && r.da !== r.al ? r.da + " -> " + r.al : r.da || r.al, K.nDa), f);
    T(X0+K.pi, y, r.pi ? hm(r.pi) + "-" + (r.pf ? hm(r.pf) : "?") : "fuori progr.", f, false, r.pi ? null : "#888888");
    if (!mai) T(X0+K.ef, y, r.ei ? hm(r.ei) + "-" + (r.ef ? hm(r.ef) : "...") : "", f);
    T(X0+K.du, y, r.dm || r.eff ? mins(r.dm) : "", f); if (!mai) T(X0+K.st, y, r.stato, f, false, r.stato==="fatta" ? "#1d7f45" : r.stato==="in corso" ? "#9a7400" : "#666666");
    if (r.note) { T(X0+K.at, y - (due ? 23 : 12), taglia("Note: " + r.note, K.nNo), f - 1.5, false, "#666666"); }
    y -= alta - 4; Lh(y + 1, "#dddddd"); y -= 9;
  });
  if (!RW.length) { T(X0, y, "Nessuna attività in questo giorno.", 12, false, "#666666"); y -= 14; }
  // riepilogo
  if (y < (vt ? 190 : 144)) nuovaPag(); y -= 6; T(X0, y, "Riepilogo", 13, true); y -= 17; // in orizzontale su due colonne
  const ri = [["Lavoro effettivo", Q.lav != null ? hm(Q.eI) + "-" + hm(Q.eF) + " (" + oreMin(Q.lav) + " h)" : "turno non ancora svolto"],
              ["Condotta (treni e accessorie)", oreMin(Q.cond) + " h"],
              ["Straordinario oltre il programmato", Q.ind && Q.ind.strM ? oreMin(Q.ind.strM) + " h" : "nessuno"],
              ["Ore notturne", Q.ind && Q.ind.notM ? oreMin(Q.ind.notM) + " h" : "nessuna"],
              ["Trattamento fuori sede", Q.ind ? FS[Q.ind.fs] : "-"],
              ["Indennità stimate", Q.ind ? eur(Q.ind.tot) + " (più ticket " + eur(Q.ind.ticket) + ")" : "-"]];
  if (mai) { const i = Q.RF && D(Q.RF.inizio), f = Q.RF && D(Q.RF.fine); ri[0] = ["Lavoro programmato", i && f ? hm(i) + "-" + hm(f) + " (" + oreMin(Math.round((f - i)/M)) + " h)" : "non caricato"]; ri.splice(2, 1); if (f) Q.fp = f; }
  if (Q.LM) ri.splice(1, 0, ["Fine servizio massima (CCNL 2.7." + conGiorno(S.data, sezDi).fine + ")", hm(Q.LM.fine_max) + (Q.fp ? (Q.fp > Q.LM.fine_max ? "  - SUPERATA" : "  - rispettata") : "")]);
  const mz = vt ? ri.length : Math.ceil(ri.length/2); ri.forEach(([k,v], i)=>{ const xx = X0 + (i < mz ? 0 : 400), yy = y - (i % mz)*16; T(xx, yy, k, 10.5, false, "#444444"); T(xx + 205, yy, v, 10.5, true, /SUPERATA/.test(v) ? "#c0281c" : null); }); y -= mz*16;
  y -= 6; T(X0, y, "Stima con gli importi delle impostazioni indennità (accordo: " + (indsDi(S.data).accordo||"CCNL") + "). Deroghe aziendali ai limiti non considerate.", vt ? 7.5 : 8.5, false, "#888888");
  pagine.push(c);
  pagine.forEach((p,i)=>{ pagine[i] = p + `BT /F1 7.5 Tf 0.5 0.5 0.5 rg ${X0} 24 Td (${pdfT("FerroRegistro \xb7 turno del " + dataIt(S.data) + " \xb7 creato il " + new Date().toLocaleString("it-IT", {dateStyle:"short", timeStyle:"short"}) + (pagine.length > 1 ? " \xb7 pagina " + (i+1) + " di " + pagine.length : ""))}) Tj ET\n`; });
  return pagine;
}
// --- Excel (.xlsx: zip senza compressione con i file XML minimi) ---
const CRCT = (()=>{ const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRCT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zipStore(files){ // [[nome, stringa o Uint8Array]] -> Uint8Array
  const enc = new TextEncoder(), parti = [], centr = []; let off = 0;
  const u16 = v => [v & 255, (v >>> 8) & 255], u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  for (const [nome, d0] of files) { const nb = enc.encode(nome), d = typeof d0 === "string" ? enc.encode(d0) : d0, c = crc32(d);
    const loc = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0x800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(d.length), ...u32(d.length), ...u16(nb.length), ...u16(0)]);
    parti.push(loc, nb, d);
    centr.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(d.length), ...u32(d.length), ...u16(nb.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nb);
    off += loc.length + nb.length + d.length; }
  const cs = centr.reduce((s,x)=>s + x.length, 0), fine = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cs), ...u32(off), ...u16(0)]);
  const tutto = [...parti, ...centr, fine], out = new Uint8Array(tutto.reduce((s,x)=>s + x.length, 0)); let p = 0; tutto.forEach(x=>{ out.set(x, p); p += x.length; }); return out;
}
function xlsxTurno(){
  const Q = riepilogo(), RW = righeTurno(), X = s => String(s==null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  const ser = d => (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()) - Date.UTC(1899, 11, 30)) / 864e5; // data e ora di Excel
  const col = i => String.fromCharCode(65 + i);
  const righe = []; // ogni riga: array di celle {t:"s"|"n"|"d", v, st}
  const s = (v, st) => ({t:"s", v, st}), nn = (v, st) => ({t:"n", v, st}), dd = (v, st) => v ? {t:"d", v, st} : s("", st);
  righe.push([s("Turno del " + dataIt(S.data), 1)]);
  righe.push([s("Equipaggio"), s(Q.mec)]);
  righe.push([s("Programmato"), Q.RF ? dd(D(Q.RF.inizio), 2) : s("non caricato"), Q.RF ? dd(D(Q.RF.fine), 2) : s("")]);
  if (Q.LM) righe.push([s("Fine servizio massima"), dd(Q.LM.fine_max, 2)]);
  if (Q.fp) righe.push([s(concluso() ? "Fine servizio" : "Fine prevista"), dd(Q.fp, 2)]);
  righe.push([]);
  const intest = ["N","Attività","Treno","Locomotiva","Da","A","Inizio programmato","Fine programmata","Inizio effettivo","Fine effettiva","Durata (min)","Fermo (min)","Stato","Note"];
  righe.push(intest.map(t=>s(t, 1))); const rIntest = righe.length;
  RW.forEach(r=>righe.push([nn(r.n), s(r.tipo), s(r.treno), s(r.loco), s(r.da), s(r.al), dd(r.pi, 2), dd(r.pf, 2), dd(r.ei, 2), dd(r.ef, 2), nn(r.dm), nn(r.fermo), s(r.stato), s(r.note)]));
  righe.push([]); righe.push([s("Riepilogo", 1)]);
  righe.push([s("Lavoro effettivo (min)"), Q.lav != null ? nn(Q.lav) : s("non ancora svolto")]);
  righe.push([s("Condotta, treni e accessorie (min)"), nn(Q.cond)]);
  if (Q.ind) { righe.push([s("Straordinario oltre il programmato (min)"), nn(Q.ind.strM)]); righe.push([s("Ore notturne (min)"), nn(Q.ind.notM)]); righe.push([s("Trattamento fuori sede"), s(FS[Q.ind.fs])]);
    righe.push([s("Indennità stimate (€)"), nn(Math.round(Q.ind.tot*100)/100, 3)]); righe.push([s("Ticket (€)"), nn(Q.ind.ticket, 3)]); }
  const cella = (c, i, r) => { const ref = col(i) + r, st = c.st ? ` s="${c.st}"` : "";
    if (c.t === "n") return `<c r="${ref}"${st}><v>${c.v}</v></c>`;
    if (c.t === "d") return `<c r="${ref}" s="2"><v>${ser(c.v)}</v></c>`;
    return c.v === "" ? "" : `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${X(c.v)}</t></is></c>`; };
  const larg = [5,22,9,11,14,14,13,13,13,13,11,10,12,30];
  const foglio = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${rIntest}" topLeftCell="A${rIntest+1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${larg.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>` +
    righe.map((r,k)=>`<row r="${k+1}">${r.map((c,i)=>cella(c, i, k+1)).join("")}</row>`).join("") + `</sheetData></worksheet>`;
  const stili = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm hh:mm"/><numFmt numFmtId="165" formatCode="#,##0.00 &quot;€&quot;"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  return zipStore([
    ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ["_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Turno ${X(S.data)}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", stili],
    ["xl/worksheets/sheet1.xml", foglio]]);
}
function esportaTutto(){
  const out = {app:"dashboard-attivita", formato:"ferroregistro", versione:1, schema:FD_SCHEMA, esportato:new Date().toISOString(), servizi:{}, turni:{}, impostazioni:IMP, indennita:INDS, rfr:RFR, altri:fdAltri()}; // (20/12) tutto, non solo turni e impostazioni
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); let v; try { v = JSON.parse(localStorage.getItem(k)); } catch(e) { continue; }
    if (k.startsWith("turno.v2.")) out.servizi[k.slice(9)] = v; else if (k.startsWith("turno.prog.")) out.turni[k.slice(11)] = v; }
  const nome = "ferroregistro_" + oggi() + ".json"; try { localStorage.setItem("turno.ultimaCopia", new Date().toISOString()); } catch(e) {} // (19/12) promemoria mensile
  condividi(nome, new Blob([JSON.stringify(out)], {type:"application/json"}), "application/json");
  msg("Esportati " + Object.keys(out.servizi).length + " giorni, impostazioni, mappa e tutto il resto: " + nome + ".");
}
function esporta(f){
  $("dEsp").close && $("dEsp").close(); $("dEsp").removeAttribute("open");
  if (f === "tutto") { esportaTutto(); return; }
  if (!S || !S.seq.length) { msg("Nessuna attività nel turno del " + dataIt(S.data) + ": niente da esportare."); return; }
  const base = "turno_" + S.data.replace("~", "_");
  try {
    if (f === "json") { const out = {app:"dashboard-attivita", versione:1, esportato:new Date().toISOString(), servizi:{[S.cassa ? dataDi(S.data) : S.data]: S.cassa ? caPulito(S, dataDi(S.data)) : JSON.parse(JSON.stringify(S))}, turni: PRG ? {[S.cassa ? dataDi(S.data) : S.data]:PRG} : {}}; { const tr = baTracceDi([S, PRG]); if (Object.keys(tr).length) out.tracce = tr; }
      condividi(base + ".json", new Blob([JSON.stringify(out, null, 1)], {type:"application/json"}), "application/json"); }
    else if (f === "pdf") condividi(base + ".pdf", new Blob([pdfTurno()], {type:"application/pdf"}), "application/pdf");
    else if (f === "xlsx") { const t = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"; condividi(base + ".xlsx", new Blob([xlsxTurno()], {type:t}), t); }
    msg(""); $("save").textContent = "Esportato " + base + "." + f + ".";
  } catch(e) { msg("Esportazione non riuscita: " + e.message); }
}
$("bEsp").addEventListener("click", ()=>{ $("espN").textContent = "Turno del " + (S ? dataIt(S.data) : "giorno scelto") + (S && S.seq.length ? "" : " (vuoto)") + ". Scegli cosa esportare:";
  if ($("dEsp").showModal) $("dEsp").showModal(); else $("dEsp").setAttribute("open", ""); });
$("bEspX").addEventListener("click", ()=>{ $("dEsp").close ? $("dEsp").close() : $("dEsp").removeAttribute("open"); });
$("dEsp").querySelectorAll("button[data-f]").forEach(b=>b.addEventListener("click", ()=>esporta(b.dataset.f)));
if (IN_ART) claude.use("db").then(d=>{ clearTimeout(to); db = d; if (db) { $("save").textContent = "Archivio collegato."; carica($("dd").value); } }).catch(()=>{});
