/* Round timer: rest presets + session programs (intervals, Friday circuit, Zone 2).
   Phases with secs = null are rep-based: the clock counts up, tap Next when done. */
(function () {
  const { $, h, P, TODAY, weekInfo, weekday } = window.P1;
  const C = 2 * Math.PI * 88;

  let program = [], i = 0, running = false, remaining = 0, elapsed = 0, lastTick = 0, raf = null, wakeLock = null, title = "";
  let audio = null;

  function beep(freq = 880, dur = 0.12, vol = 0.25) {
    if (!$("#timer-sound").checked) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = freq; o.type = "sine";
      g.gain.setValueAtTime(vol, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
      o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
    } catch { /* audio unavailable */ }
  }
  const fmt = (sec) => { sec = Math.max(0, Math.ceil(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; };

  /* ── Programs ── */
  function restProgram(secs, label) { return { title: label || `Rest ${fmt(secs)}`, phases: [{ label: "Rest", secs, kind: "easy" }] }; }
  function intervals(rounds) {
    const ph = [{ label: "Warm-up · 4 km/h · 4%", secs: 480, kind: "easy" }];
    for (let r = 1; r <= rounds; r++) {
      ph.push({ label: `Round ${r}/${rounds} · HARD · 12%`, secs: 180, kind: "hard" });
      if (r < rounds) ph.push({ label: `Easy · 4% · next: round ${r + 1}`, secs: 90, kind: "easy" });
    }
    ph.push({ label: "Cool-down · 4%", secs: 300, kind: "easy" });
    return { title: `Intervals — ${rounds} rounds`, phases: ph };
  }
  function circuit(rounds) {
    const ph = [];
    for (let r = 1; r <= rounds; r++) {
      const tag = `R${r}/${rounds}`;
      ph.push({ label: `${tag} · Jump rope`, secs: 40, kind: "hard" });
      ph.push({ label: `${tag} · Squats × 20`, secs: null, kind: "hard" });
      ph.push({ label: `${tag} · Push-ups × 15`, secs: null, kind: "hard" });
      ph.push({ label: `${tag} · Sprawls × 8`, secs: null, kind: "hard" });
      ph.push({ label: `${tag} · Mountain climbers × 30`, secs: null, kind: "hard" });
      ph.push({ label: `${tag} · Shadowbox, all four punches`, secs: 45, kind: "hard" });
      if (r < rounds) ph.push({ label: "Rest 30 s", secs: 30, kind: "easy" });
    }
    return { title: `Friday circuit — ${rounds} rounds`, phases: ph };
  }
  function zone2(main, label) {
    return { title: label, phases: [
      { label: "Warm-up · 4 km/h · 4%", secs: 300, kind: "easy" },
      { label: "Main · 4 km/h · 8% · talk test", secs: main * 60, kind: "hard" },
      { label: "Cool-down · 4%", secs: 300, kind: "easy" }
    ] };
  }
  function satMinutes(n) { return 45 + Math.round(((Math.min(n, 9) - 1) / 8) * 15 / 5) * 5; }

  /* ── Engine ── */
  function load(prog) {
    stop();
    program = prog.phases; title = prog.title; i = 0;
    remaining = program[0].secs ?? 0; elapsed = 0;
    ["#timer-toggle", "#timer-skip", "#timer-reset"].forEach((s) => ($(s).disabled = false));
    $("#timer-toggle").textContent = "Start";
    render();
  }
  function start() {
    if (!program.length) return;
    if (i >= program.length) { i = 0; remaining = program[0].secs ?? 0; elapsed = 0; }
    running = true; lastTick = performance.now();
    $("#timer-toggle").textContent = "Pause";
    $("#timer").classList.add("running");
    if ("wakeLock" in navigator) navigator.wakeLock.request("screen").then((w) => (wakeLock = w)).catch(() => {});
    beep(660, 0.08);
    loop();
  }
  function stop() {
    running = false; cancelAnimationFrame(raf);
    $("#timer-toggle").textContent = program.length && i < program.length ? "Resume" : "Start";
    $("#timer").classList.remove("running");
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
    render();
  }
  function next(auto) {
    i++;
    if (i >= program.length) {
      running = false; cancelAnimationFrame(raf);
      beep(988, 0.5, 0.3);
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      $("#timer-toggle").textContent = "Restart";
      $("#timer").classList.remove("running");
      if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
      render();
      return;
    }
    remaining = program[i].secs ?? 0; elapsed = 0;
    if (auto || running) { beep(program[i].kind === "hard" ? 1046 : 523, 0.35, 0.3); if (navigator.vibrate) navigator.vibrate(150); }
    render();
  }
  function loop() {
    if (!running) return;
    const now = performance.now(); const dt = (now - lastTick) / 1000; lastTick = now;
    const ph = program[i];
    if (ph.secs == null) elapsed += dt;
    else {
      const before = Math.ceil(remaining);
      remaining -= dt;
      const after = Math.ceil(remaining);
      if (after !== before && after <= 3 && after > 0) beep(740, 0.08);
      if (remaining <= 0) { next(true); }
    }
    render();
    raf = requestAnimationFrame(loop);
  }

  function render() {
    const ph = program[i];
    const done = program.length && i >= program.length;
    const root = $("#timer");
    root.classList.toggle("easy", !!ph && ph.kind === "easy");
    $("#timer-phase").textContent = done ? "Done" : ph ? ph.label : "Ready";
    $("#timer-time").textContent = done ? "0:00" : ph ? (ph.secs == null ? fmt(elapsed) : fmt(remaining)) : "0:00";
    const nx = program[i + 1];
    $("#timer-next").textContent = done ? title + " — complete" : ph && ph.secs == null ? "Tap Next when the set is done" : nx ? `Next: ${nx.label}` : ph ? "Last phase" : "Pick a preset";
    const frac = !ph || done ? (done ? 1 : 0) : ph.secs == null ? (elapsed % 60) / 60 : 1 - remaining / ph.secs;
    $("#timer-prog").style.strokeDashoffset = String(C * (1 - frac));
    $("#timer-skip").textContent = ph && ph.secs == null ? "Next" : "Skip";
    // plan chips
    const list = $("#timer-plan");
    if (list.dataset.title !== title || list.children.length !== program.length) {
      list.dataset.title = title;
      list.replaceChildren(...program.map((p) => h("li", { text: p.secs == null ? p.label.replace(/^R\d+\/\d+ · /, "") : `${p.label.split(" · ")[0]} ${fmt(p.secs)}` })));
    }
    [...list.children].forEach((li, k) => { li.className = k < i ? "done" : k === i && !done ? "cur" : ""; });
    // mini timer
    const mini = $("#mini-timer");
    if (mini) {
      mini.hidden = !(running || (ph && !done && (remaining > 0 || elapsed > 0) && i > 0));
      mini.querySelector("b").textContent = $("#timer-time").textContent;
      mini.querySelector("span").textContent = done ? "Done" : ph ? ph.label.split(" · ")[0] : "";
    }
  }

  function presets() {
    const rest = [[180, "3:00"], [150, "2:30"], [120, "2:00"], [90, "1:30"], [60, "1:00"], [45, "0:45"], [30, "0:30"]];
    $("#rest-presets").replaceChildren(...rest.map(([sec, l]) => h("button", { class: "chip", type: "button", text: l, onclick: (e) => { mark(e.target); load(restProgram(sec)); start(); } })));
    const wk = weekInfo(TODAY) || P.weeks[0];
    const n = wk.n;
    $("#timer-week").textContent = `· week ${n} (${wk.type})`;
    const sess = [
      ["Thu intervals · " + wk.intervals + " rounds", () => intervals(wk.intervals)],
      [wk.fri ? `Fri circuit · ${wk.fri} rounds` : "Fri circuit · none (light week)", () => circuit(wk.fri || 3), !wk.fri],
      ["Tue Zone 2 · 40 min", () => zone2(40, "Zone 2 — 40 min")],
      [`Sat long Zone 2 · ${satMinutes(n)} min`, () => zone2(satMinutes(n), `Long Zone 2 — ${satMinutes(n)} min`)]
    ];
    $("#session-presets").replaceChildren(...sess.map(([l, fn, off]) => h("button", { class: "chip", type: "button", text: l, disabled: off || null, onclick: (e) => { mark(e.target); load(fn()); } })));
  }
  function mark(btn) { document.querySelectorAll("#timer .chip.on").forEach((b) => b.classList.remove("on")); btn.classList.add("on"); }

  function init() {
    presets();
    $("#timer-toggle").addEventListener("click", () => (running ? stop() : start()));
    $("#timer-skip").addEventListener("click", () => next(false));
    $("#timer-reset").addEventListener("click", () => { stop(); i = 0; remaining = program[0]?.secs ?? 0; elapsed = 0; $("#timer-toggle").textContent = "Start"; render(); });
    const mini = h("button", { id: "mini-timer", class: "mini-timer", hidden: true, onclick: () => document.getElementById("timer").scrollIntoView({ behavior: "smooth", block: "center" }) }, h("span"), h("b"));
    document.body.append(mini);
    render();
  }

  window.Timer = {
    init, load, start, intervals, circuit, zone2, satMinutes, restProgram,
    rest(secs, label) { load(restProgram(secs, label)); start(); }
  };
})();
