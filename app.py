import os
from functools import wraps

import joblib
from flask import Flask, request, jsonify, session
from flask_cors import CORS

from db import get_db, satir_dict
from explain import aciklama_olustur

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "dev-secret-change-me")

_is_production = bool(
    os.environ.get("RENDER") == "true" or os.environ.get("RENDER_EXTERNAL_URL")
)
_extra_origins = [
    o.strip()
    for o in os.environ.get("CORS_ORIGINS", "").split(",")
    if o.strip()
]

_cors_origins = [
    "http://127.0.0.1:5173",
    "http://localhost:5173",
    "https://akilli-ise-alim.vercel.app",
    *_extra_origins,
]

CORS(
    app,
    supports_credentials=True,
    origins=_cors_origins,
)

app.config.update(
    SESSION_COOKIE_SAMESITE="None" if _is_production else "Lax",
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SECURE=_is_production,
    SESSION_COOKIE_PATH="/",
)


@app.route("/")
def ana_sayfa():
    return jsonify({
        "mesaj": "Akıllı İşe Alım API çalışıyor.",
        "ornek": "/api/auth/me",
    })

ADMIN_USER = os.environ.get("ADMIN_USER", "admin")
ADMIN_PASS = os.environ.get("ADMIN_PASS", "password")

model_yolu = os.path.join("models", "model.pkl")
model = joblib.load(model_yolu)


def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get("admin_logged_in"):
            return jsonify({"basari": False, "mesaj": "Yetkisiz erişim."}), 401
        return f(*args, **kwargs)

    return decorated


def validate_ml_fields(veri):
    deneyim = int(veri.get("deneyim"))
    egitim = int(veri.get("egitim"))
    skill = int(veri.get("skill"))
    test_skoru = int(veri.get("test_skoru"))

    if not (0 <= deneyim <= 20):
        raise ValueError("Deneyim 0-20 arasında olmalıdır.")
    if egitim not in (1, 2, 3):
        raise ValueError("Eğitim seviyesi 1, 2 veya 3 olmalıdır.")
    if not (0 <= skill <= 10):
        raise ValueError("Skill 0-10 arasında olmalıdır.")
    if not (0 <= test_skoru <= 100):
        raise ValueError("Test skoru 0-100 arasında olmalıdır.")

    return deneyim, egitim, skill, test_skoru


def predict_and_explain(deneyim, egitim, skill, test_skoru):
    girdi = [[deneyim, egitim, skill, test_skoru]]
    etiket = int(model.predict(girdi)[0])
    proba = model.predict_proba(girdi)[0]
    olasilik_uygun_degil = float(proba[0])
    olasilik_uygun = float(proba[1])
    aciklama = aciklama_olustur(
        deneyim, egitim, skill, test_skoru, etiket, olasilik_uygun, olasilik_uygun_degil
    )
    return {
        "etiket": etiket,
        "olasilik_uygun": olasilik_uygun,
        "olasilik_uygun_degil": olasilik_uygun_degil,
        "aciklama": aciklama,
    }


def aday_to_dict(row):
    d = satir_dict(row)
    if d and "egitim" in d:
        from explain import EGITIM_METIN

        d["egitim_metin"] = EGITIM_METIN.get(d["egitim"], str(d["egitim"]))
    return d


# --- Auth ---


@app.route("/api/auth/login", methods=["POST"])
def auth_login():
    veri = request.json or {}
    kullanici = veri.get("kullanici", "")
    sifre = veri.get("sifre", "")

    if kullanici == ADMIN_USER and sifre == ADMIN_PASS:
        session["admin_logged_in"] = True
        return jsonify({"basari": True, "mesaj": "Giriş başarılı."})

    return jsonify({"basari": False, "mesaj": "Kullanıcı adı veya şifre hatalı."}), 401


@app.route("/api/auth/logout", methods=["POST"])
def auth_logout():
    session.pop("admin_logged_in", None)
    return jsonify({"basari": True, "mesaj": "Çıkış yapıldı."})


@app.route("/api/auth/me", methods=["GET"])
def auth_me():
    return jsonify({"giris": bool(session.get("admin_logged_in"))})


# --- Public tahmin ---


