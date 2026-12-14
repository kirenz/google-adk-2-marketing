"""Kapitel 4: die Gradio-App mit einem Ersatzmodell, ohne API-Schlüssel und ohne Browser."""
import asyncio
import importlib
from types import SimpleNamespace
from typing import AsyncGenerator

from google.adk import Agent
from google.adk.models.base_llm import BaseLlm
from google.adk.models.llm_response import LlmResponse
from google.adk.runners import InMemoryRunner
from google.genai import types
import gradio as gr
import pytest

from beispiele.morgenrot_agent.tools import kennzahlen

# app.py endet mit demo.launch(); beim Import im Test darf kein Server starten.
gr.Blocks.launch = lambda self, *args, **kwargs: None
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

    async def ereignisse(tab):
        s = await runner.session_service.get_session(app_name=app.APP, user_id=app.NUTZER, session_id=tab)
        return len(s.events)
    assert asyncio.run(ereignisse("tab-1")) == 2 * asyncio.run(ereignisse("tab-2"))


def test_app_mit_workflow(monkeypatch):
    from beispiele.morgenrot_workflow.agent import root_agent as workflow
    monkeypatch.setattr(app, "runner", InMemoryRunner(agent=workflow, app_name=app.APP))
    ausgabe = alles("Bericht", "tab-w")
    assert "Günstigster Kanal je Reservierung: Instagram" in ausgabe[-1]["content"]
