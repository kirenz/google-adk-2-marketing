import gradio as gr


def begruessen(name):
    return f"Hallo, {name}!"


with gr.Blocks() as demo:
    eingabe = gr.Textbox(label="Name")
    knopf = gr.Button("Begrüßen")
    ausgabe = gr.Textbox(label="Begrüßung")

    knopf.click(
        fn=begruessen,
        inputs=eingabe,
        outputs=ausgabe,
    )

demo.launch()
