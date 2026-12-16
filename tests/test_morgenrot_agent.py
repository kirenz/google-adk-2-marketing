from beispiele.morgenrot_agent.agent import root_agent
from beispiele.morgenrot_agent.tools import kennzahlen


def test_kennzahlen_suche():
    k = kennzahlen("Suchanzeigen")
    assert k["klickrate_prozent"] == 4.0
    assert k["klickpreis_eur"] == 0.6
    assert k["conversion_rate_prozent"] == 12.5
    assert k["kosten_je_reservierung_eur"] == 4.8


def test_kennzahlen_instagram():
    k = kennzahlen("instagram")
    assert k["klickrate_prozent"] == 0.8
    assert k["klickpreis_eur"] == 0.18
    assert k["conversion_rate_prozent"] == 4.25
    assert k["kosten_je_reservierung_eur"] == 4.24


def test_unbekannter_kanal():
    k = kennzahlen("TikTok")
    assert "fehler" in k
    assert k["kanaele"] == ["Suchanzeigen", "Instagram"]


def test_agent_hat_werkzeug():
    assert root_agent.name == "morgenrot_agent"
    assert kennzahlen in root_agent.tools


def test_instruction_enthaelt_kontext_und_regeln():
    text = root_agent.instruction
    assert "27 Euro" in text  # aus kontext/unternehmen.md
    assert "Persona: Lena" in text
    assert "Positionierung" in text
    assert "Gewinnen (Acquisition)" in text  # aus kontext/zielgruppe.md
    assert "Annahme:" in text  # Regel aus AGENTS.md
    assert "{" not in text  # ADK liest {name} als Platzhalter


def test_workflow_bericht():
    import asyncio
    from beispiele.laufen import einmal
    from beispiele.morgenrot_workflow.agent import root_agent as workflow
    bericht = asyncio.run(einmal(workflow, "Bericht"))
    assert "| Instagram | 0,80 % | 0,18 € | 4,25 % | 4,24 € |" in bericht
    assert "Günstigster Kanal je Reservierung: Instagram" in bericht


def test_null_reservierungen_verhindern_vollstaendigen_bericht(tmp_path, monkeypatch):
    from beispiele.morgenrot_agent import tools
    from beispiele.morgenrot_workflow.agent import berichten

    csv = tmp_path / "kampagne.csv"
    csv.write_text(
        "kanal,kosten_eur,impressionen,klicks,reservierungen\nInstagram,216,150000,1200,0\n",
        encoding="utf-8",
    )
    monkeypatch.setattr(tools, "DATEN", csv)
    ergebnis = kennzahlen("Instagram")
    assert "fehler" in ergebnis
    assert "Kein vollständiger Vergleich" in next(berichten([ergebnis])).content.parts[0].text
