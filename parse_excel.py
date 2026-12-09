#!/usr/bin/env python3
"""
parse_excel.py - Convierte el Excel FMS del equipo en data.json (esquema de la app).

 - Solo usa los códigos UCLM_SW_xx. NO lee ni guarda nombres reales ni brazo dominante.
 - Regla FMS: dolor = 0. En el Excel 'PAIN' y 0 se tratan igual (score 0).
 - Descartes (clearing): tobillo y hombro '(+)' = DOLOR (convención del manual FMS).
   Extensión y flexión: en esta hoja '(+)' = SIN dolor, '(-)' = dolor (convención del evaluador).
   Una celda vacía = no registrado (None).

Uso:  python tools/parse_excel.py FMS_UCLM.xlsx data.json
"""
import json, re, sys, datetime
import openpyxl

TESTS = ["ds", "lunge", "hurdle", "sm", "aslr", "tspu", "rs"]

def score(v):
    """-> (valor 0..3 | None, nota | None)"""
    if v is None: return None, None
    if isinstance(v, (int, float)): return int(v), None
    s = str(v).strip().upper()
    if s == "PAIN": return 0, "dolor anotado como PAIN"
    m = re.match(r"^(\d)\s*(.*)$", s)
    if m: return int(m.group(1)), (f"anotación del evaluador: '{s}'" if m.group(2) else None)
    return None, None

def clear_side(v):          # tobillo / hombro: (+) = dolor
    if v is None: return None
    return str(v).strip() == "(+)"

def clear_ext_flex(v):      # extensión / flexión de esta hoja: (+) = SIN dolor
    if v is None: return None
    s = str(v).strip()
    return False if s == "(+)" else True if s == "(-)" else None

def parse(path):
    ws = openpyxl.load_workbook(path).active
    prof = {}
    for r in range(10, 30):
        i = ws.cell(r, 3).value
        if not i: continue
        n = int(re.split(r"[-_]", i)[-1])
        h, hand = ws.cell(r, 8).value, ws.cell(r, 36).value
        prof[n] = dict(
            stroke=(ws.cell(r, 4).value or "").replace("FREESTRYLE", "FREESTYLE") or None,
            height=int(re.sub(r"\D", "", str(h))) if h else None,
            sex={"MASC": "M", "FEM": "F"}.get(ws.cell(r, 9).value),
            hand=float(re.sub(r"[^\d.]", "", str(hand).replace(",", "."))) if hand else None)
    totals = {}
    for r in range(51, 92, 2):
        i, v = ws.cell(r, 3).value, ws.cell(r, 4).value
        if i and v is not None: totals[int(re.split(r"[-_]", i)[-1])] = int(v)

    athletes = []
    for r in range(10, 50, 2):
        i = ws.cell(r, 10).value
        if not i or ws.cell(r, 11).value is None: continue    # sin datos todavía
        n = int(re.split(r"[-_]", i)[-1])
        g = lambda c, rr=r: ws.cell(rr, c).value
        notes, sc = [], {}
        def put(key, a, b=None):
            va, na = score(a); 
            if b is None:
                sc[key] = va
                if na: notes.append(f"{key}: {na}")
            else:
                vb, nb = score(b); sc[key] = {"R": va, "L": vb}
                if na: notes.append(f"{key} D: {na}")
                if nb: notes.append(f"{key} I: {nb}")
        put("ds", g(11)); put("lunge", g(14), g(14, r+1)); put("hurdle", g(18), g(18, r+1))
        put("sm", g(20), g(20, r+1)); put("aslr", g(24), g(24, r+1)); put("tspu", g(25))
        put("rs", g(30), g(30, r+1))
        p = prof.get(n, {})
        athletes.append(dict(
            id=f"UCLM_SW_{n:02d}", num=n, stroke=p.get("stroke"), height=p.get("height"),
            sex=p.get("sex"), hand=p.get("hand"),
            sessions=[dict(
                id="S1", date=None, label="Evaluación inicial", scores=sc,
                clearing=dict(
                    ankle={"R": clear_side(g(16)), "L": clear_side(g(16, r+1))},
                    shoulder={"R": clear_side(g(22)), "L": clear_side(g(22, r+1))},
                    ext=clear_ext_flex(g(28)), flex=clear_ext_flex(g(32))),
                fist=None, notes=notes, xlsTotal=totals.get(n))],
            lactate=[], competitions=[], cmj=[], metrics=[], adherence={}, notes=""))
    return dict(meta=dict(team="UCLM Swimming Performance", season="2026-27",
                          source="FMS_UCLM_SWIMMING_TEAM.xlsx",
                          generated=datetime.date.today().isoformat(), schema=1),
                athletes=athletes)

if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    d = parse(src)
    json.dump(d, open(dst, "w"), ensure_ascii=False, indent=1)
    print(f"OK: {len(d['athletes'])} atletas -> {dst}")
