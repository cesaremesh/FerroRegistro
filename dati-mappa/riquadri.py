#!/usr/bin/env python3
"""Divide la rete (rete.json di costruisci_rete.py) in riquadri da 1 grado, così l'app carica solo quelli intorno alla base operativa.
Uso: python3 riquadri.py rete.json cartella_mappa
Scrive cartella/indice.json (dati generali, elenco riquadri, TUTTE le stazioni per cercarle per nome) e cartella/r/<x>_<y>.json.
Un arco sta nel riquadro del suo primo nodo; ogni riquadro ha i suoi nodi in coordinate intere (unità q), che l'app riunisce per coordinate."""
import json, os, sys, glob

src, out = sys.argv[1], sys.argv[2]
R = json.load(open(src, encoding="utf-8"))
q, PASSO = R["q"], 1.0
cella = round(PASSO / q)  # unità q per riquadro
nodi, x, y = [], 0, 0
for i in range(0, len(R["nodi"]), 2):
    x += R["nodi"][i]; y += R["nodi"][i + 1]; nodi.append((x, y))
rq = {}
for a in R["archi"]:
    n1, n2 = a[0], a[1]; c = (nodi[n1][0] // cella, nodi[n1][1] // cella)
    t = rq.setdefault(c, {"idx": {}, "nodi": [], "archi": []})
    def loc(n):
        if n not in t["idx"]: t["idx"][n] = len(t["nodi"]); t["nodi"].append(nodi[n])
        return t["idx"][n]
    t["archi"].append([loc(n1), loc(n2)] + a[2:])
os.makedirs(os.path.join(out, "r"), exist_ok=True)
for f in glob.glob(os.path.join(out, "r", "*.json")): os.remove(f)
elenco = {}
for (cx, cy), t in sorted(rq.items()):
    fl, px, py = [], 0, 0
    for nx, ny in t["nodi"]: fl += [nx - px, ny - py]; px, py = nx, ny
    nome = f"{cx}_{cy}"
    testo = json.dumps({"nodi": fl, "archi": t["archi"]}, separators=(",", ":"))
    open(os.path.join(out, "r", nome + ".json"), "w").write(testo)
    elenco[nome] = len(testo)
ind = {"v": 2, "q": q, "passo": PASSO, "data": R["data"], "fonte": R["fonte"], "riquadri": elenco, "stazioni": R["stazioni"]}
open(os.path.join(out, "indice.json"), "w", encoding="utf-8").write(json.dumps(ind, separators=(",", ":"), ensure_ascii=False))
print(len(elenco), "riquadri,", sum(elenco.values()) // 1024, "KB; indice", os.path.getsize(os.path.join(out, "indice.json")) // 1024, "KB")