@app.route("/api/tahmin", methods=["POST"])
def tahmin():
    try:
        veri = request.json or {}
        ad_soyad = veri.get("ad_soyad", "").strip()
        if not ad_soyad:
            return jsonify({"basari": False, "mesaj": "Ad soyad zorunludur."}), 400

        email = veri.get("email", "")
        telefon = veri.get("telefon", "")
        deneyim, egitim, skill, test_skoru = validate_ml_fields(veri)

        sonuc = predict_and_explain(deneyim, egitim, skill, test_skoru)
        tahmin_sonucu = sonuc["etiket"]

        baglanti = get_db()
        imlec = baglanti.cursor()
        imlec.execute(
            """
            INSERT INTO adaylar (ad_soyad, email, telefon, deneyim, egitim, skill, test_skoru, etiket)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (ad_soyad, email, telefon, deneyim, egitim, skill, test_skoru, tahmin_sonucu),
        )
        baglanti.commit()
        baglanti.close()

        durum = "UYGUN" if tahmin_sonucu == 1 else "UYGUN DEĞİL"
        return jsonify({
            "basari": True,
            "sonuc_kodu": tahmin_sonucu,
            "mesaj": f"Sayın {ad_soyad}, değerlendirme sonucunuz: {durum}.",
            "olasilik_uygun": sonuc["olasilik_uygun"],
            "olasilik_uygun_degil": sonuc["olasilik_uygun_degil"],
            "aciklama": sonuc["aciklama"],
        })
    except ValueError as e:
        return jsonify({"basari": False, "mesaj": str(e)}), 400
    except Exception:
        return jsonify({"basari": False, "mesaj": "Sunucu hatası oluştu."}), 500


# --- Admin CRUD ---


@app.route("/api/adaylar", methods=["GET"])
@admin_required
def adaylar_liste():
    baglanti = get_db()
    imlec = baglanti.cursor()
    imlec.execute("SELECT * FROM adaylar ORDER BY kayit_tarihi DESC")
    kayitlar = [aday_to_dict(r) for r in imlec.fetchall()]
    baglanti.close()
    return jsonify({"basari": True, "adaylar": kayitlar})


@app.route("/api/adaylar/<int:aday_id>", methods=["GET"])
@admin_required
def aday_detay(aday_id):
    baglanti = get_db()
    imlec = baglanti.cursor()
    imlec.execute("SELECT * FROM adaylar WHERE id = ?", (aday_id,))
    kayit = aday_to_dict(imlec.fetchone())
    baglanti.close()
    if not kayit:
        return jsonify({"basari": False, "mesaj": "Kayıt bulunamadı."}), 404
    return jsonify({"basari": True, "aday": kayit})


@app.route("/api/adaylar/<int:aday_id>/aciklama", methods=["GET"])
@admin_required
def aday_aciklama(aday_id):
    baglanti = get_db()
    imlec = baglanti.cursor()
    imlec.execute("SELECT * FROM adaylar WHERE id = ?", (aday_id,))
    kayit = imlec.fetchone()
    baglanti.close()
    if not kayit:
        return jsonify({"basari": False, "mesaj": "Kayıt bulunamadı."}), 404

    sonuc = predict_and_explain(
        kayit["deneyim"], kayit["egitim"], kayit["skill"], kayit["test_skoru"]
    )
    return jsonify({
        "basari": True,
        "etiket": sonuc["etiket"],
        "olasilik_uygun": sonuc["olasilik_uygun"],
        "olasilik_uygun_degil": sonuc["olasilik_uygun_degil"],
        "aciklama": sonuc["aciklama"],
    })


@app.route("/api/adaylar", methods=["POST"])
@admin_required
def aday_ekle():
    try:
        veri = request.json or {}
        ad_soyad = veri.get("ad_soyad", "").strip()
        if not ad_soyad:
            return jsonify({"basari": False, "mesaj": "Ad soyad zorunludur."}), 400

        email = veri.get("email", "")
        telefon = veri.get("telefon", "")
        deneyim, egitim, skill, test_skoru = validate_ml_fields(veri)
        sonuc = predict_and_explain(deneyim, egitim, skill, test_skoru)

        baglanti = get_db()
        imlec = baglanti.cursor()
        imlec.execute(
            """
            INSERT INTO adaylar (ad_soyad, email, telefon, deneyim, egitim, skill, test_skoru, etiket)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                ad_soyad,
                email,
                telefon,
                deneyim,
                egitim,
                skill,
                test_skoru,
                sonuc["etiket"],
            ),
        )
        yeni_id = imlec.lastrowid
        baglanti.commit()
        baglanti.close()

        return jsonify({
            "basari": True,
            "mesaj": "Aday eklendi.",
            "id": yeni_id,
            "etiket": sonuc["etiket"],
        }), 201
    except ValueError as e:
        return jsonify({"basari": False, "mesaj": str(e)}), 400


@app.route("/api/adaylar/<int:aday_id>", methods=["PUT"])
@admin_required
def aday_guncelle(aday_id):
    try:
        veri = request.json or {}
        ad_soyad = veri.get("ad_soyad", "").strip()
        if not ad_soyad:
            return jsonify({"basari": False, "mesaj": "Ad soyad zorunludur."}), 400

        email = veri.get("email", "")
        telefon = veri.get("telefon", "")
        deneyim, egitim, skill, test_skoru = validate_ml_fields(veri)
        sonuc = predict_and_explain(deneyim, egitim, skill, test_skoru)

        baglanti = get_db()
        imlec = baglanti.cursor()
        imlec.execute(
            """
            UPDATE adaylar
            SET ad_soyad=?, email=?, telefon=?, deneyim=?, egitim=?, skill=?, test_skoru=?, etiket=?
            WHERE id=?
            """,
            (
                ad_soyad,
                email,
                telefon,
                deneyim,
                egitim,
                skill,
                test_skoru,
                sonuc["etiket"],
                aday_id,
            ),
        )
        if imlec.rowcount == 0:
            baglanti.close()
            return jsonify({"basari": False, "mesaj": "Kayıt bulunamadı."}), 404
        baglanti.commit()
        baglanti.close()

        return jsonify({
            "basari": True,
            "mesaj": "Aday güncellendi.",
            "etiket": sonuc["etiket"],
        })
    except ValueError as e:
        return jsonify({"basari": False, "mesaj": str(e)}), 400


@app.route("/api/adaylar/<int:aday_id>", methods=["DELETE"])
@admin_required
def aday_sil(aday_id):
    baglanti = get_db()
    imlec = baglanti.cursor()
    imlec.execute("DELETE FROM adaylar WHERE id = ?", (aday_id,))
    if imlec.rowcount == 0:
        baglanti.close()
        return jsonify({"basari": False, "mesaj": "Kayıt bulunamadı."}), 404
    baglanti.commit()
    baglanti.close()
    return jsonify({"basari": True, "mesaj": "Aday silindi."})


if __name__ == "__main__":
    app.run(debug=True)
