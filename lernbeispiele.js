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

  function paar(title, sub, content, hint) {
    const card = block("div", "lern-panel");
    card.append(block("small", "", sub), block("strong", "", title), content, block("span", "", hint));
    return card;
  }

  function oberflaechen(root) {
    root.append(block("strong", "", "Was kostet eine Reservierung?"));
    auswahl(root, "Beispielkanal", ["Instagram", "Suchanzeigen"], (result, i) => {
      const kanal = i ? "Suchanzeigen" : "Instagram";
      const preis = i ? "4,80" : "4,24";
      const zeile = block("div", "lern-paar");
      const log = block("code", "lern-detail", '"kosten_je_reservierung_eur":\n' + (i ? "4.8" : "4.24"));
      const antwort = block("span", "lern-detail", preis + " € je Reservierung");
      zeile.append(
        paar("adk web", "Entwicklung", log, "Die Events enthalten die Rückgabe des Werkzeugs. Hier steht ein Ausschnitt."),
        paar("Gradio-App", "Auswertung", antwort, "Im Chat stehen die Klappbox zum Aufruf und die formulierte Antwort.")
      );
      result.replaceChildren(block("code", "station", 'root_agent  →  kennzahlen("' + kanal + '")'), zeile,
        block("small", "", "Schematischer Vergleich mit den Werten aus daten/kampagne.csv"));
    });
  }

  function rechnen(root) {
    const felder = block("div", "lern-felder");
    const namen = ["kosten", "klicks", "reservierungen"];
    const inputs = ["Kosten in €", "Klicks", "Reservierungen"].map((titel, i) => {
      const label = block("label", "", titel);
      const feld = block("input", "");
      feld.type = "number";
      feld.min = i ? "1" : "0";
      feld.step = i ? "1" : "0.01";
      feld.required = true;
      feld.defaultValue = ["216", "1200", "51"][i];
      label.append(feld);
      felder.append(label);
      return feld;
    });
    const controls = block("div", "auswahl");
    const swap = block("button", "", "Klicks und Reservierungen tauschen");
    const reset = block("button", "", "Zurücksetzen");
    swap.type = reset.type = "button";
    controls.append(swap, reset);
    const result = block("div", "ergebnis");
    result.setAttribute("role", "status");
    let verkehrt = false;
    const geld = n => n.toFixed(2).replace(".", ",") + " €";
    const zahl = n => n.toLocaleString("de-DE");
    function zeige() {
      const reihe = verkehrt ? [0, 2, 1] : [0, 1, 2];
      swap.setAttribute("aria-pressed", verkehrt);
      const code = block("code", "station", "inputs=[" + reihe.map(i => "feld_" + namen[i]).join(", ") + "]");
      result.replaceChildren(code);
      if (inputs.some(feld => !feld.validity.valid || feld.valueAsNumber > Number.MAX_SAFE_INTEGER)) {
        result.append(block("span", "befund", "Alle drei Felder brauchen Zahlen. Kosten ab 0 mit höchstens zwei Nachkommastellen, Klicks und Reservierungen als ganze Zahlen ab 1."));
        return;
      }
      const [kosten, klicks, reservierungen] = reihe.map(i => inputs[i].valueAsNumber);
      const paarung = block("div", "lern-paar");
      [klicks, reservierungen].forEach((wert, i) => {
        const quelle = reihe[i + 1] === 1 ? "Klicks" : "Reservierungen";
        const panel = paar(geld(kosten / wert), i ? "Je Reservierung" : "Je Klick",
          block("code", "lern-zuordnung", quelle + " → " + namen[i + 1]),
          zahl(kosten) + " ÷ " + zahl(wert));
        panel.classList.toggle("lern-vertauscht", verkehrt);
        paarung.append(panel);
      });
      result.append(paarung, block("span", "", verkehrt
        ? "Die Zahlen sind gültig. Python rechnet weiter, obwohl der Parameter klicks die Zahl der Reservierungen erhält."
        : "Der zweite Wert geht an klicks, der dritte an reservierungen. Die Ausgabe behält ihre Reihenfolge."));
    }
    inputs.forEach(feld => feld.addEventListener("input", zeige));
    swap.addEventListener("click", () => { verkehrt = !verkehrt; zeige(); });
    reset.addEventListener("click", () => {
      inputs.forEach(feld => { feld.value = feld.defaultValue; });
      verkehrt = false;
      zeige();
    });
    root.append(block("small", "", "Rechner im Buch · Die Ergebnisse aktualisieren sich bei jeder Änderung."), felder, controls, result);
    zeige();
  }

  function faelle(root) {
    const typen = ["Rechner", "Workflow", "Agent"];
    const fragen = [
      ["Für einen einzelnen Beitrag liegen drei Zahlen vor. Ein Klick soll daraus zwei Preise berechnen.", 0,
        "Der Rechner übernimmt drei feste Werte aus den Feldern. Ein Klick startet die Formel.",
        "Hier genügen drei Eingabefelder und eine feste Formel."],
      ["Jeden Montag soll eine Tabelle für alle Kanäle aus der CSV-Datei entstehen.", 1,
        "Ein Zeitplan startet den Workflow. Er liest die Datei, berechnet die Kennzahlen und erstellt die Tabelle.",
        "Die Schritte stehen fest. Der Bericht soll auch entstehen, wenn niemand die App öffnet."],
      ["Mal geht es um den Klickpreis, mal um eine Reservierung. Aus einer freien Frage soll das System den Kanal und das passende Werkzeug ableiten.", 2,
        "Der Agent wertet die Frage aus. Das Modell entscheidet, welches Werkzeug es mit welchen Argumenten anfordert.",
        "Je nach Frage muss das System erst entscheiden, welches Werkzeug und welche Argumente passen."]
    ];
    const geloest = new Set();
    const status = block("small", "", "0 von 3 Fällen gelöst");
    fragen.forEach(([frage, korrekt, ja, nein], n) => {
      const fall = block("div", "selbsttest");
      fall.append(block("strong", "", frage));
      auswahl(fall, frage, typen, (result, i) => {
        const richtig = i === korrekt;
        result.textContent = richtig ? "Richtig. " + ja : "Noch einmal prüfen. " + nein;
        result.classList.toggle("geloest", richtig);
        if (richtig) geloest.add(n);
        else geloest.delete(n);
        status.textContent = geloest.size + " von 3 Fällen gelöst";
      }, null);
      root.append(fall);
    });
    status.setAttribute("role", "status");
    root.append(status);
  }

  function rueckgabe(root) {
    root.append(block("code", "", "outputs=[eingabe, chatbot]"));
    auswahl(root, "Rückgabe der Funktion antworten", ["return verlauf", 'return "", verlauf'], (result, ok) => {
      const zeile = block("div", "lern-paar");
      zeile.append(
        paar("eingabe", "1. Ausgabe", block("code", "lern-detail", ok ? '""' : "verlauf[0]"),
          ok ? "Das Textfeld wird geleert." : "Die erste Nachricht „Hallo“ geht an das Textfeld."),
        paar("chatbot", "2. Ausgabe", block("code", "lern-detail", ok ? "verlauf" : "verlauf[1]"),
          ok ? "Die Liste enthält „Hallo“ und „Sie haben gefragt: Hallo“." : "Nur die zweite Nachricht „Sie haben gefragt: Hallo“ geht an den Chat.")
      );
      result.replaceChildren(zeile, block("span", "befund", ok
        ? "Beide Ausgaben passen. Der Chat zeigt Frage und Echo."
        : "Formatfehler. Gradio verteilt die beiden Listeneinträge auf die Ausgaben. Der Chat erwartet eine Liste und erhält ein einzelnes Dictionary."));
    });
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

  const lessons = {vergleich, agent, workflow, api, gradio, oberflaechen, rechnen, faelle, rueckgabe, pruefen};
  document.querySelectorAll("[data-lesson]").forEach(root => lessons[root.dataset.lesson](root));
})();
