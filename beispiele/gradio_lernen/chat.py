import gradio as gr


def antworten(nachricht, verlauf):
    verlauf.append({"role": "user", "content": nachricht})
    antwort = f"Sie haben gefragt: {nachricht}"
    verlauf.append({"role": "assistant", "content": antwort})
    return "", verlauf


with gr.Blocks() as demo:
    chatbot = gr.Chatbot(label="Chat")
    eingabe = gr.Textbox(label="Ihre Frage")

    eingabe.submit(
        fn=antworten,
        inputs=[eingabe, chatbot],
        outputs=[eingabe, chatbot],
    )

demo.launch()
