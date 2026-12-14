"""Werkzeuge des Morgenrot-Agenten: einfache Python-Funktionen."""
import csv
import json
import urllib.request
from pathlib import Path

DATEN = Path(__file__).resolve().parents[2] / "daten" / "kampagne.csv"


def kennzahlen(kanal: str) -> dict:
    """Berechnet die Kennzahlen eines Werbekanals aus daten/kampagne.csv.

    Args:
        kanal: Name des Kanals, genau wie in der Spalte kanal, z. B. "Suchanzeigen" oder "Instagram".

    Returns:
        Ein Dictionary mit Klickrate (CTR) und Conversion-Rate in Prozent, Klickpreis (CPC)
        und Kosten je Reservierung in Euro. Ist der Kanal unbekannt, enthält es den Schlüssel
        "fehler" und die Liste der vorhandenen Kanäle.
    """
    with DATEN.open(encoding="utf-8") as datei:
        zeilen = list(csv.DictReader(datei))
    for zeile in zeilen:
        if zeile["kanal"].lower() == kanal.strip().lower():
            kosten = float(zeile["kosten_eur"])
            impressionen = int(zeile["impressionen"])
            klicks = int(zeile["klicks"])
            reservierungen = int(zeile["reservierungen"])
            return {
                "kanal": zeile["kanal"],
                "klickrate_prozent": round(klicks / impressionen * 100, 2),
                "klickpreis_eur": round(kosten / klicks, 2),
                "conversion_rate_prozent": round(reservierungen / klicks * 100, 2),
                "kosten_je_reservierung_eur": round(kosten / reservierungen, 2),
                "quelle": "daten/kampagne.csv",
            }
    return {"fehler": f"Kanal {kanal!r} nicht gefunden.", "kanaele": [z["kanal"] for z in zeilen]}


def feiertage(land: str, jahr: int) -> dict:
    """Fragt die gesetzlichen Feiertage eines Landes bei Nager.Date ab.

    Args:
        land: Ländercode nach ISO 3166-1, z. B. "DE", "AT" oder "CH".
        jahr: Jahr als Zahl, z. B. 2026.

    Returns:
        Ein Dictionary mit der Liste "feiertage" (Datum, Name, Gebiet)
        und der Quelle. Ist der Dienst nicht erreichbar oder der
        Ländercode unbekannt, enthält es den Schlüssel "fehler".
    """
    url = f"https://nagerholidays.com/api/v4/Holidays/{land.upper()}/{jahr}"
    anfrage = urllib.request.Request(url, headers={"User-Agent": "gwa26-agent"})
    try:
        with urllib.request.urlopen(anfrage, timeout=10) as antwort:
            daten = json.load(antwort)
    except Exception as fehler:
        return {"fehler": f"Nager.Date nicht erreichbar oder Eingabe ungültig: {fehler}",
                "quelle": url}
    if not daten:
        return {"fehler": f"Keine Feiertage für {land} {jahr} gefunden.", "quelle": url}
    liste = [{"datum": f["date"], "name": f["name"],
              "gebiet": f.get("subdivisionCodes") or "ganzes Land"} for f in daten]
    return {"feiertage": liste, "quelle": url}
