"""Kapitel 3: Feiertage ohne Internetzugriff und Modell prüfen."""
import io
import json
import urllib.error

import pytest

from beispiele.morgenrot_agent.agent import root_agent
from beispiele.morgenrot_agent.tools import feiertage


def eintrag(datum, name, gebiete=None, typen=None):
    return {
        "date": datum,
        "name": name,
        "nationalHoliday": gebiete is None,
        "subdivisionCodes": gebiete,
        "holidayTypes": typen or ["Public"],
    }


BEISPIEL = [
    eintrag("2026-01-01", "New Year's Day"),
    eintrag("2026-01-06", "Epiphany", ["DE-BW", "DE-BY", "DE-ST"]),
    eintrag("2026-05-01", "Labour Day"),
    eintrag("2026-05-14", "Ascension Day"),
    eintrag("2026-05-24", "Pentecost", ["DE-BB"]),
    eintrag("2026-05-25", "Whit Monday"),
]


def antwort(daten, land="DE"):
    def urlopen(anfrage, timeout):
        assert timeout == 10
        assert anfrage.get_header("User-agent") == "gwa26-agent"
        assert anfrage.full_url == f"https://nagerholidays.com/api/v4/Holidays/{land}/2026"
        return io.BytesIO(json.dumps(daten).encode())
    return urlopen


def test_feiertage_liste(monkeypatch):
    monkeypatch.setattr("urllib.request.urlopen", antwort(BEISPIEL))
    f = feiertage("de", 2026)
    assert f["feiertage"][0] == {"datum": "2026-01-01", "name": "New Year's Day", "gebiet": "ganzes Land"}
    assert f["feiertage"][1]["gebiet"] == ["DE-BW", "DE-BY", "DE-ST"]
    assert len(f["feiertage"]) == len(BEISPIEL)
    assert f["quelle"].endswith("/DE/2026")


def test_feiertage_bundesland(monkeypatch):
    monkeypatch.setattr("urllib.request.urlopen", antwort(BEISPIEL))
    bw = feiertage("DE", 2026, "de-bw")["feiertage"]
    bb = feiertage("DE", 2026, "DE-BB")["feiertage"]
    assert [t["datum"] for t in bw if t["datum"].startswith("2026-05")] == [
        "2026-05-01", "2026-05-14", "2026-05-25"
    ]
    assert any(t["name"] == "Epiphany" for t in bw)
    assert any(t["name"] == "Pentecost" for t in bb)


def test_feiertage_typen(monkeypatch):
    daten = [
        eintrag("2026-05-01", "National Holiday"),
        eintrag("2026-05-04", "Saint Florian's Day", ["AT-4"], ["School"]),
        eintrag("2026-05-10", "Test", typen=["Observance"]),
        eintrag("2026-05-11", "Test", typen=["Bank", "Public"]),
    ]
    monkeypatch.setattr("urllib.request.urlopen", antwort(daten, "AT"))
    f = feiertage("AT", 2026, "AT-4")
    assert [tag["datum"] for tag in f["feiertage"]] == ["2026-05-01", "2026-05-11"]


@pytest.mark.parametrize("daten", [[], {}, [{}], [eintrag("2026-05-24", "Pentecost", [])]])
def test_feiertage_unbrauchbare_antwort(monkeypatch, daten):
    monkeypatch.setattr("urllib.request.urlopen", antwort(daten))
    assert "fehler" in feiertage("DE", 2026)


@pytest.mark.parametrize("region", ["AT-4", "DE-XX", "BW"])
def test_feiertage_falsche_region(monkeypatch, region):
    monkeypatch.setattr("urllib.request.urlopen", antwort(BEISPIEL))
    assert "fehler" in feiertage("DE", 2026, region)


def test_feiertage_dienst_aus(monkeypatch):
    def kaputt(anfrage, timeout):
        raise urllib.error.URLError("Name or service not known")
    monkeypatch.setattr("urllib.request.urlopen", kaputt)
    f = feiertage("DE", 2026)
    assert "fehler" in f and "nicht erreichbar" in f["fehler"]


def test_feiertage_unbekanntes_land(monkeypatch):
    def unbekannt(anfrage, timeout):
        raise urllib.error.HTTPError(anfrage.full_url, 404, "Unknown country code", {}, None)
    monkeypatch.setattr("urllib.request.urlopen", unbekannt)
    f = feiertage("XX", 2026)
    assert "404" in f["fehler"]
    assert f["quelle"].endswith("/XX/2026")


def test_agent_hat_beide_werkzeuge():
    assert feiertage in root_agent.tools
    assert "feiertage" in root_agent.instruction
