import gradio as gr


def rechnen(kosten, klicks, reservierungen):
    je_klick = round(kosten / klicks, 2)
    je_reservierung = round(kosten / reservierungen, 2)
    return je_klick, je_reservierung


with gr.Blocks() as demo:
    gr.Markdown("## Kennzahlen eines Werbekanals")
    with gr.Row():
        feld_kosten = gr.Number(label="Kosten in €")
        feld_klicks = gr.Number(label="Klicks")
        feld_reservierungen = gr.Number(label="Reservierungen")
    button = gr.Button("Berechnen")
    with gr.Row():
        feld_je_klick = gr.Number(label="€ je Klick")
        feld_je_reservierung = gr.Number(label="€ je Reservierung")

    button.click(
        fn=rechnen,
        inputs=[feld_kosten, feld_klicks, feld_reservierungen],
        outputs=[feld_je_klick, feld_je_reservierung],
    )

demo.launch()
