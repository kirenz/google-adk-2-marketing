"""Werkzeuge des Morgenrot-Agenten: einfache Python-Funktionen."""
import csv
import json
import re
import urllib.error
import urllib.request
from pathlib import Path

DATEN = Path(__file__).resolve().parents[2] / "daten" / "kampagne.csv"


def kennzahlen(kanal: str) -> dict:
    """Berechnet die Kennzahlen eines Werbekanals aus daten/kampagne.csv.

    Args:
        kanal: Name des Kanals, genau wie in der Spalte kanal, z. B. "Suchanzeigen" oder "Instagram".

    Returns:
        Ein Dictionary mit Klickrate (CTR) und Conversion-Rate in Prozent, Klickpreis (CPC)
        und Kosten je Reservierung in Euro. Bei unbekanntem Kanal oder
        fehlender Rechengrundlage enthält es den Schlüssel "fehler".
    """
    with DATEN.open(encoding="utf-8") as datei:
        zeilen = list(csv.DictReader(datei))
    for zeile in zeilen:
        if zeile["kanal"].lower() == kanal.strip().lower():
            kosten = float(zeile["kosten_eur"])
            impressionen = int(zeile["impressionen"])
            klicks = int(zeile["klicks"])
            reservierungen = int(zeile["reservierungen"])
            if min(impressionen, klicks, reservierungen) <= 0:
                return {
                    "fehler": "Für alle vier Kennzahlen müssen Impressionen, Klicks und Reservierungen positiv sein.",
                    "kanal": zeile["kanal"],
                    "quelle": "daten/kampagne.csv",
                }
            return {
                "kanal": zeile["kanal"],
                "klickrate_prozent": round(klicks / impressionen * 100, 2),
                "klickpreis_eur": round(kosten / klicks, 2),
                "conversion_rate_prozent": round(reservierungen / klicks * 100, 2),
                "kosten_je_reservierung_eur": round(kosten / reservierungen, 2),
                "quelle": "daten/kampagne.csv",
            }
    return {"fehler": f"Kanal {kanal!r} nicht gefunden.", "kanaele": [z["kanal"] for z in zeilen]}


def feiertage(land: str, jahr: int, region: str = "") -> dict:
    """Liefert öffentliche Feiertage im angegebenen Jahr laut Nager.Holidays.

    Args:
        land: Ländercode, z. B. "DE", "AT" oder "CH".
        jahr: Jahr als Zahl, z. B. 2026.
        region: Bei Fragen zu einer Region deren Code, z. B. "DE-BW"
            für Baden-Württemberg. Leer lassen für die gesamte Liste.

    Returns:
        Ein Dictionary mit Quelle und Feiertagen oder einer Fehlermeldung.
    """
    land = land.strip().upper()
    region = region.strip().upper()
    url = f"https://nagerholidays.com/api/v4/Holidays/{land}/{jahr}"
    if not re.fullmatch("[A-Z]{2}", land) or not 1000 <= jahr <= 9999:
        return {"fehler": "Ländercode und Jahr prüfen.", "quelle": url}
    if region and not re.fullmatch(land + "-[A-Z0-9]{1,3}", region):
        return {"fehler": "Regionscode prüfen, z. B. DE-BW.", "quelle": url}

    bundeslaender = "BB BE BW BY HB HE HH MV NI NW RP SH SL SN ST TH".split()
    if land == "DE" and region and region[3:] not in bundeslaender:
        return {"fehler": "Unbekanntes Bundesland.", "quelle": url}

    anfrage = urllib.request.Request(url, headers={"User-Agent": "gwa26-agent"})
    try:
        with urllib.request.urlopen(anfrage, timeout=10) as antwort:
            daten = json.load(antwort)
        if not isinstance(daten, list) or not daten:
            return {"fehler": "Keine Feiertagsliste erhalten.", "quelle": url}

        liste = []
        for tag in daten:
            if not isinstance(tag["holidayTypes"], list):
                return {"fehler": "Feiertagstypen fehlen.", "quelle": url}
            if "Public" not in tag["holidayTypes"]:
                continue
            if tag["nationalHoliday"]:
                gebiet = "ganzes Land"
            else:
                gebiet = tag["subdivisionCodes"]
                if not isinstance(gebiet, list) or not gebiet:
                    return {"fehler": "Region fehlt in der Antwort.", "quelle": url}
                if region and region not in gebiet:
                    continue
            liste.append({"datum": tag["date"], "name": tag["name"], "gebiet": gebiet})
        return {"feiertage": liste, "quelle": url}
    except urllib.error.HTTPError as fehler:
        return {"fehler": f"Nager.Holidays meldet HTTP {fehler.code}.", "quelle": url}
    except urllib.error.URLError as fehler:
        return {"fehler": f"Nager.Holidays nicht erreichbar: {fehler.reason}", "quelle": url}
    except OSError:
        return {"fehler": "Nager.Holidays ist nicht erreichbar.", "quelle": url}
    except (ValueError, KeyError, TypeError):
        return {"fehler": "Unerwartetes Datenformat von Nager.Holidays.", "quelle": url}
