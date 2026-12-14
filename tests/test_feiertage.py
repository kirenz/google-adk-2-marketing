"""Kapitel 3: das Werkzeug feiertage, ohne Netz geprüft (urlopen wird ersetzt)."""
import io
import json
import urllib.error

from beispiele.morgenrot_agent.agent import root_agent
from beispiele.morgenrot_agent.tools import feiertage

BEISPIEL = [
    {"date": "2026-01-01", "name": "New Year's Day", "countryCode": "DE", "subdivisionCodes": None},
    {"date": "2026-01-06", "name": "Epiphany", "countryCode": "DE", "subdivisionCodes": ["DE-BW", "DE-BY", "DE-ST"]},
]


def antwort(daten):
    def urlopen(anfrage, timeout):
        assert timeout == 10
        assert anfrage.get_header("User-agent") == "gwa26-agent"
        assert anfrage.full_url == "https://nagerholidays.com/api/v4/Holidays/DE/2026"
        return io.BytesIO(json.dumps(daten).encode())
    return urlopen


def test_feiertage_liste(monkeypatch):
    monkeypatch.setattr("urllib.request.urlopen", antwort(BEISPIEL))
    f = feiertage("de", 2026)
    assert f["feiertage"][0] == {"datum": "2026-01-01", "name": "New Year's Day", "gebiet": "ganzes Land"}
    assert f["feiertage"][1]["gebiet"] == ["DE-BW", "DE-BY", "DE-ST"]
    assert f["quelle"].endswith("/DE/2026")


def test_feiertage_leere_liste(monkeypatch):
    monkeypatch.setattr("urllib.request.urlopen", antwort([]))
    assert "fehler" in feiertage("DE", 2026)


def test_feiertage_dienst_aus(monkeypatch):
    def kaputt(anfrage, timeout):
        raise urllib.error.URLError("Name or service not known")
    monkeypatch.setattr("urllib.request.urlopen", kaputt)
    f = feiertage("DE", 2026)
    assert "fehler" in f and "nicht erreichbar" in f["fehler"]


def test_agent_hat_beide_werkzeuge():
    assert feiertage in root_agent.tools
    assert "feiertage" in root_agent.instruction
