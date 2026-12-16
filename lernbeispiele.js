// Lokale Beispiele ohne Modell- oder Netzwerkaufrufe.
(() => {
  const block = (tag, cls, text) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  function auswahl(root, label, options, update, initial = 0) {
    const buttons = block("div", "auswahl");
    buttons.setAttribute("role", "group");
    buttons.setAttribute("aria-label", label);
    const result = block("div", "ergebnis");
    result.setAttribute("aria-live", "polite");
    result.setAttribute("aria-atomic", "true");
    function select(i) {
      [...buttons.children].forEach((b, n) => b.setAttribute("aria-pressed", n === i));
      update(result, i);
    }
    options.forEach((text, i) => {
      const button = block("button", "", text);
      button.type = "button";
      button.addEventListener("click", () => select(i));
      buttons.append(button);
    });
    root.append(buttons, result);
    if (initial !== null) select(initial);
  }

  function quiz(root, question, answers, correct) {
    const box = block("div", "selbsttest");
    box.append(block("small", "", "Selbsttest"), block("strong", "", question));
    auswahl(box, question, answers.map(a => a[0]), (result, i) => {
      result.textContent = (i === correct ? "Richtig. " : "Noch einmal prüfen. ") + answers[i][1];
      result.classList.toggle("geloest", i === correct);
    }, null);
    root.append(box);
  }

  function weg(root, stations) {
    const steps = block("ol", "ablauf");
    stations.forEach(([label, text]) => {
      const item = block("li", "");
      item.append(block("small", "", label), block("span", "", text));
      steps.append(item);
    });
    root.append(steps);
  }

  function vergleich(root) {
    const channels = ["Suchanzeigen", "Instagram"];
    const metrics = [
      ["Klickpreis", "€", [384, 216], [640, 1200], ["€", "Klicks"],
        "Ein Klick auf Instagram kostet 70 % weniger als ein Klick auf eine Suchanzeige."],
      ["Conversion-Rate", "%", [80, 51], [640, 1200], ["Reservierungen", "Klicks"],
        "Bei Suchanzeigen liegt der Anteil der Klicks mit Reservierung um 8,25 Prozentpunkte höher."],
      ["Je Reservierung", "€", [384, 216], [80, 51], ["€", "Reservierungen"],
        "Auf Instagram kostet eine Reservierung rund 56 Cent weniger. Der Kostenvorteil sinkt von 70 % pro Klick auf knapp 12 % pro Reservierung."],
      ["Je Abo", "€", [384, 216], [null, null], ["€", "bezahlte Abos"],
        "Wie viele Reservierungen zu bezahlten Abos wurden, ist unbekannt. Die Kosten pro gewonnenem Abo lassen sich noch nicht vergleichen."]
    ];
    const format = new Intl.NumberFormat("de-DE", {minimumFractionDigits: 2, maximumFractionDigits: 2});
    const rows = channels.map(name => {
      const row = block("div", "kanal");
      row.append(block("strong", "", name), block("span", "rechnung"), block("b", "wert"), block("div", "balken"));
      return row;
    });
    const text = block("p", "befund");
    auswahl(root, "Kennzahl für den Kanalvergleich", metrics.map(m => m[0]), (result, i) => {
      const [, unit, numerator, denominator, labels, finding] = metrics[i];
      const values = numerator.map((v, j) => denominator[j] ? v / denominator[j] * (unit === "%" ? 100 : 1) : null);
      rows.forEach((row, j) => {
        const d = denominator[j]?.toLocaleString("de-DE") ?? "?";
        row.querySelector(".rechnung").textContent = numerator[j] + " " + labels[0] + " ÷ " + d + " " + labels[1] + (unit === "%" ? " × 100" : "");
        row.querySelector(".wert").textContent = values[j] === null ? "offen" : format.format(values[j]) + " " + unit;
        row.querySelector(".balken").style.setProperty("--anteil", (values[j] === null ? 0 : values[j] / Math.max(...values) * 100) + "%");
      });
      text.textContent = finding;
      if (!result.children.length) result.append(...rows, text);
    });
    root.append(block("small", "quelle", "Rösterei Morgenrot · Sechs Wochen Testwerbung · Fiktive Daten"));
  }

  function agent(root) {
    const stages = [
      ["Frage", "Was kostet eine Reservierung über Instagram?", "Die Frage nennt den Kanal und die gesuchte Kennzahl."],
      ["Modell", 'kennzahlen("Instagram")', "Die Instruction verlangt einen Werkzeugaufruf. Das Modell schlägt das Werkzeug und das Argument vor."],
      ["Werkzeug", "216 € ÷ 51 Reservierungen", "ADK führt die Python-Funktion aus. Sie liest die Instagram-Zeile aus daten/kampagne.csv und rechnet."],
      ["Rückgabe", "kosten_je_reservierung_eur = 4.24", "Die Funktion liefert dem Modell die Zahl mit Einheit und Quelle. Die übrigen Kennzahlen sind hier ausgeblendet."],
      ["Antwort", "Eine Reservierung kostet auf Instagram rund 4,24 €.", "Das Modell formuliert die Antwort. Die Zahl und die Einheit lassen sich mit der Rückgabe vergleichen."]
    ];
    auswahl(root, "Stationen eines Beispiellaufs", stages.map((s, i) => (i + 1) + " · " + s[0]), (result, i) => {
      result.replaceChildren(block("strong", "station", stages[i][1]), block("span", "", stages[i][2]));
    });
    quiz(root, "Welche Information belegt, dass die Funktion ausgeführt wurde?", [
      ["Die Instruction", "Die Instruction gibt vor, wie das Modell handeln soll."],
      ["Die Werkzeugrückgabe im Lauf", "Im Event-Protokoll stehen die Rückgabe und der zugehörige Aufruf."],
      ["Die richtige Zahl im Chat", "Das Modell könnte die Zahl aus einer vorherigen Nachricht übernommen haben."]
    ], 1);
  }

  function workflow(root) {
    auswahl(root, "Nachricht an beide Systeme", ["Was kostet eine Reservierung auf Instagram?", "Was verkauft Morgenrot?"], (result, i) => {
      result.replaceChildren();
      result.append(block("strong", "", "Agent · möglicher Verlauf"));
      weg(result, i ? [["Modell", "Kontext reicht aus"], ["Antwort", "Kaffee im Abo"]] :
        [["Modell", "Werkzeug nötig"], ["kennzahlen", "Instagram"], ["Antwort", "4,24 € je Reservierung"]]);
      result.append(block("strong", "", "Workflow · festgelegter Verlauf"));
      weg(result, [["laden", "Zwei CSV-Zeilen"], ["rechnen", "Beide Kanäle"], ["berichten", "Tabelle und Fazit"]]);
      result.append(block("p", "befund", "Der erste Knoten ignoriert die Nachricht. Bei unveränderter Datei bleibt der Bericht gleich."));
    });
    quiz(root, "Was passiert, wenn die Funktion pruefen nur in der Datei steht?", [
      ["Sie läuft automatisch.", "Eine Definition allein ruft die Funktion noch nicht auf."],
      ["Der Bericht bleibt gleich.", "Als eigener Schritt muss pruefen in diesem Beispiel in edges stehen."]
    ], 1);
  }

  function api(root) {
    const examples = [
      ['feiertage("DE", 2026, "DE-BW")', "Jahresliste für Deutschland", "1., 14. und 25. Mai", "Der 24. Mai steht in der Liste nur für Brandenburg (DE-BB)."],
      ['feiertage("XX", 2026)', "HTTP 404", "Fehler melden", "Die Anfrage liefert keine Feiertage. Der Ländercode muss geprüft werden."],
      ['feiertage("DE", 2026, "DE-BW")', "Zeitlimit überschritten", "Ausfall melden", "Der Dienst antwortet nicht. Der Agent kann keine Feiertage bestätigen."]
    ];
    auswahl(root, "Beispiel für einen API-Aufruf", ["Baden-Württemberg", "Falscher Ländercode", "Zeitüberschreitung"], (result, i) => {
      const [call, response, action, detail] = examples[i];
      result.replaceChildren(block("code", "station", call));
      weg(result, [["Anfrage", i === 1 ? "XX · 2026" : "DE · 2026"], ["Webdienst", response], ["Antwort für Mai", action]]);
      result.append(block("p", "befund", detail));
    });
    quiz(root, "Was bedeutet eine Zeitüberschreitung?", [
      ["Es gibt keine Feiertage.", "Eine ausbleibende Antwort enthält keine Aussage zur Anzahl der Feiertage."],
      ["Die Daten fehlen.", "Die Anfrage hat innerhalb des Zeitlimits kein Ergebnis geliefert."]
    ], 1);
  }

  function gradio(root) {
    const frame = block("a", "rechner");
    frame.href = "bilder/04-rechner.png";
    frame.target = "_blank";
    frame.rel = "noopener";
    frame.setAttribute("aria-label", "Rechner in Originalgröße öffnen (neuer Tab)");
    const image = block("img", "");
    image.src = frame.href;
    image.alt = "Gradio-Rechner mit 216 Euro, 1.200 Klicks und 51 Reservierungen. Ergebnis 0,18 Euro je Klick und 4,24 Euro je Reservierung.";
    frame.append(image);
    const states = [
      ["Eingaben", "inputs=[feld_kosten, feld_klicks, feld_reservierungen]", "Die Reihenfolge ordnet 216 den Kosten, 1.200 den Klicks und 51 den Reservierungen zu."],
      ["Klick", "button.click(fn=rechnen, …)", "Der Klick startet rechnen(216, 1200, 51). Die Funktion gibt zwei Werte zurück."],
      ["Ausgaben", "outputs=[feld_je_klick, feld_je_reservierung]", "Der erste Wert steht links, der zweite rechts. Das ergibt 0,18 € pro Klick und 4,24 € pro Reservierung."]
    ];
    auswahl(root, "Zuordnung von Code und Oberfläche", states.map(s => s[0]), (result, i) => {
      frame.dataset.zone = i;
      result.replaceChildren(frame, block("code", "station", states[i][1]), block("span", "", states[i][2]));
    });
    quiz(root, "Was zeigt das Feld „€ je Klick“, wenn nur Klicks und Reservierungen in inputs vertauscht sind?", [
      ["0,18 €", "Die Funktion bekommt jetzt 51 als Klickzahl."],
      ["4,24 €", "Die Funktion teilt 216 durch 51. Gradio ordnet die Werte nach Position zu."],
      ["Fehlermeldung", "Beide Werte sind gültige Zahlen, obwohl sie an der falschen Position stehen."]
    ], 1);
  }

  function pruefen(root) {
    weg(root, [["Aufruf", 'kennzahlen("Instagram")'], ["Rückgabe", "4,24 € je Reservierung"], ["Agentenantwort", "4,24 € je gewonnenem Abo"]]);
    quiz(root, "Wo entsteht der Fehler?", [
      ["Im Aufruf", "Der Kanal ist richtig. Welche Einheit steht in der Rückgabe?"],
      ["In der Rechnung", "216 € für 51 Reservierungen ergeben rund 4,24 € je Reservierung."],
      ["In der Antwort", "Der Agent macht aus einer Reservierung ein bezahltes Abo. Die Zahl stimmt, die Einheit ist falsch."]
    ], 2);
  }

  // Quarto setzt für einklappbare Hinweise einen div als Auslöser ein.
  document.querySelectorAll('div.callout-header[data-bs-toggle="collapse"]').forEach(header => {
    header.setAttribute("role", "button");
    header.tabIndex = 0;
    header.removeAttribute("aria-label");
    header.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        header.click();
      }
    });
  });

  const lessons = {vergleich, agent, workflow, api, gradio, pruefen};
  document.querySelectorAll("[data-lesson]").forEach(root => lessons[root.dataset.lesson](root));
})();
