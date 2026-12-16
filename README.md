# Google ADK 2 im Marketing

Deutsches Quarto-Buch mit lauffähigen Beispielen zu Google ADK 2 (google-adk 2.13.0, Python 3.13). Durchgehender Fall ist die erfundene Rösterei Morgenrot.

[Das Buch lesen](https://kirenz.github.io/google-adk-2-marketing/)

## Lokal starten

```bash
uv sync
cp .env.example .env      # eigenen Gemini-Schlüssel eintragen
uv run pytest             # prüft die Werkzeuge ohne Schlüssel
uv run adk web beispiele  # startet die Oberfläche
uv run python -m beispiele.app  # Kapitel 4: der Agent als Gradio-App
```

## Buch bauen

`quarto preview` zeigt das Buch unter `http://localhost:4203`. Beim Push auf `main` veröffentlicht die GitHub Action das Buch auf dem Branch `gh-pages`. Die Python-Beispiele werden beim Rendern nicht ausgeführt.

## Aufbau

- `kapitel/`: ein Kapitel je Datei
- `beispiele/`: Beispielagent, Workflow, Gradio-App und drei Lerndateien
- `daten/`: erfundene Daten des Falls
- `tests/`: prüft Werkzeuge, Workflow und App ohne Modellzugriff
- `lernbeispiele.js`: interaktive Beispiele und Selbsttests mit lokalen Daten
- `docs-theme.scss` und `docs-theme-dark.scss`: Buchfassung des Docs-Themes aus Generative AI & Web Analytics. Ergänzungen für die Lernbeispiele stehen in `styles.css`.

Die Navigation folgt dem Semesterprojekt. Kapitel 4 kommt vor Kapitel 3, damit die App schon mit dem ersten Werkzeug entsteht. Die Kapitelnummern und URLs bleiben für die Verweise auf den Kursseiten erhalten.
