"""Der Morgenrot-Agent als App im Browser: uv run python -m beispiele.app

Im eigenen Projekt liegt app.py neben my_agent. Dort heißen die beiden Zeilen
load_dotenv("my_agent/.env") und from my_agent.agent import root_agent.
"""
from dotenv import load_dotenv

load_dotenv()

import gradio as gr
from google.adk.runners import InMemoryRunner
from google.genai import types

from beispiele.morgenrot_agent.agent import root_agent

APP = "morgenrot_app"
NUTZER = "lokal"
runner = InMemoryRunner(agent=root_agent, app_name=APP)


async def antworten(nachricht, verlauf, request: gr.Request):
    sitzung = request.session_hash
    vorhanden = await runner.session_service.get_session(
        app_name=APP, user_id=NUTZER, session_id=sitzung
    )
    if not vorhanden:
        await runner.session_service.create_session(
            app_name=APP, user_id=NUTZER, session_id=sitzung
        )

    verlauf.append({"role": "user", "content": nachricht})
    yield "", verlauf

    frage = types.Content(
        role="user", parts=[types.Part(text=nachricht)]
    )
    async for event in runner.run_async(
        user_id=NUTZER, session_id=sitzung, new_message=frage
    ):
        for aufruf in event.get_function_calls():
            verlauf.append(gr.ChatMessage(
                role="assistant",
                content=str(aufruf.args),
                metadata={"title": f"Werkzeug: {aufruf.name}"},
            ))
            yield "", verlauf
        if event.is_final_response() and event.content:
            antwort = event.content.parts[0].text
            verlauf.append({"role": "assistant", "content": antwort})
            yield "", verlauf


with gr.Blocks() as demo:
    gr.Markdown("# Morgenrot: Auswertung der Werbekanäle")
    chatbot = gr.Chatbot(label="Chat", height=450)
    eingabe = gr.Textbox(label="Ihre Frage")
    gr.Examples(
        ["Welcher Kanal ist günstiger je Reservierung?"],
        inputs=eingabe,
    )

    eingabe.submit(
        fn=antworten,
        inputs=[eingabe, chatbot],
        outputs=[eingabe, chatbot],
    )

demo.launch()
