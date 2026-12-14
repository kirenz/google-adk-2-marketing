"""Kapitel 4, Schritte 1 bis 3: die drei Lerndateien bauen ihre Oberfläche und rechnen richtig."""
import importlib

import gradio as gr

# Die Lerndateien enden mit demo.launch(); beim Import im Test darf kein Server starten.
gr.Blocks.launch = lambda self, *args, **kwargs: None


def test_hallo_begruesst():
    hallo = importlib.import_module("beispiele.gradio_lernen.hallo")
    assert hallo.begruessen("Lena") == "Hallo, Lena!"
    assert isinstance(hallo.demo, gr.Blocks)


def test_rechner_liefert_morgenrot_zahlen():
    rechner = importlib.import_module("beispiele.gradio_lernen.kennzahlen")
    assert rechner.rechnen(216, 1200, 51) == (0.18, 4.24)
    assert rechner.rechnen(384, 640, 80) == (0.6, 4.8)


def test_chat_haengt_frage_und_echo_an():
    chat = importlib.import_module("beispiele.gradio_lernen.chat")
    feld, verlauf = chat.antworten("Hallo", [])
    assert feld == ""
    assert verlauf == [
        {"role": "user", "content": "Hallo"},
        {"role": "assistant", "content": "Sie haben gefragt: Hallo"},
    ]
