#!/usr/bin/env python3
"""
build_vault.py - Cifra los datos y genera js/vault.js (lo único que se sube a GitHub).

Cada usuario (atleta o entrenador) tiene su propio bloque cifrado con AES-256-GCM.
La clave se deriva de su contraseña con PBKDF2-SHA256. Sin la contraseña correcta
el contenido NO se puede leer, ni siquiera mirando el código fuente de la web.
 - Atleta  -> solo sus propios datos + medias de equipo (anónimas).
 - ARD_UCLM -> todos los datos.

Uso:
  pip install cryptography
  python tools/build_vault.py --data data.json --credentials credenciales.csv --out js/vault.js

credenciales.csv (NO subir a GitHub):  usuario,contrasena,rol   (rol = athlete | coach)
Para regenerar contraseñas: python tools/build_vault.py --data data.json --make-credentials credenciales.csv
"""
import argparse, base64, csv, json, os, secrets, statistics, datetime
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

ITER = 300_000
ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"      # sin I, O, 0, 1
TESTS = ["ds", "lunge", "hurdle", "sm", "aslr", "tspu", "rs"]

def b64(b): return base64.b64encode(b).decode()
def code(groups, size=4): return "-".join("".join(secrets.choice(ALPHABET) for _ in range(size)) for _ in range(groups))

def final(sc, t):
    v = sc.get(t)
    if isinstance(v, dict):
        a, b = v.get("R"), v.get("L")
        return None if a is None or b is None else min(a, b)
    return v

def team_ref(athletes):
    """Medias de equipo anónimas (última sesión de cada atleta)."""
    per = {t: [] for t in TESTS}; tot = []
    for a in athletes:
        if not a["sessions"]: continue
        sc = a["sessions"][-1]["scores"]
        f = {t: final(sc, t) for t in TESTS}
        for t in TESTS:
            if f[t] is not None: per[t].append(f[t])
        if all(v is not None for v in f.values()): tot.append(sum(f.values()))
    m = lambda x: round(statistics.mean(x), 3) if x else None
    return dict(n=len(athletes), mean={t: m(per[t]) for t in TESTS}, totalMean=m(tot),
                totalSd=round(statistics.stdev(tot), 3) if len(tot) > 1 else None)

def derive(pw, salt):
    return PBKDF2HMAC(hashes.SHA256(), 32, salt, ITER).derive(pw.encode())

def seal(payload, pw):
    salt, iv = os.urandom(16), os.urandom(12)
    ct = AESGCM(derive(pw, salt)).encrypt(iv, json.dumps(payload, ensure_ascii=False).encode(), None)
    return dict(s=b64(salt), i=b64(iv), c=b64(ct))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True)
    ap.add_argument("--credentials"); ap.add_argument("--out", default="js/vault.js")
    ap.add_argument("--make-credentials")
    a = ap.parse_args()
    data = json.load(open(a.data))
    ids = [x["id"] for x in data["athletes"]]

    if a.make_credentials:
        with open(a.make_credentials, "w", newline="") as f:
            w = csv.writer(f); w.writerow(["usuario", "contrasena", "rol"])
            for i in ids: w.writerow([i, code(3), "athlete"])
            w.writerow(["ARD_UCLM", code(4), "coach"])
        print("Credenciales nuevas ->", a.make_credentials); return

    creds = {r["usuario"].strip().upper(): r for r in csv.DictReader(open(a.credentials))}
    ref = team_ref(data["athletes"]); users = {}
    for r in creds.values():
        uid, pw = r["usuario"].strip().upper(), r["contrasena"].strip()
        if r["rol"] == "coach":
            payload = dict(role="coach", id=uid, meta=data["meta"], team=ref, athletes=data["athletes"])
        else:
            me = next((x for x in data["athletes"] if x["id"] == uid), None)
            if not me: print("  (sin datos para", uid, ")"); continue
            payload = dict(role="athlete", id=uid, meta=data["meta"], team=ref, athlete=me)
        users[uid] = seal(payload, pw)
    js = "/* Generado por tools/build_vault.py - contenido cifrado AES-256-GCM. No editar. */\n"
    js += "window.VAULT=" + json.dumps(dict(v=1, iter=ITER, built=datetime.date.today().isoformat(), users=users)) + ";\n"
    open(a.out, "w").write(js)
    print(f"OK: {len(users)} usuarios cifrados -> {a.out}")

if __name__ == "__main__":
    main()
