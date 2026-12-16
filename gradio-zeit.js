// Beide Simulationen laufen vollständig im Browser.
(() => {
  function simulation(root, title, steps, scene, footnote) {
    root.classList.add("gr-sim");
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", title);
    root.innerHTML = `
      <div class="gr-kopf">
        <strong>${title}</strong>
        <button type="button" class="gr-start">Start</button>
      </div>
      <div class="gr-skala" role="group" aria-label="Schritt wählen">
        ${steps.map(([mark, label]) => `<button type="button">
          <span>${mark}</span>${label}
        </button>`).join("")}
      </div>
      ${scene}
      <div class="gr-status" role="status" aria-atomic="true"></div>
      <small>${footnote}</small>`;

    const play = root.querySelector(".gr-start");
    const ticks = root.querySelectorAll(".gr-skala button");
    const status = root.querySelector(".gr-status");
    const parts = root.querySelectorAll("[data-ab]");
    const duration = 2000;
    let index = 0;
    let timer = null;
    let remaining = duration;
    let endTime;

    function show(i, running) {
      clearTimeout(timer);
      timer = null;
      if (i !== index) remaining = duration;
      index = i;
      const done = i === steps.length - 1;
      root.dataset.phase = i;
      const call = root.querySelector(".gr-argument");
      if (call) call.textContent = i < 2 ? "name" : '"Lena"';
      ticks.forEach((tick, n) => {
        if (n === i) tick.setAttribute("aria-current", "step");
        else tick.removeAttribute("aria-current");
        tick.classList.toggle("gr-erreicht", n <= i);
      });
      parts.forEach(part => {
        const pending = i < Number(part.dataset.ab);
        part.classList.toggle("gr-spaeter", pending);
        if (pending && part.tagName === "DETAILS") part.open = false;
      });
      status.textContent = steps[i][2];
      if (running && !done) {
        endTime = performance.now() + remaining;
        timer = setTimeout(() => show(i + 1, true), remaining);
      }
      play.textContent = done ? "Wiederholen" : running ? "Pause" : i || remaining < duration ? "Weiter" : "Start";
    }

    ticks.forEach((tick, i) => tick.addEventListener("click", () => show(i, false)));
    play.addEventListener("click", () => {
      if (timer !== null) {
        remaining = Math.max(0, endTime - performance.now());
        show(index, false);
      } else {
        show(index === steps.length - 1 ? 0 : index, true);
      }
    });
    root.querySelector(".gr-klick")?.addEventListener("click", () => show(1, true));
    show(0, false);
  }

  document.querySelectorAll("[data-gradio-weg]").forEach(root => {
    simulation(root, "Vom Namen zur Begrüßung", [
      ["1", "Eingabe", "Im Browser steht „Lena“ im Feld Name. Der Button löst den Aufruf aus."],
      ["2", "Klick", "Der Klick auf „Begrüßen“ schickt den Text aus dem Eingabefeld an den Gradio-Server."],
      ["3", "Funktion", "Der Server ruft begruessen mit dem Wert „Lena“ auf. Python setzt den Namen in den Text ein."],
      ["4", "Ausgabe", "Gradio überträgt den Rückgabewert in das Feld „Begrüßung“ im Browser."]
    ], `
      <div class="gr-weg">
        <div class="gr-fenster">
          <strong>Frontend <small>Browser</small></strong>
          <div class="gr-felder">
            <div><small>Name</small><span class="gr-blau">Lena</span></div>
            <button type="button" class="gr-klick">Begrüßen</button>
            <div><small>Begrüßung</small><span class="gr-gruen" data-ab="3">Hallo, Lena!</span></div>
          </div>
        </div>
        <div class="gr-transfer" aria-hidden="true">
          <span data-ab="1"></span><span data-ab="3"></span>
        </div>
        <div class="gr-fenster">
          <strong>Backend <small>Python</small></strong>
          <div class="gr-felder">
            <div><small>Funktion</small><code>begruessen(<span class="gr-blau gr-argument">name</span>)</code></div>
            <code>return f"Hallo, {name}!"</code>
            <div><small>Rückgabewert</small><code class="gr-gruen" data-ab="2">"Hallo, Lena!"</code></div>
          </div>
        </div>
      </div>`, "Simulation · Browser und Gradio-Server laufen hier auf demselben Rechner.");
  });

  function chat(keyword, first, call) {
    return `
      <div class="gr-fenster">
        <strong><code>${keyword} "", verlauf</code></strong>
        <div class="gr-chat">
          <div class="gr-frage" data-ab="${first}">Was kostet eine Reservierung über Instagram?</div>
          <details data-ab="${call}">
            <summary>Werkzeug: kennzahlen</summary>
            <code>{'kanal': 'Instagram'}</code>
          </details>
          <div data-ab="3">Bei Instagram kostet eine Reservierung rund <strong>4,24&nbsp;€.</strong></div>
        </div>
      </div>`;
  }

  document.querySelectorAll("[data-gradio-zeit]").forEach(root => {
    simulation(root, "Wann erscheint was im Chat?", [
      ["0 s", "Frage", "Die App übernimmt die Frage. Mit yield erscheint sie sofort im Chat. Mit return bleibt der Chat vorerst leer."],
      ["2 s", "Aufruf", "Das Modell fordert das Werkzeug kennzahlen an. Mit yield erscheint die Klappbox mit dem Argument."],
      ["4 s", "Ergebnis", "ADK übergibt das Werkzeugergebnis an das Modell. Die App gibt es nicht aus. Beide Chats bleiben unverändert."],
      ["6 s", "Antwort", "Mit return erscheinen alle drei Nachrichten auf einmal. Mit yield kommt jetzt nur noch die Antwort dazu."]
    ], `
      <div class="gr-chats">
        ${chat("return", 3, 3)}
        ${chat("yield", 0, 1)}
      </div>`, "Simulation mit Beispielzeiten · 216 € ÷ 51 Reservierungen · Quelle: daten/kampagne.csv");
  });
})();
