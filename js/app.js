/* App: renders every section from PLAN + stored logs, and wires the inputs. */
(function () {
  const X = window.P1;
  const { P, TODAY, $, $$, h, short, long, dm, weekOf, weekInfo, dayIndex, weekday, inPhase, addDays, diffDays, toast } = X;
  let cur = X.inPhase(TODAY) ? TODAY : TODAY < P.startDate ? TODAY : P.endDate; // the day shown in Today + Log

  const STATUS_ICON = { good: "✓", warn: "!", info: "i", crit: "!" };
  const icon = (st) => h("span", { class: `alert-ico s-${st}`, "aria-hidden": "true", text: STATUS_ICON[st] || "i" });
  const alert = (st, title, body, extra) => h("div", { class: `alert ${st}` }, icon(st), h("div", null, h("strong", { text: title }), body ? h("p", { text: body }) : null, extra || null));
  const fmtRest = (s) => (s >= 60 ? `${Math.floor(s / 60)}${s % 60 ? ":" + String(s % 60).padStart(2, "0") : ""} min` : `${s} s`);

  /* Day plan with first-five-days overrides */
  function dayPlan(date) {
    const base = P.days[weekday(date)];
    const o = P.firstDays[date] || {};
    return { ...base, am: o.am || base.am, pm: o.pm || base.pm, special: o.note, baseline: o.baseline };
  }
  const videoFor = (id) => X.state.videos[id] || (P.defaultVideos && P.defaultVideos[id] && P.defaultVideos[id].id) || null;
  const isPinned = (id) => !!X.state.videos[id];

  /* ───────── Hero ───────── */
  function renderHero() {
    const w = X.currentWeight();
    const now = w ?? P.startWeight;
    const lost = P.startWeight - now;
    const toGo = now - P.goalWeight;
    const wk = weekInfo(TODAY);
    let dayTxt, dayNote;
    if (TODAY < P.startDate) { const n = diffDays(TODAY, P.startDate); dayTxt = h("span", null, String(n), h("small", { text: n === 1 ? "day" : "days" })); dayNote = "until Wednesday 9 December"; }
    else if (TODAY > P.endDate) { dayTxt = h("span", null, "82", h("small", { text: "/ 82" })); dayNote = "Phase 1 complete"; }
    else { dayTxt = h("span", null, String(dayIndex(TODAY)), h("small", { text: `/ ${X.totalDays}` })); dayNote = `Week ${wk.n} · ${wk.type}`; }
    const stat = (label, val, note) => h("div", { class: "hstat" }, h("span", { class: "hstat-label mono", text: label }), h("div", { class: "hstat-value" }, val), h("span", { class: "hstat-note", text: note }));
    $("#hero-stats").replaceChildren(
      stat("Current", h("span", null, now.toFixed(1), h("small", { text: "kg" })), w != null ? `Last weigh-in ${short(X.latest("weight").date)}` : "Starting weight (plan)"),
      lost >= 0
        ? stat("Lost", h("span", null, lost.toFixed(1), h("small", { text: "kg" })), "since 87.5 kg")
        : stat("Up", h("span", null, Math.abs(lost).toFixed(1), h("small", { text: "kg" })), "over 87.5 kg — water, most likely"),
      stat("To go", h("span", null, Math.max(0, toGo).toFixed(1), h("small", { text: "kg" })), "to 80 kg"),
      stat(TODAY < P.startDate ? "Starts in" : "Day", dayTxt, dayNote));

    const pct = (v) => Math.max(0, Math.min(100, ((P.startWeight - v) / (P.startWeight - P.goalWeight)) * 100));
    const rail = $("#hero-rail");
    const fill = h("div", { class: "rail-fill" });
    const you = h("div", { class: "rail-you", title: `${now.toFixed(1)} kg` });
    rail.replaceChildren(
      h("div", { class: "rail-track" }, fill),
      ...P.checkpoints.map((c, i) => {
        const mid = (c.lo + c.hi) / 2;
        const last = i === P.checkpoints.length - 1;
        return h("div", { class: `rail-tick${last ? " end" : ""}`, style: `left:${pct(mid)}%` }, h("span", { class: "mono" }, h("span", { class: "d", text: `${c.label.replace("Sun ", "")} · ` }), c.display || `${c.lo}–${c.hi}`));
      }),
      you,
      h("div", { class: "rail-ends mono" }, h("span", { text: "87.5" }), h("span", { text: "" })));
    requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = pct(now) + "%"; you.style.left = pct(now) + "%"; }));
    you.style.left = "0%";

    $("#nav-chip").textContent = TODAY < P.startDate ? `Starts in ${diffDays(TODAY, P.startDate)}d` : TODAY > P.endDate ? "Phase 1 done" : `Day ${dayIndex(TODAY)}/${X.totalDays} · Wk ${wk.n}`;
  }

  function renderMarquee() {
    const items = P.remember.map((t, i) => h("span", { class: "marquee-item" }, h("span", { class: "mono", text: String(i + 1).padStart(2, "0") }), t));
    const dup = items.map((n) => { const c = n.cloneNode(true); c.setAttribute("aria-hidden", "true"); return c; });
    $("#marquee").replaceChildren(...items, ...dup);
  }

  /* ───────── Today ───────── */
  function renderAlerts() {
    const box = $("#day-alerts"); const out = [];
    const l = X.log(cur) || {};
    const wk = weekInfo(cur);
    if (cur < P.startDate) out.push(alert("info", `Phase 1 starts ${long(P.startDate)}`, "Before eating that morning: toilet → weigh → waist at the navel → front and side photo. Then eat."));
    if (cur > P.endDate) out.push(alert("good", "Phase 1 is complete", "Two weeks at maintenance, then Phase 2 (~80 → ~74 kg)."));
    const plan = inPhase(cur) ? dayPlan(cur) : null;
    if (plan && plan.special) out.push(alert("info", cur === P.startDate ? "Baseline day" : "Note for today", plan.special));
    if (wk && wk.n === 1) out.push(alert("info", "Week 1 is calibration", "Every load this week is finding your numbers after the break, not testing them."));
    if (wk && wk.type === "Light") out.push(alert("info", `Light week ${wk.n}`, "Half the sets, same weights, no Friday conditioning block, 3 interval rounds, no hard sparring. Calories and protein stay the same. You will feel lazy — that means it is working."));
    if (typeof l.sleep === "number" && l.sleep < 6 && X.sessionsExpected(cur) === 2) out.push(alert("warn", "Under 6 hours sleep — no afternoon session", "Not postponed. Morning only today."));
    const yest = X.log(addDays(cur, -1)) || {};
    if (l.joints || yest.joints) out.push(alert("warn", "Joints aching — drop the afternoon session for two days", "Shins, Achilles, knees or elbows — not the muscles. That's the early warning, and it comes before soreness does."));
    if (cur >= "2027-01-25" && cur < P.ramadan.from) out.push(alert("info", "Ramadan starts around 8 February", "If you're fasting, tell your coach before 8 February — those weeks switch to one session a day at maintenance.", h("a", { href: "#ramadan", class: "small", text: "See the fasting plan →" })));
    if (cur >= P.ramadan.from && cur <= P.ramadan.to) out.push(alert("info", "Ramadan — if you're fasting", "One session a day, maintenance calories, still 5 palms (2 at iftar, 1 later, 2 at sahur), 3+ litres from iftar to sahur.", h("a", { href: "#ramadan", class: "small", text: "Full fasting plan →" })));
    if (weekday(cur) === 0 && inPhase(cur)) out.push(alert("good", "Weigh-in day", "Toilet → weigh → waist → write both down → then eat.", h("a", { href: "#log", class: "small", text: "Log weight and waist →" })));
    box.replaceChildren(...out);
  }

  function renderToday() {
    const wk = weekInfo(cur);
    $("#day-date").textContent = long(cur);
    $("#day-meta").textContent = cur < P.startDate ? `${diffDays(cur, P.startDate)} days before Phase 1` : cur > P.endDate ? "After Phase 1" : `Day ${dayIndex(cur)} / ${X.totalDays} · Week ${wk.n} · ${wk.type} · ${P.days[weekday(cur)].load}`;
    $("#day-today").hidden = cur === TODAY;
    renderAlerts();

    const tlCard = $("#today-timeline-card");
    const sess = $("#today-sessions");
    if (!inPhase(cur)) {
      tlCard.hidden = true;
      sess.replaceChildren(h("div", { class: "card empty-day" },
        h("div", { class: "big", text: cur < P.startDate ? `${diffDays(cur, P.startDate)} days` : "Done." }),
        h("p", { text: cur < P.startDate ? "Prep now so Wednesday runs itself: 2 dozen eggs (boil 6 now, 6 on Wednesday), UHT milk, tahu, tempe, ayam dada, ikan. Find a shoelace, a pen and a ruler for the waist measurement." : "Phase 1 is finished. Two weeks at maintenance, then Phase 2." }),
        cur < P.startDate ? h("div", { class: "btn-row", style: "justify-content:center;margin-top:20px" }, h("button", { class: "pill-btn", type: "button", text: "Preview day 1 →", onclick: () => setDay(P.startDate) })) : null));
      renderTargets();
      return;
    }
    tlCard.hidden = false;
    const plan = dayPlan(cur);
    const l = X.log(cur) || {};

    // Timeline
    const tl = l.tl || [];
    const nowIdx = cur === X.realToday ? (() => { const t = new Date(); const hm = `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`; let k = -1; plan.timeline.forEach(([tm], i) => { if (/^\d/.test(tm) && tm <= hm) k = i; }); return k; })() : -1;
    $("#timeline").replaceChildren(...plan.timeline.map(([tm, what], i) => h("li", { class: `tl-item${i === nowIdx ? " now" : ""}` },
      h("label", null,
        h("input", { type: "checkbox", checked: tl[i] || null, onchange: (e) => { const L = X.ensureLog(cur); L.tl = (L.tl || []).slice(); L.tl[i] = e.target.checked; X.save(); updateTlCount(); } }),
        h("span", { class: "tl-time mono", text: tm }),
        h("span", { class: "tl-what", text: what })))));
    updateTlCount();

    const cards = [];
    // Morning
    if (plan.am) {
      const amCard = sessionCard("Morning · 09:30–11:00", plan.am, null, "am");
      if (weekday(cur) === 6 && plan.cardio) amCard.append(cardioBlock(plan.cardio, wk));
      if (weekday(cur) === 6) amCard.append(notes(plan.notes));
      if (weekday(cur) === 2) amCard.append(notes([plan.notes[0]]));
      cards.push(amCard);
    }
    // Afternoon
    if (plan.pm) {
      const pmCard = sessionCard("Afternoon · 17:00", plan.pm, null, "pm");
      if (plan.warmup) pmCard.append(h("div", { class: "sc-warm" }, h("b", { text: "Warm-up — 8 min. " }), plan.warmup));
      (plan.blocks || []).forEach((b) => {
        const accNote = b.items.some((it) => it.acc) && wk ? ` · accessories this week: ${wk.acc}` : "";
        pmCard.append(h("div", { class: "block-name mono", text: b.name + accNote }));
        b.items.forEach((it, k) => pmCard.append(exCard(it, k, wk)));
      });
      if (plan.cardio && weekday(cur) !== 6) pmCard.append(cardioBlock(plan.cardio, wk));
      if (plan.circuit) pmCard.append(circuitBlock(plan.circuit, wk));
      const pmNotes = weekday(cur) === 2 ? [plan.notes[1]] : plan.notes;
      pmCard.append(notes(pmNotes));
      cards.push(pmCard);
    }
    // Sunday
    if (!plan.am && !plan.pm) {
      cards.push(h("div", { class: "card session-card" },
        h("div", { class: "sc-top" }, h("span", { class: "sc-when mono", text: "All day" })),
        h("div", { class: "sc-title", text: "Complete rest" }),
        h("p", { class: "sc-sub", text: plan.sub }),
        notes(plan.notes),
        h("div", { class: "btn-row sc-start" }, h("a", { class: "pill-btn", href: "#log", text: "Log weigh-in" }))));
    }
    sess.replaceChildren(...cards);
    renderTargets();
  }
  function updateTlCount() {
    const plan = inPhase(cur) ? dayPlan(cur) : null; if (!plan) return;
    const tl = (X.log(cur) || {}).tl || [];
    $("#tl-count").textContent = `${tl.filter(Boolean).length}/${plan.timeline.length}`;
  }
  const notes = (list) => h("ul", { class: "sc-notes" }, (list || []).filter(Boolean).map((n) => h("li", { text: n })));

  function sessionCard(when, title, sub, key) {
    const l = X.log(cur) || {};
    const done = h("label", { class: "toggle small" }, h("input", { type: "checkbox", checked: l[key] || null, onchange: (e) => { X.setField(cur, key, e.target.checked || null); syncForm(); } }), h("span", { text: "Done" }));
    return h("div", { class: "card session-card" },
      h("div", { class: "sc-top" }, h("span", { class: "sc-when mono", text: when }), done),
      h("div", { class: "sc-title", text: title }),
      sub ? h("p", { class: "sc-sub", text: sub }) : null);
  }

  function exCard(item, k, wk) {
    const ex = P.exercises[item.id];
    let sets = item.sets;
    if (item.ladder && wk) sets = wk[item.ladder] === "—" ? item.sets : wk[item.ladder];
    const bodyweight = /bodyweight|own hand/.test(item.load);
    const L = X.log(cur) || {};
    const rec = (L.lifts && L.lifts[item.id]) || {};
    const advice = X.liftAdvice(item.id, cur);
    const setLift = (patch) => {
      const l = X.ensureLog(cur);
      l.lifts = l.lifts || {};
      const next = { ...(l.lifts[item.id] || {}), ...patch };
      Object.keys(next).forEach((key) => (next[key] == null || next[key] === "" || (typeof next[key] === "number" && isNaN(next[key]))) && delete next[key]);
      if (Object.keys(next).length) l.lifts[item.id] = next; else delete l.lifts[item.id];
      X.save();
    };
    const speed = h("div", { class: "speed", role: "group", "aria-label": "Bar speed" },
      ["fast", "slow"].map((v) => h("button", { type: "button", class: rec.speed === v ? "on" : null, "aria-pressed": rec.speed === v ? "true" : "false", text: v === "fast" ? "Moved fast" : "Slowed",
        onclick: (e) => { const on = rec.speed !== v; rec.speed = on ? v : undefined; setLift({ speed: rec.speed }); [...e.target.parentNode.children].forEach((b) => { const sel = on && b === e.target; b.classList.toggle("on", sel); b.setAttribute("aria-pressed", sel); }); } })));
    return h("article", { class: "ex" },
      h("div", { class: "ex-top" },
        h("span", { class: "ex-idx mono", text: String(k + 1).padStart(2, "0") }),
        h("span", { class: "ex-name", text: ex.name }),
        h("button", { class: "ex-watch", type: "button", onclick: () => openVideo(item.id), "aria-label": `Watch ${ex.name} demo` }, h("span", { class: "play" }), "Demo")),
      h("div", { class: "ex-meta" },
        h("span", null, h("b", { text: sets }), " sets × reps"),
        h("span", null, "Load ", h("b", { text: item.load.length > 22 ? "see below" : item.load })),
        h("span", null, "Rest ", h("b", { text: item.restLabel || fmtRest(item.rest) }))),
      item.load.length > 22 ? h("p", { class: "ex-load", text: item.load }) : null,
      h("p", { class: "ex-load", text: ex.cue }),
      h("div", { class: "ex-log" },
        bodyweight ? null : h("input", { class: "ex-kg", type: "number", inputmode: "decimal", step: "0.5", min: "0", placeholder: "kg used", value: rec.kg ?? "", "aria-label": `${ex.name} weight used in kg`, oninput: (e) => setLift({ kg: parseFloat(e.target.value) }) }),
        bodyweight ? null : speed,
        h("button", { class: "rest-btn", type: "button", text: `▶ Rest ${item.restLabel || fmtRest(item.rest)}`, onclick: () => window.Timer.rest(item.rest, `${ex.name} — rest`) })),
      advice ? h("p", { class: "ex-suggest" }, h("span", { class: "dot", style: `background:var(--${advice.tone === "good" ? "good" : "text-3"})` }), advice.text) : null);
  }

  function cardioBlock(c, wk) {
    const ex = P.exercises[c.id];
    const rows = c.rows.map((r) => r.slice());
    let timerFn;
    if (c.intervals) {
      const n = wk ? wk.intervals : 3;
      rows[3][3] = `× ${n} rounds`;
      timerFn = () => window.Timer.intervals(n);
    } else if (c.long) {
      const m = window.Timer.satMinutes(wk ? wk.n : 1);
      rows[1][3] = `${m} min (45 → 60 by week 9)`;
      timerFn = () => window.Timer.zone2(m, `Long Zone 2 — ${m} min`);
    } else timerFn = () => window.Timer.zone2(40, "Zone 2 — 40 min");
    return h("div", null,
      h("div", { class: "block-name mono", text: ex.name }),
      h("table", { class: "cardio-table" },
        h("thead", null, h("tr", null, ["Phase", "Speed", "Incline", "Time"].map((t) => h("th", { text: t })))),
        h("tbody", null, rows.map((r) => h("tr", { class: /Main|Hard/.test(r[0]) ? "hot" : null }, r.map((x) => h("td", { text: x })))))),
      h("p", { class: "ex-load", text: ex.cue }),
      h("div", { class: "btn-row sc-start" },
        h("button", { class: "pill-btn", type: "button", text: "Load in timer", onclick: () => { window.Timer.load(timerFn()); $("#timer").scrollIntoView({ behavior: "smooth", block: "center" }); } }),
        h("button", { class: "ex-watch", type: "button", onclick: () => openVideo(c.id) }, h("span", { class: "play" }), "Demo")));
  }

  function circuitBlock(list, wk) {
    const n = wk ? wk.fri : 3;
    return h("div", null,
      h("div", { class: "block-name mono", text: "Part 2 — conditioning block" }),
      n ? h("p", null, h("span", { class: "rounds-badge" }, "This week ", h("b", { text: String(n) }), " rounds · 30 s rest between")) : h("p", null, h("span", { class: "rounds-badge", text: "Light week — no conditioning block" })),
      h("div", { class: "circuit", style: "margin-top:12px" }, list.map(([id, dose], i) => h("button", { type: "button", onclick: () => openVideo(id), "aria-label": `${P.exercises[id].name} ${dose} — watch demo` },
        h("span", { class: "c-n", text: String(i + 1).padStart(2, "0") }), h("span", { class: "c-name", text: P.exercises[id].name }), h("span", { class: "c-dose", text: dose })))),
      n ? h("div", { class: "btn-row sc-start" }, h("button", { class: "pill-btn", type: "button", text: "Load circuit in timer", onclick: () => { window.Timer.load(window.Timer.circuit(n)); $("#timer").scrollIntoView({ behavior: "smooth", block: "center" }); } })) : null);
  }

  function renderTargets() {
    const box = $("#today-targets");
    if (!inPhase(cur) && cur > P.endDate) { box.replaceChildren(); box.hidden = true; return; }
    box.hidden = false;
    const d = cur < P.startDate ? P.startDate : cur;
    const t = P.dayTargets[X.dayType(d)];
    const l = X.log(cur) || {};
    const wt = X.waterTarget(d);
    const water = l.water || 0, palms = l.palms || 0;
    const meter = (v, max) => h("div", { class: "meter" }, h("div", { class: "meter-fill", style: `width:${Math.min(100, (v / max) * 100)}%` }));
    box.replaceChildren(
      h("div", { class: "card-head" }, h("h3", { text: "Targets" }), h("span", { class: "mono muted", text: t.label })),
      h("div", { class: "target" }, h("div", { class: "target-label mono" }, h("span", { text: "Calories" })), h("div", { class: "target-val" }, t.kcal, h("small", { text: "kcal" }))),
      h("div", { class: "target" }, h("div", { class: "target-label mono" }, h("span", { text: "Protein" }), h("span", { text: `${palms}/5 palms` })), h("div", { class: "target-val" }, t.protein), meter(palms, 5)),
      h("div", { class: "target" }, h("div", { class: "target-label mono" }, h("span", { text: "Water" }), h("span", { text: `${water.toFixed(2)} / ${wt} L` })), h("div", { class: "target-val" }, String(wt), h("small", { text: "litres" })), meter(water, wt)),
      h("div", { class: "target" }, h("div", { class: "target-label mono" }, h("span", { text: "Load" })), h("span", { class: "load-pill", text: P.days[weekday(d)].load })),
      h("div", { class: "target" }, h("div", { class: "target-label mono" }, h("span", { text: "Sleep" })), typeof l.sleep === "number" ? h("div", { class: "target-val" }, String(l.sleep), h("small", { text: "h · lights out 23:00" })) : h("p", { class: "small muted", text: "Not logged yet · lights out 23:00" })),
      h("a", { class: "pill-btn ghost", href: "#log", style: "width:100%;margin-top:8px", text: "Update the log" }));
  }

  function setDay(d) {
    cur = d;
    renderToday();
    syncForm();
    renderReport();
  }

  /* ───────── Log form ───────── */
  function syncForm() {
    const l = X.log(cur) || {};
    $("#log-date").value = cur;
    $("#log-date-label").textContent = short(cur);
    $("#f-weight").value = l.weight ?? "";
    $("#f-waist").value = l.waist ?? "";
    $("#f-sleep").value = l.sleep ?? "";
    $("#f-notes").value = l.notes ?? "";
    $("#f-ate").checked = !!l.ate; $("#f-am").checked = !!l.am; $("#f-pm").checked = !!l.pm; $("#f-joints").checked = !!l.joints;
    const plan = inPhase(cur) ? dayPlan(cur) : null;
    $("#f-am-label").textContent = plan && plan.am ? `AM done — ${plan.am.split(" — ")[0]}` : "Morning session done";
    $("#f-pm-label").textContent = plan && plan.pm ? `PM done — ${plan.pm.split(" — ")[0]}` : "Afternoon session done";
    $("#f-am").closest(".toggle").hidden = !!plan && !plan.am;
    $("#f-pm").closest(".toggle").hidden = !!plan && !plan.pm;
    $("#f-ate").closest(".toggle").hidden = !!plan && !plan.am;
    const wt = X.waterTarget(inPhase(cur) ? cur : P.startDate);
    $("#water-target").textContent = `of ${wt} L`;
    $("#f-water").textContent = `${(l.water || 0).toFixed(2)} L`;
    $("#water-meter").style.width = `${Math.min(100, ((l.water || 0) / wt) * 100)}%`;
    const palms = l.palms || 0;
    $("#f-palms").textContent = String(palms);
    $("#palms-vis").replaceChildren(...[0, 1, 2, 3, 4].map((i) => h("span", { class: "palm" }, h("i", { style: `height:${Math.max(0, Math.min(1, palms - i)) * 100}%` }))));
    $$("#f-sayur button").forEach((b) => b.setAttribute("aria-checked", String(Number(b.dataset.v) === (l.sayur ?? -1))));
    const sunday = weekday(cur) === 0;
    $("#warning-set").hidden = !sunday;
    if (sunday) {
      const warn = l.warn || [];
      $("#warning-list").replaceChildren(...P.warningSigns.map((t, i) => h("label", { class: "toggle warn" }, h("input", { type: "checkbox", checked: warn[i] || null, onchange: (e) => { const L = X.ensureLog(cur); L.warn = (L.warn || []).slice(); L.warn[i] = e.target.checked; X.save(); renderWarnResult(); } }), h("span", { text: t }))));
      renderWarnResult();
    }
  }
  function renderWarnResult() {
    const n = ((X.log(cur) || {}).warn || []).filter(Boolean).length;
    let el = $("#warn-result");
    if (!el) { el = h("p", { id: "warn-result", class: "small", style: "margin:6px 0 0" }); $("#warning-set").append(el); }
    el.textContent = n >= 2 ? "Two or more signs → stop early and take a light week now." : n === 1 ? "One sign — keep an eye on it." : "No warning signs.";
    el.style.color = n >= 2 ? "var(--warning)" : "var(--text-2)";
  }

  function bindForm() {
    $("#log-date").addEventListener("change", (e) => { if (e.target.value) setDay(e.target.value); });
    const num = (id, key) => $(id).addEventListener("input", (e) => { X.setField(cur, key, e.target.value === "" ? null : parseFloat(e.target.value)); flagSaved(); });
    num("#f-weight", "weight"); num("#f-waist", "waist"); num("#f-sleep", "sleep");
    $("#f-notes").addEventListener("input", (e) => { X.setField(cur, "notes", e.target.value || null); flagSaved(); });
    [["#f-ate", "ate"], ["#f-am", "am"], ["#f-pm", "pm"], ["#f-joints", "joints"]].forEach(([id, key]) => $(id).addEventListener("change", (e) => { X.setField(cur, key, e.target.checked || null); flagSaved(); if (key === "am" || key === "pm") renderToday(); if (key === "joints") renderAlerts(); }));
    $$("[data-step]").forEach((b) => b.addEventListener("click", () => {
      const key = b.dataset.step, d = parseFloat(b.dataset.d);
      const l = X.log(cur) || {};
      const max = key === "water" ? 8 : 6;
      const v = Math.max(0, Math.min(max, Math.round(((l[key] || 0) + d) * 100) / 100));
      X.setField(cur, key, v || null);
      syncForm(); flagSaved();
    }));
    $$("#f-sayur button").forEach((b) => b.addEventListener("click", () => { X.setField(cur, "sayur", Number(b.dataset.v)); syncForm(); flagSaved(); }));
    $("#f-sleep").addEventListener("change", renderAlerts);
  }
  function flagSaved() {
    const t = new Date();
    const where = X.sync === "local" || X.sync === "demo" ? "Saved on this device" : "Saved — syncing to your account";
    $("#saved-flag").textContent = `${where} · ${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
  }

  /* ───────── Report ("What to send me each day") ───────── */
  function reportText() {
    const l = X.log(cur) || {};
    const wk = weekInfo(cur);
    const plan = inPhase(cur) ? dayPlan(cur) : null;
    const lines = [];
    lines.push(`${short(cur)}${inPhase(cur) ? ` — Day ${dayIndex(cur)}, Week ${wk.n} (${wk.type})` : ""}`);
    const tr = [];
    if (plan && plan.am) tr.push(`Class: ${plan.am}${l.am ? " ✓" : ""}`);
    if (plan && plan.pm) {
      const lifts = Object.entries(l.lifts || {}).filter(([, r]) => r.kg).map(([id, r]) => {
        const it = (plan.blocks || []).flatMap((b) => b.items).find((x) => x.id === id);
        let sets = it ? it.sets : "";
        if (it && it.ladder && wk && wk[it.ladder] !== "—") sets = wk[it.ladder];
        return `${P.exercises[id].name.split(",")[0].toLowerCase()} ${sets} @ ${r.kg} kg${r.speed ? (r.speed === "fast" ? " (fast)" : " (slowed)") : ""}${it ? `, ${it.restLabel || fmtRest(it.rest)} rest` : ""}`;
      });
      tr.push(`PM: ${plan.pm}${l.pm ? " ✓" : ""}${lifts.length ? ". " + lifts.join("; ") : ""}`);
    }
    if (plan && !plan.am && !plan.pm) tr.push("Rest day");
    lines.push(`Training: ${tr.join(" · ") || "—"}`);
    if (l.notes) lines.push(`Notes: ${l.notes}`);
    lines.push(`Food: ${l.palms != null ? `${l.palms}/5 palms` : "palms not logged"}${l.sayur != null ? ` · sayur at ${l.sayur} meal${l.sayur === 1 ? "" : "s"}` : ""}${plan && plan.am && l.ate ? " · ate before class" : ""}`);
    lines.push(`Water: ${l.water != null ? `${l.water.toFixed(2).replace(/0$/, "")} L` : "—"}`);
    lines.push(`Sleep: ${l.sleep != null ? `${l.sleep} h` : "—"}`);
    if (l.weight != null || l.waist != null || weekday(cur) === 0) lines.push(`Weight: ${l.weight != null ? l.weight.toFixed(1) + " kg" : "—"} · Waist: ${l.waist != null ? l.waist.toFixed(1) + " cm" : "—"}`);
    if (l.joints) lines.push("Joints: aching — dropping the afternoon session for two days");
    const warn = (l.warn || []).map((v, i) => (v ? P.warningSigns[i] : null)).filter(Boolean);
    if (warn.length) lines.push(`Warning signs: ${warn.join("; ")}`);
    return lines.join("\n");
  }
  function renderReport() { $("#report-text").textContent = reportText(); }

  /* ───────── Progress ───────── */
  function renderTiles() {
    const ws = X.weighIns();
    const last = ws[ws.length - 1], prev = ws[ws.length - 2];
    const tr = X.trend(21);
    const waists = X.series("waist");
    const daysSoFar = TODAY < P.startDate ? 0 : Math.min(X.totalDays, dayIndex(TODAY));
    let logged = 0;
    for (let d = P.startDate; d <= TODAY && d <= P.endDate; d = addDays(d, 1)) if (X.hasData(X.log(d))) logged++;
    const tri = (dir) => h("span", { class: `tri ${dir}`, "aria-hidden": "true" });
    const tile = (label, value, unit, delta) => h("div", { class: "tile" }, h("div", { class: "tile-label", text: label }), h("div", { class: "tile-value" }, value, unit ? h("small", { text: unit }) : null), delta ? h("div", { class: "tile-delta" }, delta) : null);
    const dW = last && prev ? last.v - prev.v : null;
    const dWaist = waists.length > 1 ? waists[waists.length - 1].v - waists[0].v : null;
    $("#stat-tiles").replaceChildren(
      tile("Current weight", last ? last.v.toFixed(1) : "—", "kg", dW != null ? [tri(dW <= 0 ? "down" : "up"), `${dW > 0 ? "+" : dW < 0 ? "−" : ""}${Math.abs(dW).toFixed(1)} kg vs ${short(prev.date)}`] : "No previous weigh-in"),
      tile("Lost so far", last ? (P.startWeight - last.v).toFixed(1) : "0.0", "kg", `${Math.max(0, ((P.startWeight - (last ? last.v : P.startWeight)) / (P.startWeight - P.goalWeight)) * 100).toFixed(0)}% of Phase 1`),
      tile("Weekly rate", tr ? (-tr.perWeek).toFixed(2) : "—", "kg/wk", "Plan: 0.5–0.7 kg / week (last 3 weeks)"),
      tile("Waist", waists.length ? waists[waists.length - 1].v.toFixed(1) : "—", "cm", dWaist != null ? [tri(dWaist <= 0 ? "down" : "up"), `${dWaist > 0 ? "+" : dWaist < 0 ? "−" : ""}${Math.abs(dWaist).toFixed(1)} cm since ${short(waists[0].date)}`] : "Measure at the navel"),
      tile("Days logged", String(logged), `/ ${daysSoFar}`, daysSoFar ? `${Math.round((logged / Math.max(1, daysSoFar)) * 100)}% of days so far` : "Starts 9 Dec"));
  }

  function renderCharts() {
    const ws = X.weighIns().filter((p) => p.date <= P.endDate);
    Charts.line($("#chart-weight"), {
      x0: P.startDate, x1: P.endDate, data: ws, unit: "kg",
      band: X.corridor(), goal: { v: P.goalWeight, label: "Goal 80" },
      ranges: P.checkpoints.map((c) => ({ date: c.date, lo: c.lo, hi: c.hi, label: c.display || `${c.lo}–${c.hi}` })),
      today: TODAY, empty: "Log your first weigh-in on Wed 9 Dec — before eating.",
      seriesName: "weight",
      tipExtra: (p) => { const c = X.corridorAt(p.date); return [{ value: `${c.lo.toFixed(1)}–${c.hi.toFixed(1)}`, name: "plan corridor" }]; }
    });
    const wa = X.series("waist").filter((p) => p.date <= P.endDate);
    Charts.line($("#chart-waist"), { x0: P.startDate, x1: P.endDate, data: wa, unit: "cm", today: TODAY, yPad: 1.5, height: 260, empty: "Measure your waist at the navel on weigh-in days.", seriesName: "waist" });
    if (!$("#table-weight").hidden) buildTable("weight");
    if (!$("#table-waist").hidden) buildTable("waist");
  }
  function buildTable(which) {
    if (which === "weight") {
      const ws = X.weighIns();
      Charts.table($("#table-weight"), ["Date", "Weight (kg)", "Change", "Plan corridor"], ws.map((p, i) => { const c = X.corridorAt(p.date); return [short(p.date), p.v.toFixed(1), i ? (p.v - ws[i - 1].v > 0 ? "+" : "") + (p.v - ws[i - 1].v).toFixed(1) : "—", `${c.lo.toFixed(1)}–${c.hi.toFixed(1)}`]; }).reverse());
    } else if (which === "waist") {
      const wa = X.series("waist");
      Charts.table($("#table-waist"), ["Date", "Waist (cm)", "Change"], wa.map((p, i) => [short(p.date), p.v.toFixed(1), i ? (p.v - wa[i - 1].v > 0 ? "+" : "") + (p.v - wa[i - 1].v).toFixed(1) : "—"]).reverse());
    } else if (which === "protein") {
      Charts.table($("#table-protein"), ["Food", "kcal per g protein", "Value"], P.proteinValue.map((r) => [r.food, r.label, r.v <= 15 ? "Good" : "Poor as a meal's protein"]));
    }
  }

  function renderVerdict() {
    const v = X.verdict();
    const box = $("#verdict");
    const rows = X.VERDICT_ROWS.map((r, i) => h("tr", { class: i === v.row ? "match" : null }, h("td", { text: (i === v.row ? "→ " : "") + r[0] }), h("td", { text: r[1] }), h("td", { text: r[2] })));
    box.replaceChildren(
      h("div", { class: "card-head" }, h("h3", { text: "Sunday verdict" }), h("span", { class: "mono muted", text: v.cur ? short(v.cur.date) : "" })),
      h("div", { class: "verdict-status" }, icon(v.status), h("div", { class: "verdict-title", text: v.title })),
      h("p", { class: "muted", text: v.body }),
      v.action ? h("div", { class: "verdict-action" }, h("span", { text: "Action" }), v.action) : null,
      v.waistDelta != null ? h("p", { class: "small muted", text: `Waist ${v.waistDelta >= 0 ? "−" : "+"}${Math.abs(v.waistDelta).toFixed(1)} cm vs ${short(v.prev.date)}.` }) : null,
      h("table", { class: "data-table" }, h("thead", null, h("tr", null, ["Result", "Meaning", "Action"].map((t) => h("th", { text: t })))), h("tbody", null, rows)),
      h("p", { class: "small muted", style: "margin-top:12px", text: "One change at a time, and never because of a single week. Wait for three Sundays and a direction." }));
  }

  function renderHeat() {
    const ramp = ["--heat-0", "--heat-1", "--heat-2", "--heat-3", "--heat-4"];
    $("#heat-legend").replaceChildren("1", ...ramp.map((v) => h("i", { style: `background:var(${v})` })), "5 habits", h("i", { style: "background:var(--surface-2);margin-left:10px" }), "no log");
    const order = [1, 2, 3, 4, 5, 6, 0];
    const rows = [h("div", { class: "heat-row" }, h("span"), ...["M", "T", "W", "T", "F", "S", "S"].map((d) => h("span", { class: "heat-head", text: d })))];
    const habitNames = { water: "Water target", palms: "5 palms", sleep: "Sleep ≥ 7 h", sayur: "Sayur at 2 meals", sessions: "Sessions done" };
    for (const wk of P.weeks) {
      const monday = wk.n === 1 ? "2026-12-07" : addDays(P.week2Start, (wk.n - 2) * 7);
      const cells = order.map((dow, k) => {
        const d = addDays(monday, k);
        if (d < P.startDate || d > P.endDate) return h("span", { class: "heat-cell out" });
        const sc = X.score(d);
        const future = d > TODAY;
        let bg = "";
        if (sc) bg = sc.n === 0 ? "var(--surface-3)" : `var(${ramp[sc.n - 1]})`;
        const cls = `heat-cell${future ? " future" : ""}${d === TODAY ? " today" : ""}${wk.type === "Light" && !sc ? " light-wk" : ""}`;
        const label = `${short(d)}: ${sc ? `${sc.n} of 5 habits` : future ? "upcoming" : "no log"}`;
        const btn = h("button", { type: "button", class: cls, style: bg ? `background:${bg}` : null, "aria-label": label, onclick: () => { setDay(d); $("#today").scrollIntoView({ behavior: "smooth" }); } });
        const show = (x, y) => Charts.showTip(x, y, short(d), sc ? [{ value: `${sc.n}/5`, name: "habits" }, ...Object.entries(sc.items).map(([k, ok]) => ({ value: ok ? "✓" : "✗", name: habitNames[k] }))] : [{ value: future ? "Upcoming" : "No log", name: "" }]);
        btn.addEventListener("pointermove", (e) => show(e.clientX, e.clientY));
        btn.addEventListener("pointerleave", Charts.hideTip);
        btn.addEventListener("focus", () => { const b = btn.getBoundingClientRect(); show(b.right, b.top); });
        btn.addEventListener("blur", Charts.hideTip);
        void dow;
        return btn;
      });
      rows.push(h("div", { class: "heat-row" }, h("span", { class: "wk" }, h("b", { text: `W${wk.n}` }), ` ${wk.type}`), ...cells));
    }
    $("#heatmap").replaceChildren(...rows);
  }

  function renderLifts() {
    const ids = ["trap-dl", "push-press", "row"];
    $("#lifts").replaceChildren(...ids.map((id) => {
      const hist = X.liftHistory(id);
      const last = hist[hist.length - 1];
      const adv = X.liftAdvice(id, addDays(TODAY, 1));
      const chart = h("div", { class: "chart" });
      const card = h("div", { class: "lift" },
        h("div", { class: "lift-name", text: P.exercises[id].name }),
        h("div", { class: "lift-val" }, last ? String(last.kg) : "—", h("small", { text: " kg" })),
        h("div", { class: "lift-hint", text: adv ? adv.text : `Step: ${P.exercises[id].step}. Log it from the exercise card.` }),
        chart);
      requestAnimationFrame(() => Charts.line(chart, { x0: P.startDate, x1: P.endDate, data: hist.map((p) => ({ date: p.date, v: p.kg })), unit: "kg", compact: true, height: 140, yPad: 2, decimals: 1, empty: "No sessions logged", seriesName: P.exercises[id].name, tipExtra: (p) => { const r = hist.find((x) => x.date === p.date); return r && r.speed ? [{ value: r.speed === "fast" ? "Moved fast" : "Slowed", name: "" }] : []; } }));
      return card;
    }));
  }

  function renderProgress() { renderTiles(); renderCharts(); renderVerdict(); renderHeat(); renderLifts(); }

  /* ───────── Checkpoints ───────── */
  function renderCheckpoints() {
    const tr = X.trend(21);
    const ws = X.weighIns();
    let nextFound = false;
    $("#cp-grid").replaceChildren(...P.checkpoints.map((c, i) => {
      const prevDate = i ? P.checkpoints[i - 1].date : P.startDate;
      const span = diffDays(prevDate, c.date);
      const elapsed = Math.max(0, Math.min(span, diffDays(prevDate, TODAY)));
      const isNext = !nextFound && TODAY <= c.date; if (isNext) nextFound = true;
      let st, title, sub;
      if (TODAY < c.date) {
        const days = diffDays(TODAY, c.date);
        if (tr && tr.n >= 2 && TODAY >= P.startDate) {
          const proj = tr.at(c.date);
          if (proj > c.hi + 0.3) { st = "warn"; title = "Behind pace"; }
          else if (proj < c.lo - 0.3) { st = "info"; title = "Ahead of pace"; }
          else { st = "good"; title = "On pace"; }
          sub = `Trend projects ~${proj.toFixed(1)} kg · ${days} days to go`;
        } else { st = "info"; title = `In ${days} days`; sub = "Projection appears after two weigh-ins"; }
      } else {
        const near = ws.filter((p) => Math.abs(diffDays(p.date, c.date)) <= 3).sort((a, b) => Math.abs(diffDays(a.date, c.date)) - Math.abs(diffDays(b.date, c.date)))[0];
        if (!near) { st = "warn"; title = "No weigh-in logged"; sub = "Log the closest Sunday to score it"; }
        else if (near.v > c.hi) { st = "warn"; title = "Above target"; sub = `${near.v.toFixed(1)} kg on ${short(near.date)}`; }
        else if (near.v < c.lo) { st = "info"; title = "Below target — faster than planned"; sub = `${near.v.toFixed(1)} kg on ${short(near.date)}. Check the "too fast" rule.`; }
        else { st = "good"; title = "Checkpoint hit"; sub = `${near.v.toFixed(1)} kg on ${short(near.date)}`; }
      }
      return h("div", { class: `cp reveal in${isNext ? " next" : ""}` },
        h("span", { class: "cp-num", "aria-hidden": "true", text: String(i + 1).padStart(2, "0") }),
        h("div", { class: "cp-date mono", text: `Checkpoint ${i + 1} · ${c.label}` }),
        h("div", { class: "cp-target" }, c.display ? c.display.replace(" kg", "") : `${c.lo}–${c.hi}`, h("small", { text: " kg" })),
        h("div", { class: "cp-when", text: `Week ${weekOf(c.date)} · ${i === 0 ? "end of the first light week" : i === 1 ? "end of light week 8" : "end of Phase 1"}` }),
        h("div", { class: "cp-bar", role: "img", "aria-label": `${Math.round((elapsed / span) * 100)}% of the way in time` }, h("i", { style: `width:${(elapsed / span) * 100}%` })),
        h("div", { class: "cp-status" }, icon(st), h("div", null, title, h("small", { text: sub }))));
    }));

    const ms = X.milestones();
    $("#ms-count").textContent = `${ms.filter((m) => m.on).length} / ${ms.length} unlocked`;
    $("#milestones").replaceChildren(...ms.map((m) => h("div", { class: `ms${m.on ? " on" : ""}` }, h("span", { class: "ms-badge", text: m.b }), h("div", null, h("div", { class: "ms-name", text: m.name }), h("div", { class: "ms-sub", text: m.on ? "Unlocked" : m.sub })))));

    $("#roadmap").replaceChildren(...P.roadmap.map((r) => h("div", { class: `rm${r.current ? " cur" : ""}${r.name === "Break" ? " brk" : ""}` }, h("div", { class: "rm-name", text: r.name }), h("div", { class: "rm-dates", text: r.dates }), r.name === "Break" ? null : h("div", { class: "rm-weight", text: r.weight }))));
  }

  /* ───────── Program ───────── */
  function renderProgram() {
    const order = [1, 2, 3, 4, 5, 6, 0];
    const loadLvl = (s) => (/^High/.test(s) ? 3 : /^Medium/.test(s) ? 2 : /^Low/.test(s) ? 1 : 0);
    const todayDow = inPhase(TODAY) ? weekday(TODAY) : -1;
    $("#week-strip").replaceChildren(...order.map((dw) => {
      const d = P.days[dw];
      return h("button", { type: "button", class: `wd${dw === todayDow ? " is-today" : ""}`, style: "text-align:left;color:inherit;font:inherit", "aria-label": `${X.DOW[dw]}: ${d.title}. Show the next one in Today.`, onclick: () => { let t = inPhase(TODAY) ? TODAY : P.startDate; while (weekday(t) !== dw) t = addDays(t, 1); setDay(t); $("#today").scrollIntoView({ behavior: "smooth" }); } },
        h("div", { class: "wd-name", text: X.DOW[dw] }),
        h("div", { class: "wd-slot" }, h("span", { class: "mono", text: "AM 09:30" }), d.am || "—"),
        h("div", { class: "wd-slot" }, h("span", { class: "mono", text: "PM 17:00" }), d.pm || "—"),
        h("div", { class: "wd-load" }, h("span", { class: "mono", text: d.load }), h("div", { class: "load-bar" }, [1, 2, 3].map((k) => h("i", { class: k <= loadLvl(d.load) ? "on" : null })))));
    }));

    const curN = weekOf(TODAY);
    $("#ladder").replaceChildren(
      h("thead", null, h("tr", null, ["Wk", "Dates", "Type", "Trap bar", "Push press", "Row", "Accessories", "Fri rounds", "Intervals"].map((t) => h("th", { text: t })))),
      h("tbody", null, P.weeks.map((w) => h("tr", { class: `${w.type === "Light" ? "light" : ""}${w.n === curN ? " cur" : ""}` },
        h("td", { text: String(w.n) }), h("td", { text: w.dates }), h("td", null, h("span", { class: `type-tag ${w.type}`, text: w.type })),
        h("td", { text: w.trap }), h("td", { text: w.push }), h("td", { text: w.row }), h("td", { text: w.acc }), h("td", { text: w.fri ?? "none" }), h("td", { text: String(w.intervals) })))));

    $("#rules").replaceChildren(...P.rules.map(([t, w], i) => h("div", { class: "rule" }, h("span", { class: "rule-n", text: String(i + 1).padStart(2, "0") }), h("div", { class: "rule-t", text: t }), h("div", { class: "rule-w", text: w }))),
      h("div", { class: "rule" }, h("span", { class: "rule-n", text: "!" }), h("div", { class: "rule-t", text: "Stop early, take a light week if two of these appear" }), h("div", { class: "rule-w", text: P.warningSigns.join(" · ") })));

    $("#ramadan").replaceChildren(
      h("div", { class: "card-head" }, h("div", null, h("h3", { text: "If you fast during Ramadan" }), h("p", { class: "muted small", text: "Ramadan 2027 falls around 8 February to 9 March — weeks 10 to 12 and the break after. Two sessions a day plus a deficit on top of fasting is too much." })), h("span", { class: "mono muted", text: "~8 Feb – 9 Mar" })),
      h("table", { class: "data-table" }, h("tbody", null, P.ramadan.rows.map(([a, b]) => h("tr", null, h("td", { text: a }), h("td", { text: b }))))),
      h("p", { class: "small muted", style: "margin-top:12px", text: "Tell your coach before 8 February and those weeks get written day by day." }));
  }

  /* ───────── Library + video modal ───────── */
  function exerciseUsage() {
    const use = {};
    const add = (id, tag) => { (use[id] = use[id] || new Set()).add(tag); };
    Object.entries(P.days).forEach(([dw, d]) => {
      const tag = { 1: "Mon · Strength A", 3: "Wed · Strength B", 5: "Fri · Light lift" }[dw];
      (d.blocks || []).forEach((b) => b.items.forEach((it) => add(it.id, tag)));
      (d.circuit || []).forEach(([id]) => add(id, "Fri · Circuit"));
      if (d.cardio) add(d.cardio.id, d.cardio.intervals ? "Thu · Intervals" : "Tue / Sat · Zone 2");
    });
    add("chops", "Wed · Swap for med ball");
    return use;
  }
  const FILTERS = [["all", "All"], ["Mon", "Strength A"], ["Wed", "Strength B"], ["Fri · Light", "Friday lift"], ["Circuit", "Circuit"], ["Zone|Intervals", "Cardio"]];
  let libFilter = "all";
  function renderLibrary() {
    const use = exerciseUsage();
    $("#ex-filter").replaceChildren(...FILTERS.map(([k, l]) => h("button", { class: `chip${k === libFilter ? " on" : ""}`, role: "tab", "aria-selected": String(k === libFilter), type: "button", text: l, onclick: () => { libFilter = k; renderLibrary(); } })));
    const ids = Object.keys(P.exercises).filter((id) => libFilter === "all" || [...(use[id] || [])].some((t) => new RegExp(libFilter).test(t)));
    $("#ex-grid").replaceChildren(...ids.map((id) => {
      const ex = P.exercises[id];
      const vid = videoFor(id);
      return h("button", { class: "lib", type: "button", onclick: () => openVideo(id), "aria-label": `${ex.name} — watch demo` },
        h("div", { class: "lib-thumb" },
          vid && X.LOCAL ? h("img", { src: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`, alt: "", loading: "lazy" }) : h("span", { class: "glyph", text: ex.name.split(/[\s,—-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("") }),
          h("span", { class: "lib-play", "aria-hidden": "true" }),
          isPinned(id) ? h("span", { class: "lib-pinned", text: "PINNED" }) : null),
        h("div", { class: "lib-body" },
          h("div", { class: "lib-name", text: ex.name }),
          h("div", { class: "lib-days", text: [...(use[id] || [])].join(" · ") }),
          h("p", { class: "lib-cue", text: ex.cue })));
    }));
  }

  let modalEx = null;
  function parseYouTube(url) {
    const m = String(url).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})/);
    return m ? m[1] : /^[\w-]{11}$/.test(url) ? url : null;
  }
  function openVideo(id) {
    modalEx = id;
    const ex = P.exercises[id];
    const vid = videoFor(id);
    const def = P.defaultVideos && P.defaultVideos[id];
    $("#vm-title").textContent = ex.name;
    $("#vm-cue").textContent = ex.cue;
    const frame = $("#vm-frame");
    if (vid && !X.LOCAL) {
      frame.replaceChildren(h("a", { class: "vm-out", href: `https://www.youtube.com/watch?v=${vid}`, target: "_blank", rel: "noopener" },
        h("span", { class: "lib-play", "aria-hidden": "true" }),
        h("b", { text: def && !isPinned(id) ? def.title : "Your pinned video" }),
        h("span", { class: "muted", text: "Opens in YouTube" })));
    } else if (vid) {
      frame.replaceChildren(h("iframe", { src: `https://www.youtube-nocookie.com/embed/${vid}?rel=0&modestbranding=1`, title: `${ex.name} demo video`, allow: "accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen", allowfullscreen: true, loading: "lazy", referrerpolicy: "strict-origin-when-cross-origin" }));
    } else {
      frame.replaceChildren(h("div", { class: "vm-empty" }, h("b", { text: "No video pinned yet" }), "Open YouTube, pick a clear demo you trust, then paste its link below — it will play here from now on."));
    }
    $("#vm-src").textContent = isPinned(id) ? "Pinned by you." : def ? `Suggested demo: ${def.title}. Prefer another? Pin your own below.` : "";
    $("#vm-search").href = `https://www.youtube.com/results?search_query=${encodeURIComponent(ex.q)}`;
    $("#vm-url").value = "";
    $("#vm-url").placeholder = isPinned(id) || def ? "Paste a YouTube link to use your own" : "Paste a YouTube link to pin it here";
    $("#vm-unpin").hidden = !isPinned(id);
    const dlg = $("#video-modal");
    if (!dlg.open) dlg.showModal();
  }
  function bindModal() {
    const dlg = $("#video-modal");
    const close = () => { dlg.close(); };
    $("#vm-close").addEventListener("click", close);
    dlg.addEventListener("click", (e) => { if (e.target === dlg) close(); });
    dlg.addEventListener("close", () => $("#vm-frame").replaceChildren());
    $("#vm-pin").addEventListener("submit", (e) => {
      e.preventDefault();
      const id = parseYouTube($("#vm-url").value.trim());
      if (!id) { toast("That doesn't look like a YouTube link"); return; }
      X.state.videos[modalEx] = id; X.save(true);
      toast("Video pinned"); openVideo(modalEx); renderLibrary();
    });
    $("#vm-unpin").addEventListener("click", () => { delete X.state.videos[modalEx]; X.save(true); toast("Unpinned"); openVideo(modalEx); renderLibrary(); });
  }

  /* ───────── Food ───────── */
  function renderFood() {
    const curType = inPhase(TODAY) ? X.dayType(TODAY) : "two";
    $("#day-targets").replaceChildren(...Object.entries(P.dayTargets).map(([k, t]) => h("div", { class: `dt${k === curType ? " cur" : ""}` },
      h("div", { class: "dt-name mono", text: `${t.label}${k === "two" ? " · Mon–Fri" : k === "sat" ? " · Saturday" : " · Sunday"}` }),
      h("div", { class: "dt-kcal" }, t.kcal, h("small", { text: " kcal" })),
      h("div", { class: "dt-row" }, h("span", { text: "Protein" }), h("span", { text: t.protein })),
      h("div", { class: "dt-row" }, h("span", { text: "Water" }), h("span", { text: k === "two" ? "4 L (4.5 Thu–Fri)" : `${t.water} L` })),
      h("div", { class: "dt-row" }, h("span", { text: "Palms" }), h("span", { text: String(t.palms) })))));
    $("#palm-table").replaceChildren(
      h("div", { class: "palm-col" }, h("h4", null, h("span", { class: "palm", style: "width:18px;height:22px" }, h("i", { style: "height:100%" })), "One palm"), h("ul", null, P.palms.one.map((x) => h("li", { text: x })))),
      h("div", { class: "palm-col" }, h("h4", null, h("span", { class: "palm", style: "width:18px;height:22px" }, h("i", { style: "height:50%" })), "Half a palm"), h("ul", null, P.palms.half.map((x) => h("li", { text: x })))));
    Charts.hbars($("#chart-protein"), { data: P.proteinValue, threshold: 15, thresholdLabel: "Good day ≤ 15" });
  }

  /* ───────── Footer: backup / reset ───────── */
  function bindFooter() {
    $("#export-btn").addEventListener("click", async () => {
      const photos = await window.Photos.exportAll();
      const data = { app: "phase1-tracker", exportedAt: new Date().toISOString(), logs: X.state.logs, videos: X.state.videos, photos };
      const res = await X.saveFile(`phase1-backup-${X.realToday}.json`, JSON.stringify(data));
      toast(res === "saved" ? "Backup saved" : res === "copied" ? "Backup copied to clipboard — paste it into a file" : "Couldn't save the backup");
    });
    $("#import-input").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const data = JSON.parse(await f.text());
        if (!data.logs) throw new Error("Not a backup file");
        if (!(await X.ask(`Replace your current logs with the backup from ${data.exportedAt ? data.exportedAt.slice(0, 10) : "that file"}?`, "Replace"))) { e.target.value = ""; return; }
        X.state = { logs: data.logs, videos: data.videos || {}, version: 1 };
        X.save(true);
        await window.Photos.importAll(data.photos || []);
        toast("Backup restored"); renderAll(); syncForm();
      } catch (err) { toast("Couldn't read that backup"); console.error(err); }
      e.target.value = "";
    });
    $("#reset-btn").addEventListener("click", async () => {
      if (!(await X.ask(X.LOCAL ? "Delete every log, pinned video and photo stored in this browser? This can't be undone — export a backup first if you want one." : "Delete every log and pinned video from your account, on all your devices, plus the photos on this device? This can't be undone — export a backup first if you want one.", "Delete everything", true))) return;
      X.state = { logs: {}, videos: {}, version: 1 }; X.save(true);
      await window.Photos.clear().catch(() => {});
      toast("All data cleared"); renderAll(); syncForm();
    });
    if (X.DEMO) {
      $("#demo-link").hidden = true;
      const r = $("#demo-ribbon");
      r.hidden = false;
      r.append(`Demo data · today = ${short(TODAY)}`, h("a", { href: X.LOCAL ? location.pathname : "#top", text: "Exit demo", onclick: (e) => { if (X.LOCAL) return; e.preventDefault(); history.replaceState(null, "", location.pathname + location.search); location.reload(); } }));
    } else if (!X.LOCAL) {
      const dl = $("#demo-link");
      dl.setAttribute("href", "#demo");
      dl.addEventListener("click", (e) => { e.preventDefault(); location.hash = "demo"; location.reload(); });
    }
    $("#report-copy").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(reportText()); toast("Report copied"); }
      catch { const r = document.createRange(); r.selectNodeContents($("#report-text")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast("Select-all done — press Ctrl+C"); }
    });
    if (navigator.share && X.LOCAL) {
      const b = $("#report-share"); b.hidden = false;
      b.addEventListener("click", () => navigator.share({ text: reportText() }).catch(() => {}));
    }
    $("#photo-input").addEventListener("change", (e) => { window.Photos.onFile(e.target.files[0], cur); e.target.value = ""; });
    $("#photo-view").addEventListener("change", () => window.Photos.render());
    $$("[data-table-toggle]").forEach((b) => b.addEventListener("click", () => {
      const which = b.dataset.tableToggle; const el = $(`#table-${which}`);
      el.hidden = !el.hidden; b.textContent = el.hidden ? "Show table" : "Hide table";
      if (!el.hidden) buildTable(which);
    }));
  }

  /* ───────── Chrome: nav, reveal, resize ───────── */
  function bindChrome() {
    $("#day-prev").addEventListener("click", () => setDay(addDays(cur, -1)));
    $("#day-next").addEventListener("click", () => setDay(addDays(cur, 1)));
    $("#day-today").addEventListener("click", () => setDay(TODAY));
    const nav = $("#nav");
    addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 10), { passive: true });
    const links = $$(".nav-links a");
    const secs = $$("main > section[id]");
    let spy = false;
    const updateSpy = () => {
      spy = false;
      const line = innerHeight * 0.35;
      let id = null;
      secs.forEach((s) => { if (s.getBoundingClientRect().top <= line) id = s.id; });
      links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + id));
    };
    addEventListener("scroll", () => { if (!spy) { spy = true; requestAnimationFrame(updateSpy); } }, { passive: true });
    updateSpy();
    const rev = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); rev.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    $$(".reveal").forEach((el) => rev.observe(el));
    let lastW = innerWidth, t;
    addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => { if (innerWidth !== lastW) { lastW = innerWidth; renderCharts(); renderLifts(); renderFood(); } }, 150); });
  }

  /* Re-render derived views when data changes (but never the field being typed in) */
  let pending = false;
  function scheduleRender() {
    if (pending) return; pending = true;
    setTimeout(() => {
      pending = false;
      renderHero(); renderReport(); renderTargets(); renderProgress(); renderCheckpoints();
      const t = $("#tl-count"); if (t) updateTlCount();
    }, 200);
  }

  function renderAll() {
    renderHero(); renderToday(); renderReport(); renderProgress(); renderCheckpoints(); renderProgram(); renderLibrary(); renderFood(); window.Photos.render();
  }

  function init() {
    renderMarquee();
    window.Timer.init();
    renderAll();
    syncForm();
    bindForm(); bindModal(); bindFooter(); bindChrome();
    X.onChange(scheduleRender);
    X.onRemote((days) => {
      const typing = document.activeElement && document.activeElement.matches("input, textarea, select");
      if (!typing) { renderToday(); syncForm(); renderReport(); }
      if (days.includes("settings")) renderLibrary();
    });
    const SYNC_TEXT = {
      demo: ["info", "Demo data — nothing is saved"],
      local: ["info", X.LOCAL ? "Saved in this browser" : "Saved on this device only — sign in to sync"],
      connecting: ["info", "Connecting…"],
      synced: ["good", "Synced to your account"],
      saving: ["info", "Saving…"],
      offline: ["warn", "Can't reach your saved data yet — changes are kept here and will sync"],
      error: ["warn", "Sync problem — your changes are kept on this device for now"],
      full: ["warn", "Storage is full — export a backup"],
      lost: ["warn", "Sync stopped — reopen the page"]
    };
    X.onSync((st) => {
      const [tone, text] = SYNC_TEXT[st] || SYNC_TEXT.error;
      const el = $("#sync-status");
      el.replaceChildren(h("i", { class: `sync-dot s-${tone}` }), text);
      $("#footer-note").textContent = X.LOCAL
        ? "Your data stays in this browser (localStorage + IndexedDB for photos). Back it up now and then."
        : "Logs sync to your Claude account, in a part of this page only you can read. Progress photos stay on the device that took them. Back up now and then.";
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
