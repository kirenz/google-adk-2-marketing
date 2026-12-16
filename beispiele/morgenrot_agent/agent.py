"""Der erste Agent: ein Modell, eine Instruction mit Kontext, ein Werkzeug."""
import os
from pathlib import Path

from dotenv import load_dotenv
from google.adk import Agent

from .tools import feiertage, kennzahlen

load_dotenv()

PROJEKT = Path(__file__).resolve().parents[2]


def lies(pfad: str) -> str:
    """Liest eine Textdatei aus dem Projektordner, z. B. kontext/unternehmen.md."""
    return (PROJEKT / pfad).read_text(encoding="utf-8")


root_agent = Agent(
    name="morgenrot_agent",
    model=os.getenv("GEMINI_MODEL", "gemini-flash-latest"),
    description="Wertet die Werbekanäle der Rösterei Morgenrot aus.",
    instruction=f"""
Rolle: Du unterstützt die Gründerinnen der Rösterei Morgenrot bei der Auswertung ihrer Werbung.
Aufgabe: Beantworte Fragen zu den Werbekanälen.
Werkzeug: Rechne nie selbst. Rufe für jede Kennzahl das Werkzeug kennzahlen auf.
Für Feiertage rufe feiertage mit Land, Jahr und bei Bedarf dem Regionscode auf.
Nenne nur passende Einträge für den angefragten Zeitraum und die Quelle.
Wenn ein Werkzeug einen Fehler meldet, erkläre ihn und ergänze keine eigenen Zahlen oder Termine.
Ausgabe: höchstens fünf Sätze. Bei Kennzahlen folgen eine Tabelle und die Quelle aus der Rückgabe.

{lies("kontext/unternehmen.md")}
{lies("kontext/zielgruppe.md")}
{lies("kontext/positionierung.md")}
{lies("kontext/aarrr-stufe.md")}
{lies("AGENTS.md")}
""",
    tools=[kennzahlen, feiertage],
)
