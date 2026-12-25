// FerroRegistro, solo nell'app Android (aggiunto da prepara_web.mjs, la PWA non lo carica).
// Non contiene regole CCNL: chiede alla pagina i suoi calcoli (limiti(), deadline(), continuo()) e li trasforma in
// sveglie di Android, che suonano e vibrano anche a schermo spento e con l'app chiusa.
// In più: vibrazione vera, Esporta con la condivisione di Android, copia di sicurezza giornaliera in Documenti/FerroRegistro.
(function () {
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  const { LocalNotifications: LN, Filesystem: FS, Share, Haptics, App } = C.Plugins;
  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, "0");
  const giorno = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const hm = d => pad(d.getHours()) + ":" + pad(d.getMinutes());
  const avviso = t => { const m = $("msg"); if (m) m.textContent = t; };

  // 1) vibrazione: nella WebView di Android navigator.vibrate non fa nulla, la passo al telefono
  if (Haptics) navigator.vibrate = p => { const ms = Array.isArray(p) ? p.reduce((a, b) => a + b, 0) : +p || 0; if (ms > 0) Haptics.vibrate({ duration: Math.min(ms, 5000) }).catch(() => {}); return true; };

  // 2) Esporta dati: la pagina usa navigator.share con un file, che la WebView non ha. Lo salvo e apro la condivisione di Android
  //    (13/12) anche PDF ed Excel del singolo turno: i file binari si scrivono in base64 (senza encoding), il testo resta utf8.
  async function salvaFile(nome, testo, dir, bin) {
    const r = await FS.writeFile(bin ? { path: nome, data: testo, directory: dir, recursive: true } : { path: nome, data: testo, directory: dir, encoding: "utf8", recursive: true });
    return r.uri;
  }
  const base64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = () => no(r.error); r.readAsDataURL(f); });
  if (FS && Share) {
    // (19/12) FerroMercato: si condivide anche solo testo (link), o testo con un'immagine (WhatsApp lo mette come didascalia)
    navigator.canShare = o => !!(o && ((o.files && o.files.length) || o.text || o.url));
    navigator.share = async o => {
      if (!o.files || !o.files.length) { await Share.share({ title: o.title || "FerroRegistro", text: o.text || "", url: o.url, dialogTitle: "Condividi" }); return; }
      if (o.text) { const f = o.files[0], uri = await salvaFile(f.name, await base64(f), "CACHE", true); await Share.share({ title: o.title || "FerroMercato", text: o.text, files: [uri], dialogTitle: "Condividi nel gruppo" }); return; }
      const f = o.files[0], bin = !/json|text/.test(f.type || "") && !/\.json$/i.test(f.name), testo = bin ? await base64(f) : await f.text();
      const uri = await salvaFile(f.name, testo, "CACHE", bin);
      try { await salvaFile("FerroRegistro/" + f.name, testo, "DOCUMENTS", bin); } catch (e) {}
      await Share.share({ title: o.title || f.name, files: [uri], dialogTitle: bin ? "Invia il file del turno" : "Invia il file dei dati" });
      avviso("Esportato " + f.name + " (una copia resta anche in Documenti/FerroRegistro).");
    };
  }

  // 3) copia di sicurezza: una volta al giorno tutto l'archivio in Documenti/FerroRegistro (resta anche se l'app viene disinstallata).
  //    Per ripristinarla: Importa file e scegliere il file da Documenti/FerroRegistro.
  function archivio() {
    // (20/12) formato dati stabile: come "Tutti i dati (JSON)" della pagina, quindi anche impostazioni, mappa, FerroMercato, appunti... (altri)
    const out = { app: "dashboard-attivita", formato: "ferroregistro", versione: 1, schema: +(localStorage.getItem("turno.schema") || 0), esportato: new Date().toISOString(), servizi: {}, turni: {}, altri: {} };
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i), raw = localStorage.getItem(k); if (!/^turno\./.test(k) || k === "turno.schema" || k === "turno.tempi") continue;
      if (k.startsWith("turno.v2.") || k.startsWith("turno.prog.") || ["turno.impostazioni", "turno.indennita", "turno.rfr"].includes(k)) {
        let v; try { v = JSON.parse(raw); } catch (e) { out.altri[k] = raw; continue; } // illeggibile: resta com'è, tra gli altri
        if (k.startsWith("turno.v2.")) out.servizi[k.slice(9)] = v; else if (k.startsWith("turno.prog.")) out.turni[k.slice(11)] = v;
        else out[{ "turno.impostazioni": "impostazioni", "turno.indennita": "indennita", "turno.rfr": "rfr" }[k]] = v;
      } else out.altri[k] = raw;
    }
    const tempi = window.frTempiCopia && window.frTempiCopia(); if (tempi) out.altri["turno.tempi"] = tempi; // (25/12) dei tempi solo le medie, mai i singoli viaggi
    return out;
  }
  let ultimaCopia = "";
  async function copiaSicurezza() {
    if (window.frSim) return; // (22/12) simulazione: la copia di prova non va nel backup
    const oggi = giorno(new Date()), a = archivio();
    if (!Object.keys(a.servizi).length && !Object.keys(a.turni).length) return;
    const testo = JSON.stringify(a); if (testo === ultimaCopia) return;
    try {
      await salvaFile("FerroRegistro/ferroregistro_copia_" + oggi + ".json", testo, "DOCUMENTS"); ultimaCopia = testo;
      const el = await FS.readdir({ path: "FerroRegistro", directory: "DOCUMENTS" }), lim = giorno(new Date(Date.now() - 31 * 864e5));
      for (const f of el.files || []) { const m = /^ferroregistro_copia_(\d{4}-\d\d-\d\d)\.json$/.exec(f.name || f); if (m && m[1] < lim) FS.deleteFile({ path: "FerroRegistro/" + m[0], directory: "DOCUMENTS" }).catch(() => {}); }
    } catch (e) { console.warn("copia di sicurezza non riuscita", e); }
  }

  // (24/12) copia completa prima di cambiare i dati base: un file a parte, che la copia giornaliera non sovrascrive
  window.frCopia = async () => { if (!window.frSim) await salvaFile("FerroRegistro/ferroregistro_prima_della_base.json", JSON.stringify(archivio()), "DOCUMENTS"); };

  // 4) avvisi a schermo spento: fine servizio massima, deadline dei treni, 6 h di lavoro continuativo
  const CANALE = "turno", PROMEMORIA = "promemoria";
  let pronte = false;
  async function preparaNotifiche() {
    if (!LN) return false;
    try {
      let p = await LN.checkPermissions();
      if (p.display !== "granted") p = await LN.requestPermissions();
      if (p.display !== "granted") { avviso("Senza il permesso per le notifiche l'app non può avvisarti a schermo spento."); return false; }
      await LN.createChannel({ id: CANALE, name: "Avvisi del turno", description: "Fine servizio massima, deadline e 6 ore", importance: 5, visibility: 1, vibration: true });
      await LN.createChannel({ id: PROMEMORIA, name: "Promemoria", description: "Inizio turno, turno rimasto aperto, copia di sicurezza", importance: 4, visibility: 1, vibration: true });
      // tocco sulla notifica: apre il turno di quel giorno, o l'esportazione di tutti i dati
      LN.addListener("localNotificationActionPerformed", e => { const x = (e && e.notification && e.notification.extra) || {};
        setTimeout(() => { if (x.azione === "copia" && window.frEsportaTutto) window.frEsportaTutto(); else if (x.k && window.frApri) window.frApri(x.k); }, 400); });
      // (17/12) versione Play Store: l'ora esatta (anche a schermo spento) va permessa in "Sveglie e promemoria"; lo chiedo una volta sola
      if (window.FR_STORE && LN.checkExactNotificationSetting) { try { const x = await LN.checkExactNotificationSetting();
        if (x.exact_alarm !== "granted" && !localStorage.getItem("turno.chiestoEsatto")) { localStorage.setItem("turno.chiestoEsatto", "1");
          avviso("Per avere gli avvisi del turno all'ora esatta permetti a FerroRegistro \"Sveglie e promemoria\"."); await LN.changeExactNotificationSetting(); } } catch (e) {} }
      return true;
    } catch (e) { console.warn(e); return false; }
  }
  const idDi = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 2000000000 || 1; };
  function avvisiDelTurno() {
    if (window.frCassaAperta && window.frCassaAperta()) return null; // (23/12) è aperto un turno della cassaforte: limiti() parlerebbe di quello
    const d = $("dd") && $("dd").value, ora = new Date(), oggi = giorno(ora), ieri = giorno(new Date(ora - 864e5));
    if (d !== oggi && d !== ieri) return null; // sto guardando un altro giorno: lascio gli avvisi com'erano
    let st = null; try { st = JSON.parse(localStorage.getItem("turno.v2." + d) || "null"); } catch (e) {}
    if (!st || !st.seq || !st.seq.length) return d === oggi ? [] : null;
    if (st.chiuso) return d === oggi ? [] : null;
    if (typeof window.limiti !== "function") return null;
    const out = [], add = (quando, titolo, testo) => { if (quando instanceof Date && quando > ora) out.push({ quando, titolo, testo }); };
    const lm = window.limiti();
    if (lm && lm.fine_max) {
      const fm = lm.fine_max;
      add(new Date(fm - 30 * 6e4), "Fine servizio massima alle " + hm(fm), "Mancano 30 minuti alla fine servizio massima.");
      add(fm, "Fine servizio massima: adesso", "Sono le " + hm(fm) + ": raggiunta la fine servizio massima.");
    }
    try {
      for (const x of (typeof window.deadline === "function" ? window.deadline() : [])) {
        if (x.fatto) continue;
        const cosa = (x.tipo === "arrivo" ? "arrivo a " : "partenza da ") + (x.stazione || "?");
        add(new Date(x.entro - 15 * 6e4), "Deadline " + (x.treno || "treno") + " alle " + hm(x.entro), "Tra 15 minuti: " + cosa + " entro le " + hm(x.entro) + ".");
        add(x.entro, "Deadline " + (x.treno || "treno") + ": adesso", cosa + " entro le " + hm(x.entro) + ".");
      }
    } catch (e) {}
    try {
      const co = typeof window.continuo === "function" ? window.continuo(ora) : null;
      if (co && co.limite) {
        add(new Date(co.limite - 30 * 6e4), "Pausa entro le " + hm(co.limite), "Tra 30 minuti finiscono le 6 ore di lavoro continuativo.");
        add(co.limite, "6 ore di lavoro continuativo", "Sono le " + hm(co.limite) + ": serve la pausa.");
      }
    } catch (e) {}
    return out;
  }
  // (19/12, Cesare) notifiche nuove calcolate dalla pagina: promemoria inizio turno, turno rimasto aperto, copia di sicurezza mensile
  function avvisiExtra() { try { return (typeof window.frAvvisiExtra === "function" ? window.frAvvisiExtra() : []).filter(a => a.quando instanceof Date && a.quando > new Date()); } catch (e) { return []; } }
  let ultimiAvvisi = "", ultimiTurno = [];
  async function aggiornaAvvisi() {
    if (!pronte || window.frSim) return; // (22/12) simulazione: le notifiche vere restano com'erano
    let t = avvisiDelTurno(); if (t === null) t = ultimiTurno.filter(a => a.quando > new Date()); else ultimiTurno = t; // sto guardando un altro giorno: gli avvisi del turno restano com'erano
    const lista = t.concat(avvisiExtra());
    const firma = JSON.stringify(lista.map(a => [+a.quando, a.titolo])); if (firma === ultimiAvvisi) return;
    try {
      const pend = await LN.getPending();
      if (pend.notifications && pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });
      if (lista.length) await LN.schedule({ notifications: lista.map(a => ({
        id: idDi(a.titolo + "|" + +a.quando), title: a.titolo, body: a.testo, channelId: a.azione || a.k ? PROMEMORIA : CANALE, smallIcon: "ic_stat_ferroregistro", iconColor: "#b5e61d", extra: { k: a.k || null, azione: a.azione || null },
        schedule: { at: a.quando, allowWhileIdle: true } })) });
      ultimiAvvisi = firma;
    } catch (e) { console.warn("avvisi non programmati", e); }
  }

  // ogni volta che la pagina salva, ricalcolo avvisi e copia (con un attimo di ritardo: la pagina finisce prima i suoi calcoli)
  let t1 = null;
  const dopoSalvataggio = () => { clearTimeout(t1); t1 = setTimeout(() => { aggiornaAvvisi(); copiaSicurezza(); }, 1500); };
  const orig = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { orig.call(this, k, v); if (this === localStorage && /^turno\./.test(k) && !/^turno\.(prima|danneggiato|chiestoEsatto)\b/.test(k)) dopoSalvataggio(); }; // (20/12) qualsiasi dato: anche mappa, appunti...
  document.addEventListener("change", e => { if (e.target && e.target.id === "dd") dopoSalvataggio(); });
  if (App) App.addListener("appStateChange", s => { if (s.isActive) { ultimiAvvisi = ""; dopoSalvataggio(); } else { aggiornaAvvisi(); copiaSicurezza(); } });
  setInterval(aggiornaAvvisi, 60000);

  // 4b) tasto Indietro di Android (Cesare 12/12: prima non usciva mai dall'app).
  //     Chiude la finestra aperta (Impostazioni ecc.), poi dalle schede Attività/Indennità torna a Turno, dal Turno al Mese, dal Mese alla schermata Home
  //     (l'app resta aperta in sottofondo, come col tasto Home: nessun dato si perde).
  if (App) App.addListener("backButton", () => {
    const aperta = [...document.querySelectorAll("dialog[open]")].pop();
    if (aperta) { if (aperta.close) aperta.close(); else aperta.removeAttribute("open"); return; }
    if (window.indietroApp && window.indietroApp()) return; // (13/12 sera) la pagina decide prima: dal Mese in modalità indennità torna agli orari
    if (location.hash === "#attivita" || location.hash === "#indennita") { location.replace(location.pathname + location.search + "#turno"); return; }
    if (location.hash === "#turno" || location.hash === "") { location.replace(location.pathname + location.search + "#mese"); return; } // (13/12 sera, Cesare) F: dal Turno si torna al Mese
    App.minimizeApp().catch(() => App.exitApp());
  });

  // 4c) (19/12) FerroMercato: i link https://cesaremesh.github.io/FerroRegistro/m/#codice e ferroregistro://m?p=codice aprono la pagina FerroMercato
  const apriLink = u => { if (!u) return; const vai = () => window.frApriLink ? window.frApriLink(u) : setTimeout(vai, 300); vai(); };
  if (App) { App.addListener("appUrlOpen", e => apriLink(e && e.url)); if (App.getLaunchUrl) App.getLaunchUrl().then(r => apriLink(r && r.url)).catch(() => {}); }

  // 4d) (22/12) file .json aperto con FerroRegistro ("Apri con") o condiviso con l'app: prima si chiede conferma (può arrivare da qualsiasi app), poi importa la pagina
  const FA = C.Plugins.FileAperto;
  if (FA) FA.addListener("file", d => {
    const nome = (d && d.nome) || "file.json";
    if (!d || d.errore != null) { avviso("Non riesco a leggere \"" + nome + "\" (" + ((d && d.errore) || "errore") + "). Scaricalo sul telefono e riprova."); return; }
    const vai = () => { if (!window.frImporta) { setTimeout(vai, 300); return; } if (confirm("Importare \"" + nome + "\" in FerroRegistro?")) window.frImporta(nome, d.testo || ""); };
    vai();
  });

  // 5) nuova versione dell'app su GitHub: un avviso in basso con il tasto per scaricarla
  async function controllaVersione() {
    const mia = window.EHIRAIL_APK; if (!mia || mia === "sviluppo") return;
    if (window.FR_STORE) return; // (17/12) versione del Play Store: si aggiorna solo dal Play Store (regola di Google), niente avviso per scaricare l'APK
    try {
      const r = await fetch("https://api.github.com/repos/cesaremesh/FerroRegistro/releases/latest", { cache: "no-store" }); if (!r.ok) return;
      const j = await r.json(), ult = String(j.tag_name || "").replace(/^v/, ""), apk = (j.assets || []).find(a => /\.apk$/.test(a.name));
      const n = s => s.split(".").map(Number); const [a1, b1, c1] = n(ult), [a2, b2, c2] = n(mia);
      const piuNuova = a1 > a2 || (a1 === a2 && (b1 > b2 || (b1 === b2 && c1 > c2)));
      if (!piuNuova || !apk) return;
      const b = document.createElement("div");
      b.style.cssText = "position:fixed;left:8px;right:8px;top:8px;z-index:9999;background:#b5e61d;color:#0d1626;border-radius:10px;padding:10px 12px;font:600 15px system-ui;display:flex;gap:10px;align-items:center;box-shadow:0 4px 16px #0008";
      b.innerHTML = '<span style="flex:1">C\'è una nuova versione di FerroRegistro (' + ult + ').</span><button style="font:inherit;padding:8px 12px;border-radius:8px;border:0;background:#0d1626;color:#fff">Scarica</button><button aria-label="Chiudi" style="font:inherit;border:0;background:none;color:#0d1626;font-size:20px">×</button>';
      b.children[1].onclick = () => { location.href = apk.browser_download_url; };
      b.children[2].onclick = () => b.remove();
      document.body.append(b);
    } catch (e) {}
  }

  // 6) (25/12, Cesare) GPS SOLO per le previsioni di arrivo e partenza (PosizionePlugin.java). Lo riceve solo il blocco delle previsioni della pagina, una volta sola.
  //    La posizione passa dalla memoria del servizio a quella della pagina: mai salvata, mai nei registri, mai in rete. Il GPS del browser resta chiuso.
  try { Object.defineProperty(navigator, "geolocation", { value: undefined, configurable: false }); } catch (e) {}
  const PO = C.Plugins.Posizione;
  if (PO && window.frGps && !window.frSim) {
    let att = null, n = 0, leggo = false;
    const leggi = async () => {
      if (!att || leggo) return; leggo = true; const io = att;
      try {
        const r = await PO.prendi();
        if (att === io) { for (const p of r.punti || []) io.ok({ coords: { latitude: p.latitude, longitude: p.longitude, accuracy: p.accuracy }, timestamp: p.t });
          if (r.spento) io.no({ code: 2 }); else if (io.via && !r.attivo) parti(io); }
      } catch (e) {} finally { leggo = false; }
    };
    // riparte da solo solo ad app aperta: Android non lo permette in sottofondo
    const parti = io => { if (document.hidden) return; io.via = false; PO.avvia().then(() => { if (att === io) io.via = true; else PO.ferma(); }).catch(e => { if (att === io) io.no({ code: e && e.code === "PERMESSO" ? 1 : 2, testo: (e && e.message) || "" }); }); };
    PO.addListener("punti", leggi);
    PO.addListener("spegni", () => { localStorage.setItem("turno.previsioni", "0"); if (window.frPrevSpente) window.frPrevSpente(); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden && att) { if (att.via) leggi(); else parti(att); } });
    setInterval(leggi, 30000); // senza segnale non arrivano punti: controllo che il GPS sia acceso
    // i tempi dei tratti stanno in un file escluso dal backup di Google. Prima quelli, poi il GPS: senza, non si registra niente
    const gps = window.frGps, tempi = window.frTempi;
    PO.leggiTempi().then(r => { tempi({ testo: r.testo || null, scrivi: testo => { PO.scriviTempi({ testo }).catch(() => console.warn("tempi non salvati")); } }); gps({
      watchPosition(ok, no) { att = { ok, no, via: false }; parti(att); return ++n; },
      clearWatch() { att = null; PO.ferma().catch(() => {}); }
    }); }).catch(() => console.warn("tempi non letti: previsioni col GPS spente"));
  }

  window.addEventListener("load", async () => {
    pronte = await preparaNotifiche();
    dopoSalvataggio();
    setTimeout(controllaVersione, 4000);
  });
})();
