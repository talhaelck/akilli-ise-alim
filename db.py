import os
import sqlite3

DB_YOLU = os.path.join("database", "ise_alim.db")


def get_db():
    baglanti = sqlite3.connect(DB_YOLU)
    baglanti.row_factory = sqlite3.Row
    return baglanti


def satir_dict(satir):
    if satir is None:
        return None
    return dict(satir)
