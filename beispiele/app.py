"""Der Morgenrot-Agent als App im Browser: uv run python -m beispiele.app"""
from dotenv import load_dotenv

# vor dem Import des Agenten, denn agent.py liest das Modell schon beim Laden
load_dotenv()

import gradio as gr
from google.adk.runners import InMemoryRunner
from google.genai import types

from beispiele.morgenrot_agent.agent import root_agent

APP = "morgenrot_app"
NUTZER = "lokal"
runner = InMemoryRunner(agent=root_agent, app_name=APP)


async def antworten(nachricht: str, verlauf: list, request: gr.Request):
    """Gibt die Nachricht an den Agenten weiter, zeigt Werkzeugaufrufe und Antwort."""
    # eine Sitzung je Browser-Tab, damit der Agent den Verlauf kennt
    sitzung = request.session_hash
    ids = {"app_name": APP, "user_id": NUTZER, "session_id": sitzung}
    if not await runner.session_service.get_session(**ids):
        await runner.session_service.create_session(**ids)

    ausgabe = []
    frage = types.Content(role="user", parts=[types.Part(text=nachricht)])
    async for event in runner.run_async(
        user_id=NUTZER, session_id=sitzung, new_message=frage
    ):
        for aufruf in event.get_function_calls():
            ausgabe.append(gr.ChatMessage(
                role="assistant",
                content=str(aufruf.args),
                metadata={"title": f"Werkzeug: {aufruf.name}"},
            ))
            yield ausgabe
        if event.content and event.is_final_response():
            text = "".join(teil.text or "" for teil in event.content.parts or [])
            if text:
                ausgabe.append(gr.ChatMessage(role="assistant", content=text))
                yield ausgabe


demo = gr.ChatInterface(
    antworten,
    title="Morgenrot: Auswertung der Werbekanäle",
    description="Fragen zu den Werbekanälen der Rösterei Morgenrot. "
                "Die Antworten kommen vom Agenten aus Kapitel 1.",
    examples=[
        "Welcher Kanal ist günstiger je Reservierung?",
        "Wie hoch ist die Klickrate bei Instagram?",
    ],
)

if __name__ == "__main__":
    demo.launch()
