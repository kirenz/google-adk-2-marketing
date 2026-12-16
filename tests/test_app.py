"""Kapitel 4: die Gradio-App mit einem Ersatzmodell, ohne API-Schlüssel und ohne Browser."""
import asyncio
import importlib
from types import SimpleNamespace
from typing import AsyncGenerator
from unittest.mock import patch

from google.adk import Agent, Event
from google.adk.models.base_llm import BaseLlm
from google.adk.models.llm_response import LlmResponse
from google.adk.runners import InMemoryRunner
from google.genai import types
import gradio as gr

from beispiele.morgenrot_agent.tools import kennzahlen

# app.py endet mit demo.launch(); beim Import im Test darf kein Server starten.
with patch.object(gr.Blocks, "launch"):
    app = importlib.import_module("beispiele.app")


class Ersatzmodell(BaseLlm):
    """Ruft beim ersten Mal kennzahlen auf und antwortet danach mit der Klickrate."""
    model: str = "ersatz"

    async def generate_content_async(self, llm_request, stream=False) -> AsyncGenerator[LlmResponse, None]:
        letzte = llm_request.contents[-1].parts[0]
        if letzte.function_response:
            r = letzte.function_response.response
            teil = types.Part(text=f"Klickrate {r['klickrate_prozent']} %, Quelle: {r['quelle']}")
        else:
            teil = types.Part(function_call=types.FunctionCall(name="kennzahlen", args={"kanal": "Instagram"}))
        yield LlmResponse(content=types.Content(role="model", parts=[teil]))


def alles(nachricht, tab):
    async def sammeln():
        letzte = []
        async for feld, verlauf in app.antworten(nachricht, [], SimpleNamespace(session_hash=tab)):
            assert feld == ""
            letzte = verlauf
        return letzte
    return asyncio.run(sammeln())


def test_app_zeigt_werkzeug_und_antwort(monkeypatch):
    agent = Agent(name="morgenrot_agent", model=Ersatzmodell(), instruction="Test", tools=[kennzahlen])
    monkeypatch.setattr(app, "runner", InMemoryRunner(agent=agent, app_name=app.APP))
    ausgabe = alles("Klickrate Instagram?", "tab-1")
    assert ausgabe[0] == {"role": "user", "content": "Klickrate Instagram?"}
    assert ausgabe[1].metadata["title"] == "Werkzeug: kennzahlen"
    assert "Instagram" in ausgabe[1].content
    assert ausgabe[-1]["content"] == "Klickrate 0.8 %, Quelle: daten/kampagne.csv"


def test_app_eine_sitzung_je_tab(monkeypatch):
    agent = Agent(name="morgenrot_agent", model=Ersatzmodell(), instruction="Test", tools=[kennzahlen])
    runner = InMemoryRunner(agent=agent, app_name=app.APP)
    monkeypatch.setattr(app, "runner", runner)
    alles("erste Frage", "tab-1")
    alles("zweite Frage", "tab-1")
    alles("andere Frage", "tab-2")

    async def fragen(tab):
        s = await runner.session_service.get_session(app_name=app.APP, user_id=app.NUTZER, session_id=tab)
        return [e.content.parts[0].text for e in s.events if e.author == "user"]

    assert asyncio.run(fragen("tab-1")) == ["erste Frage", "zweite Frage"]
    assert asyncio.run(fragen("tab-2")) == ["andere Frage"]


def test_app_mit_workflow(monkeypatch):
    from beispiele.morgenrot_workflow.agent import root_agent as workflow
    monkeypatch.setattr(app, "runner", InMemoryRunner(agent=workflow, app_name=app.APP))
    ausgabe = alles("Bericht", "tab-w")
    assert "Günstigster Kanal je Reservierung: Instagram" in ausgabe[-1]["content"]


def test_nur_sichtbare_teile_der_finalen_antwort(monkeypatch):
    async def events(**kwargs):
        yield Event(author="agent", partial=True, content=types.Content(parts=[types.Part(text="Entwurf")]))
        yield Event(author="agent", content=types.Content(parts=[]))
        yield Event(author="agent", content=types.Content(parts=[
            types.Part(text="Intern", thought=True),
            types.Part(text="Instagram "),
            types.Part(inline_data=types.Blob(mime_type="image/png", data=b"bild")),
            types.Part(text="4,24 €"),
        ]))
        yield Event(author="agent")

    monkeypatch.setattr(app.runner, "run_async", events)
    ausgabe = alles("Kosten?", "tab-mehrteilig")
    assert ausgabe[1:] == [{"role": "assistant", "content": "Instagram 4,24 €"}]


def test_hinweis_bei_fehlender_textantwort(monkeypatch):
    async def events(**kwargs):
        yield Event(author="agent", content=types.Content())
        yield Event(author="agent", content=types.Content(parts=[types.Part(text=" ")]))
        yield Event(author="agent", content=types.Content(parts=[types.Part(text="Intern", thought=True)]))

    monkeypatch.setattr(app.runner, "run_async", events)
    ausgabe = alles("Kosten?", "tab-leer")
    assert ausgabe[1:] == [{"role": "assistant", "content": "Der Agent hat keine Textantwort geliefert."}]
