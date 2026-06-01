import os
import pandas as pd

OZELLIKLER = ["deneyim", "egitim", "skill", "test_skoru"]
OZELLIK_ETIKET = {
    "deneyim": "Deneyim yılı",
    "egitim": "Eğitim seviyesi",
    "skill": "Yetenek (skill) sayısı",
    "test_skoru": "Test skoru",
}
EGITIM_METIN = {1: "Lisans", 2: "Yüksek Lisans", 3: "Doktora"}


def _yukle_istatistikler():
    csv_yolu = os.path.join("data", "ise_alim_veri.csv")
    df = pd.read_csv(csv_yolu)
    uygun = df[df["etiket"] == 1]
    uygun_degil = df[df["etiket"] == 0]
    return {
        "uygun": uygun[OZELLIKLER].mean().to_dict(),
        "uygun_degil": uygun_degil[OZELLIKLER].mean().to_dict(),
    }


ISTATISTIKLER = _yukle_istatistikler()


def _deger_metin(ozellik, deger):
    if ozellik == "egitim":
        return EGITIM_METIN.get(int(deger), str(deger))
    return str(int(deger) if deger == int(deger) else round(deger, 1))


def _fark_skoru(ozellik, deger, etiket):
    """Uygun sınıf ortalamasından ne kadar uzak (olumsuz için pozitif skor)."""
    uygun_ort = ISTATISTIKLER["uygun"][ozellik]
    if etiket == 0:
        return uygun_ort - deger
    return deger - ISTATISTIKLER["uygun_degil"][ozellik]


def aciklama_olustur(deneyim, egitim, skill, test_skoru, etiket, olasilik_uygun, olasilik_uygun_degil):
    degerler = {
        "deneyim": deneyim,
        "egitim": egitim,
        "skill": skill,
        "test_skoru": test_skoru,
    }
    guven = olasilik_uygun if etiket == 1 else olasilik_uygun_degil
    guven_yuzde = round(guven * 100)

    if etiket == 1:
        ozet = f"Model adayı uygun buldu (%{guven_yuzde} güven)."
    else:
        ozet = f"Model adayı uygun bulmadı (%{guven_yuzde} güven)."

    skorlar = []
    for oz in OZELLIKLER:
        deger = degerler[oz]
        uygun_ort = ISTATISTIKLER["uygun"][oz]
        fark = _fark_skoru(oz, deger, etiket)
        skorlar.append((oz, deger, uygun_ort, fark))

    skorlar.sort(key=lambda x: abs(x[3]), reverse=True)

    olumsuz = []
    olumlu = []
    for oz, deger, uygun_ort, fark in skorlar[:4]:
        etiket_adi = OZELLIK_ETIKET[oz]
        deger_s = _deger_metin(oz, deger)
        ort_s = _deger_metin(oz, uygun_ort)

        if etiket == 0 and fark > 0.05:
            if oz == "egitim":
                olumsuz.append(
                    f"{etiket_adi} ({deger_s}), uygun adayların ortalamasının ({ort_s}) altında."
                )
            else:
                olumsuz.append(
                    f"{etiket_adi} ({deger_s}), uygun adayların ortalamasının (~{ort_s}) altında."
                )
        elif etiket == 1 and fark > 0.05:
            if oz == "egitim":
                olumlu.append(
                    f"{etiket_adi} ({deger_s}), uygun aday profiline uygun (ortalama: {ort_s})."
                )
            else:
                olumlu.append(
                    f"{etiket_adi} ({deger_s}), uygun aday profiline uygun (ortalama: ~{ort_s})."
                )

    return {
        "ozet": ozet,
        "olumsuz_faktorler": olumsuz,
        "olumlu_faktorler": olumlu,
    }
