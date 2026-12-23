"""
Bukti RLS portal klien (sekali pakai, tidak menyentuh data pribadi nyata).

Daftar dua akun QA lewat Supabase Auth, lalu buktikan lewat PostgREST:
  1. tiap akun hanya melihat baris clients miliknya (tepat 1);
  2. akun A tidak bisa membaca baris akun B walau id-nya diketahui;
  3. tanpa token (anon) tidak ada baris terbaca;
  4. matters/invoices/appointments akun baru kosong — data klien lain tidak bocor.

Jalankan: .venv-mig/Scripts/python.exe scripts/verify-portal-rls.py
Butuh VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY di .env. Akun QA dihapus
lagi di akhir (best effort, butuh service key).
"""

import json
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime

ROOT = __file__.rsplit("scripts", 1)[0]


def env() -> dict:
    out = {}
    for line in open(ROOT + ".env"):
        m = re.match(r"^([A-Z_]+)=(.*)$", line.strip())
        if m:
            out[m.group(1)] = m.group(2).strip().strip('"')
    return out


E = env()
URL = E["VITE_SUPABASE_URL"].rstrip("/")
ANON = E["VITE_SUPABASE_ANON_KEY"]
SERVICE = E.get("SUPABASE_SECRET_KEY", "")
STAMP = datetime.now().strftime("%H%M%S")


def http(method: str, path: str, body=None, token=None, extra=None, apikey=None):
    req = urllib.request.Request(URL + path, method=method)
    req.add_header("apikey", apikey or ANON)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", "Bearer " + token)
    for k, v in (extra or {}).items():
        req.add_header(k, v)
    data = json.dumps(body).encode() if body is not None else None
    try:
        with urllib.request.urlopen(req, data) as r:
            return r.status, json.loads(r.read() or b"null")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"null")


def signup(tag: str):
    """Buat user lewat Admin API (tanpa kirim email), lalu ambil token via
    password grant. Tidak menyentuh kotak masuk siapa pun."""
    email = f"qa.roh.{tag}.{STAMP}@mailinator.com"
    password = "QaRohmad!2026"
    if SERVICE:
        code, body = http(
            "POST",
            "/auth/v1/admin/users",
            {"email": email, "password": password, "email_confirm": True,
             "user_metadata": {"display_name": f"QA {tag}"}},
            apikey=SERVICE,
        )
        assert code in (200, 201), ("admin create", code, body)
        uid = body.get("id")
    else:
        code, body = http(
            "POST",
            "/auth/v1/signup",
            {"email": email, "password": password, "data": {"display_name": f"QA {tag}"}},
        )
        assert code == 200, ("signup", code, body)
        uid = (body.get("user") or {}).get("id") or body.get("id")

    code, body = http(
        "POST",
        "/auth/v1/token?grant_type=password",
        {"email": email, "password": password},
    )
    assert code == 200, ("token", code, body)
    return email, body.get("access_token", ""), uid or (body.get("user") or {}).get("id")


def rest(path: str, token=None):
    return http("GET", "/rest/v1/" + path, token=token, extra={"Prefer": "return=representation"})


def main() -> int:
    fails = []

    def check(name, cond, detail):
        print(("PASS  " if cond else "FAIL  ") + name + "  " + str(detail))
        if not cond:
            fails.append(name)

    email_a, tok_a, uid_a = signup("a")
    email_b, tok_b, uid_b = signup("b")
    print(f"akun QA: {email_a} / {email_b}")
    if not tok_a or not tok_b:
        print("GAGAL: signup tidak mengembalikan access_token (email confirmation aktif?)")
        return 2

    code, rows_a = rest("clients?select=id,reference,user_id", tok_a)
    check("A baca clients", code == 200 and isinstance(rows_a, list) and len(rows_a) == 1, (code, rows_a))

    code, rows_b = rest("clients?select=id,user_id", tok_b)
    check("B baca clients", code == 200 and isinstance(rows_b, list) and len(rows_b) == 1, (code, rows_b))

    if isinstance(rows_a, list) and rows_a and isinstance(rows_b, list) and rows_b:
        check("A hanya barisnya sendiri", rows_a[0]["user_id"] == uid_a, rows_a[0]["user_id"])
        check("B hanya barisnya sendiri", rows_b[0]["user_id"] == uid_b, rows_b[0]["user_id"])
        check("baris A != baris B", rows_a[0]["id"] != rows_b[0]["id"], "beda id")

        code, steal = rest(f"clients?select=id&id=eq.{rows_b[0]['id']}", tok_a)
        check("A tidak bisa baca baris B via id", code == 200 and steal == [], (code, steal))

    code, anon_rows = rest("clients?select=id")
    check("anon tidak baca clients", anon_rows in ([], None) or code in (401, 403), (code, anon_rows))

    for table, col in [
        ("matters", "title"),
        ("invoices", "reference"),
        ("appointments", "title"),
        ("documents", "label"),
        ("client_messages", "subject"),
    ]:
        code, rows = rest(f"{table}?select=id,{col}", tok_a)
        check(
            f"akun baru: {table} kosong (tidak bocor)",
            code == 200 and rows == [],
            (code, len(rows) if isinstance(rows, list) else rows),
        )

    # Catatan progres: policy hanya meloloskan approval='disetujui'.
    code, notes = rest("client_progress_notes?select=id,approval", tok_a)
    check(
        "notes hanya yang disetujui",
        code == 200 and all(n.get("approval") == "disetujui" for n in notes),
        (code, len(notes) if isinstance(notes, list) else notes),
    )

    print("\n" + ("SEMUA LULUS" if not fails else f"GAGAL: {fails}"))

    # Bersihkan akun QA (best effort). Baris clients ikut terhapus via FK
    # user_id on delete set null + policy, jadi hapus eksplisit.
    if SERVICE and uid_a and uid_b:
        for uid in (uid_a, uid_b):
            code, _ = http("DELETE", f"/auth/v1/admin/users/{uid}", apikey=SERVICE)
            print(f"hapus akun QA {uid}: {code}")

    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())
