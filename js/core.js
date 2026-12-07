/* Core: dates, storage, plan maths, weigh-in verdict, scores, milestones. */
(function () {
  const P = window.PLAN;
  const params = new URLSearchParams(location.search);
  // ?demo locally; #demo when published (a published page only receives the hash)
  const DEMO = params.has("demo") || location.hash === "#demo";
  const KEY = DEMO ? "p1-demo-v1" : "p1-tracker-v1";
  // Published on claude.ai (account sync, strict sandbox) vs an ordinary web host —
  // this folder, Vercel, anywhere else — where data stays in this browser.
  // Any sign of Claude counts: a mis-read here would cost the published copy its sync.
  const isDev = location.protocol === "file:" || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const IN_CLAUDE = !!window.__P1_FORCE_CLOUD ||
    !!(window.claude && typeof window.claude.use === "function") ||
    /(^|\.)claudeusercontent\.com$/.test(location.hostname) ||
    (!isDev && window.self !== window.top);
  const LOCAL = !IN_CLAUDE;

  /* ── Dates (all local, as YYYY-MM-DD strings) ── */
  const pad = (n) => String(n).padStart(2, "0");
  const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return fmt(d); };
  const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
  const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const DOW_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MON_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const short = (s) => { const d = parse(s); return `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`; };
  const long = (s) => { const d = parse(s); return `${DOW_LONG[d.getDay()]} ${d.getDate()} ${MON_LONG[d.getMonth()]}`; };
  const dm = (s) => { const d = parse(s); return `${d.getDate()} ${MON[d.getMonth()]}`; };

  const todayOverride = params.get("today");
  const realToday = fmt(new Date());
  const TODAY = todayOverride && /^\d{4}-\d{2}-\d{2}$/.test(todayOverride) ? todayOverride : (DEMO ? "2027-01-21" : realToday);

  const totalDays = diffDays(P.startDate, P.endDate) + 1; // 82
  function weekOf(s) {
    if (s < P.startDate) return 0;
    if (s > P.endDate) return 13;
    if (s < P.week2Start) return 1;
    return 2 + Math.floor(diffDays(P.week2Start, s) / 7);
  }
  const weekInfo = (s) => P.weeks[weekOf(s) - 1] || null;
  const dayIndex = (s) => diffDays(P.startDate, s) + 1;
  const weekday = (s) => parse(s).getDay();
  const inPhase = (s) => s >= P.startDate && s <= P.endDate;
  const dayType = (s) => P.days[weekday(s)].type;
  function waterTarget(s) {
    const d = P.days[weekday(s)];
    return d.water || P.dayTargets[d.type].water;
  }

  /* ── Storage ──
     state lives in memory. Locally it is kept in localStorage. Published, it
     syncs to the artifact's database under data/users/<your id>/ — a subtree
     private to you — one document per day ("d-YYYY-MM-DD") plus "settings".
     localStorage is then only a cache for a fast first paint. */
  const blank = () => ({ logs: {}, videos: {}, version: 1 });
  const cache = {
    get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
    set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage unavailable */ } }
  };
  let state = cache.get() || blank();
  if (!state.logs) state.logs = {};
  if (!state.videos) state.videos = {};

  const listeners = new Set(), remoteListeners = new Set(), syncListeners = new Set();
  const onChange = (fn) => listeners.add(fn);
  const onRemote = (fn) => remoteListeners.add(fn);
  const onSync = (fn) => { syncListeners.add(fn); fn(sync); };
  let sync = DEMO ? "demo" : LOCAL ? "local" : "connecting";
  function setSync(v) { if (v === sync) return; sync = v; syncListeners.forEach((fn) => fn(v)); }

  let cloud = null;            // { col } once connected
  const synced = {};           // doc id -> JSON string last seen in / written to the db
  let cacheTimer = null, flushTimer = null, flushing = false, again = false;

  function save(immediate) {
    clearTimeout(cacheTimer);
    if (immediate) cache.set(state); else cacheTimer = setTimeout(() => cache.set(state), 250);
    if (cloud) { clearTimeout(flushTimer); flushTimer = setTimeout(flush, immediate ? 0 : 700); }
    listeners.forEach((fn) => fn());
  }
  const bodyOf = (l) => (hasData(l) ? JSON.stringify(l) : null);

  async function flush() {
    if (!cloud) return;
    if (flushing) { again = true; return; }
    flushing = true;
    setSync("saving");
    try {
      const days = new Set(Object.keys(state.logs));
      Object.keys(synced).forEach((id) => id.startsWith("d-") && days.add(id.slice(2)));
      for (const d of days) {
        const id = "d-" + d, body = bodyOf(state.logs[d]);
        if (body === (synced[id] ?? null)) continue;
        const ref = cloud.col.doc(id);
        if (body) await ref.set({ date: d, log: JSON.parse(body) });
        else await ref.delete();
        synced[id] = body;
      }
      const vids = JSON.stringify(state.videos || {});
      if (vids !== (synced.settings ?? "{}")) { await cloud.col.doc("settings").set({ videos: JSON.parse(vids) }); synced.settings = vids; }
      setSync("synced");
    } catch (e) {
      console.warn("Sync failed", e);
      setSync(e && e.code === "quota_exceeded" ? "full" : e && (e.code === "revoked" || e.code === "not_granted") ? "lost" : "error");
    }
    flushing = false;
    if (again) { again = false; flush(); }
  }

  async function connect() {
    if (DEMO || LOCAL || !(window.claude && typeof window.claude.use === "function")) { if (!DEMO && !LOCAL) setSync("local"); return; }
    let db = null, uid = null;
    try {
      const [dbNs, userNs] = await Promise.all([window.claude.use("db"), window.claude.use("user")]);
      db = dbNs;
      uid = userNs ? await userNs.id() : null;
    } catch (e) { console.warn(e); }
    if (!db || !uid) { setSync("local"); return; }
    const col = db.collection("data/users/" + uid);
    let first = true;
    const timer = setTimeout(() => setSync("offline"), 10000);
    col.onSnapshot((snap) => {
      clearTimeout(timer);
      const changed = new Set();
      if (first) {
        // The database wins over this device's cache; days only in the cache get uploaded.
        const remote = {};
        snap.docs.forEach((doc) => {
          const data = doc.data() || {};
          if (doc.id === "settings") { synced.settings = JSON.stringify(data.videos || {}); state.videos = { ...(data.videos || {}) }; return; }
          if (!doc.id.startsWith("d-")) return;
          const js = JSON.stringify(data.log || {});
          synced[doc.id] = js; remote[doc.id.slice(2)] = JSON.parse(js);
        });
        Object.keys(state.logs).forEach((d) => { if (!(d in remote) && hasData(state.logs[d])) remote[d] = state.logs[d]; });
        state.logs = remote;
        Object.keys(remote).forEach((d) => changed.add(d));
        first = false;
        cloud = { col };
        cache.set(state);
        flush();
      } else {
        snap.docChanges().forEach((ch) => {
          const id = ch.doc.id;
          if (ch.doc.metadata.hasPendingWrites) return; // our own write echoing back
          if (id === "settings") {
            const js = ch.type === "removed" ? "{}" : JSON.stringify((ch.doc.data() || {}).videos || {});
            if (JSON.stringify(state.videos) === (synced.settings ?? "{}")) state.videos = JSON.parse(js);
            synced.settings = js; changed.add("settings"); return;
          }
          if (!id.startsWith("d-")) return;
          const d = id.slice(2);
          const js = ch.type === "removed" ? null : JSON.stringify((ch.doc.data() || {}).log || {});
          const localDirty = bodyOf(state.logs[d]) !== (synced[id] ?? null);
          synced[id] = js;
          if (!localDirty) { if (js) state.logs[d] = JSON.parse(js); else delete state.logs[d]; changed.add(d); }
        });
        if (changed.size) cache.set(state);
      }
      if (!snap.metadata.fromCache && sync !== "saving") setSync("synced");
      if (changed.size) { listeners.forEach((fn) => fn()); remoteListeners.forEach((fn) => fn([...changed])); }
    }, (err) => {
      clearTimeout(timer);
      console.warn("Sync stopped", err);
      setSync(err && err.code === "revoked" ? "lost" : "error");
    });
  }
  setTimeout(connect, 0);

  const log = (s) => state.logs[s] || null;
  function ensureLog(s) { if (!state.logs[s]) state.logs[s] = {}; return state.logs[s]; }
  function setField(s, key, val) {
    const l = ensureLog(s);
    if (val === "" || val === null || val === undefined || (typeof val === "number" && isNaN(val))) delete l[key];
    else l[key] = val;
    save();
  }
  const hasData = (l) => l && Object.keys(l).some((k) => k !== "tl" || (l.tl && l.tl.some(Boolean)));

  /* ── Series helpers ── */
  function series(field) {
    return Object.keys(state.logs).sort()
      .filter((d) => typeof state.logs[d][field] === "number")
      .map((d) => ({ date: d, v: state.logs[d][field] }));
  }
  const weighIns = () => series("weight");
  function latest(field, onOrBefore = TODAY) {
    const s = series(field).filter((p) => p.date <= onOrBefore);
    return s[s.length - 1] || null;
  }
  function currentWeight() {
    const w = latest("weight");
    return w ? w.v : null;
  }
  // Least-squares slope (kg per day) over weigh-ins from the last `days` days.
  function trend(days = 21, upTo = TODAY) {
    const pts = weighIns().filter((p) => p.date <= upTo && diffDays(p.date, upTo) <= days);
    if (pts.length < 2) return null;
    const xs = pts.map((p) => diffDays(P.startDate, p.date));
    const ys = pts.map((p) => p.v);
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
    const my = ys.reduce((a, b) => a + b, 0) / ys.length;
    let num = 0, den = 0;
    xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) ** 2; });
    if (!den) return null;
    const slope = num / den;
    return { slope, perWeek: slope * 7, at: (s) => my + slope * (diffDays(P.startDate, s) - mx), n: pts.length };
  }

  /* Plan corridor: linear between start weight and the checkpoint ranges */
  function corridor() {
    const pts = [{ date: P.startDate, lo: P.startWeight, hi: P.startWeight }].concat(P.checkpoints.map((c) => ({ date: c.date, lo: c.lo, hi: c.hi })));
    return pts;
  }
  function corridorAt(s) {
    const pts = corridor();
    if (s <= pts[0].date) return { lo: pts[0].lo, hi: pts[0].hi };
    for (let i = 1; i < pts.length; i++) {
      if (s <= pts[i].date) {
        const a = pts[i - 1], b = pts[i];
        const t = diffDays(a.date, s) / diffDays(a.date, b.date);
        return { lo: a.lo + (b.lo - a.lo) * t, hi: a.hi + (b.hi - a.hi) * t };
      }
    }
    const last = pts[pts.length - 1];
    return { lo: last.lo, hi: last.hi };
  }

  /* ── Sunday weigh-in verdict (section 14 of the plan) ── */
  const VERDICT_ROWS = [
    ["Down 0.5–0.8 kg", "On plan", "Change nothing"],
    ["Down more than 1.2 kg (after week 3)", "Too fast — costs muscle", "Add 1 palm + 1 fist rice daily"],
    ["Down less, waist smaller", "Losing fat, holding muscle", "Change nothing"],
    ["No change 2 weeks, waist smaller", "Working", "Change nothing"],
    ["No change 2 weeks, waist same", "Stalled", "Remove 1 fist of rice"],
    ["Up", "Water after a hard week", "Change nothing, check next Sunday"]
  ];
  function verdict(upTo = TODAY) {
    const ws = weighIns().filter((p) => p.date <= upTo);
    if (!ws.length) return { status: "info", title: "No weigh-in yet", body: "Log your weight and waist on Wednesday 9 December — before eating — and every Sunday after.", row: -1 };
    const cur = ws[ws.length - 1];
    const prev = [...ws].reverse().find((p) => diffDays(p.date, cur.date) >= 5);
    if (!prev) return { status: "info", title: "Baseline logged", body: `${cur.v.toFixed(1)} kg on ${short(cur.date)}. The verdict appears after your next Sunday weigh-in.`, row: -1, cur };
    const waistOf = (d) => (state.logs[d] && typeof state.logs[d].waist === "number" ? state.logs[d].waist : null);
    const drop = +(prev.v - cur.v).toFixed(2);
    const wNow = waistOf(cur.date), wPrev = waistOf(prev.date);
    const waistDelta = wNow != null && wPrev != null ? +(wPrev - wNow).toFixed(1) : null; // + = smaller
    const wk = weekOf(cur.date);
    const base = { cur, prev, drop, waistDelta, week: wk };
    const prev2 = [...ws].reverse().find((p) => diffDays(p.date, cur.date) >= 12);
    const w2 = prev2 ? waistOf(prev2.date) : null;
    const waist2 = wNow != null && w2 != null ? +(w2 - wNow).toFixed(1) : null;

    if (wk <= 2 && drop > 0.8) return { ...base, status: "info", title: "Mostly water and salt", body: "The first one or two weigh-ins drop fast — 1.5 to 2.5 kg. That is not your real rate.", action: "Change nothing", row: -1 };
    if (drop < -0.2) return { ...base, status: "info", title: "Up — water after a hard week", body: "One week is not a direction.", action: VERDICT_ROWS[5][2], row: 5 };
    if (drop > 1.2 && wk > 3) return { ...base, status: "warn", title: "Too fast — costs muscle", body: `Down ${drop.toFixed(1)} kg in a week.`, action: VERDICT_ROWS[1][2], row: 1 };
    if (drop >= 0.5) return { ...base, status: "good", title: drop > 0.8 ? "On plan (fast side)" : "On plan", body: `Down ${drop.toFixed(1)} kg since ${short(prev.date)}.`, action: "Change nothing", row: 0 };
    if (prev2 && Math.abs(prev2.v - cur.v) < 0.3) {
      if (waist2 == null) return { ...base, status: "warn", title: "No change for 2 weeks", body: "Measure your waist — it decides between 'working' and 'stalled'.", action: "Log waist at the navel", row: -1 };
      if (waist2 >= 0.5) return { ...base, status: "good", title: "Working", body: `Weight flat for two weeks, waist ${waist2.toFixed(1)} cm smaller.`, action: VERDICT_ROWS[3][2], row: 3 };
      return { ...base, status: "warn", title: "Stalled", body: "Weight and waist flat for two weeks.", action: VERDICT_ROWS[4][2], row: 4 };
    }
    if (waistDelta != null && waistDelta >= 0.5) return { ...base, status: "good", title: "Losing fat, holding muscle", body: `Down ${Math.max(drop, 0).toFixed(1)} kg, waist ${waistDelta.toFixed(1)} cm smaller.`, action: VERDICT_ROWS[2][2], row: 2 };
    return { ...base, status: "info", title: "Down less than plan", body: `Down ${Math.max(drop, 0).toFixed(1)} kg this week. One change at a time, and never because of a single week — wait for three Sundays and a direction.`, action: "Change nothing yet", row: -1 };
  }

  /* ── Daily habit score (0–5) ── */
  function sessionsExpected(s) {
    const t = dayType(s);
    return t === "two" ? 2 : t === "sat" ? 1 : 0;
  }
  function score(s) {
    const l = state.logs[s];
    if (!hasData(l)) return null;
    const items = {
      water: (l.water || 0) >= waterTarget(s),
      palms: (l.palms || 0) >= 5,
      sleep: (l.sleep || 0) >= 7,
      sayur: (l.sayur || 0) >= 2,
      sessions: (() => { const e = sessionsExpected(s); if (!e) return true; return (l.am ? 1 : 0) + (e === 2 && l.pm ? 1 : 0) >= e; })()
    };
    return { n: Object.values(items).filter(Boolean).length, items };
  }

  /* ── Lifts ── */
  function liftHistory(exId, before) {
    return Object.keys(state.logs).sort()
      .filter((d) => (!before || d < before) && state.logs[d].lifts && state.logs[d].lifts[exId] && state.logs[d].lifts[exId].kg)
      .map((d) => ({ date: d, ...state.logs[d].lifts[exId] }));
  }
  function liftAdvice(exId, date) {
    const ex = P.exercises[exId];
    const h = liftHistory(exId, date);
    if (!h.length) return null;
    const last = h[h.length - 1], prev = h[h.length - 2];
    const step = ex.step || "+2 kg or more reps";
    if (last.speed === "slow") return { tone: "info", text: `Last: ${last.kg} kg, slowed down → repeat the weight.` };
    if (last.speed === "fast" && prev && prev.speed === "fast" && prev.kg === last.kg) return { tone: "good", text: `Last two at ${last.kg} kg moved fast → add weight (${step}).` };
    if (last.speed === "fast") return { tone: "info", text: `Last: ${last.kg} kg, fast. One more fast session, then add weight.` };
    return { tone: "info", text: `Last: ${last.kg} kg on ${short(last.date)}.` };
  }

  /* ── Milestones ── */
  function streak(pred, upTo = TODAY) {
    let best = 0, run = 0;
    for (let d = P.startDate; d <= upTo && d <= P.endDate; d = addDays(d, 1)) {
      if (pred(d)) { run++; best = Math.max(best, run); } else run = 0;
    }
    return best;
  }
  function milestones() {
    const ws = weighIns();
    const min = ws.length ? Math.min(...ws.map((p) => p.v)) : null;
    const lost = min != null ? P.startWeight - min : 0;
    const waists = series("waist");
    const waistDrop = waists.length > 1 ? waists[0].v - Math.min(...waists.map((p) => p.v)) : 0;
    const logged = (d) => hasData(state.logs[d]);
    const sundays = ws.filter((p) => weekday(p.date) === 0);
    return [
      { b: "0", name: "Baseline", sub: "Weight + waist on 9 Dec", on: ws.some((p) => p.date <= P.startDate) || ws.length > 0 && waists.length > 0 },
      { b: "SUN", name: "First Sunday weigh-in", sub: "13 Dec", on: sundays.length > 0 },
      { b: "−1", name: "First kilo", sub: "86.5 kg", on: lost >= 1 },
      { b: "−2.5", name: "Two and a half down", sub: "85.0 kg", on: lost >= 2.5 },
      { b: "85", name: "Checkpoint 1 zone", sub: "≤ 86 kg", on: min != null && min <= 86 },
      { b: "−5", name: "Five kilos", sub: "82.5 kg", on: lost >= 5 },
      { b: "83", name: "Checkpoint 2 zone", sub: "≤ 83 kg", on: min != null && min <= 83 },
      { b: "80", name: "Phase 1 done", sub: "80 kg", on: min != null && min <= 80 },
      { b: "−2cm", name: "Waist −2 cm", sub: "From your baseline", on: waistDrop >= 2 },
      { b: "−5cm", name: "Waist −5 cm", sub: "From your baseline", on: waistDrop >= 5 },
      { b: "7D", name: "7-day log streak", sub: "Log every day", on: streak(logged) >= 7 },
      { b: "4L", name: "Water × 7 days", sub: "Target hit 7 days running", on: streak((d) => (state.logs[d]?.water || 0) >= waterTarget(d)) >= 7 },
      { b: "5P", name: "5 palms × 7 days", sub: "Protein every day", on: streak((d) => (state.logs[d]?.palms || 0) >= 5) >= 7 },
      { b: "8H", name: "Sleep ≥ 7 h × 7", sub: "Lights out 23:00", on: streak((d) => (state.logs[d]?.sleep || 0) >= 7) >= 7 },
      { b: "WK4", name: "First light week", sub: "Done by 3 Jan", on: TODAY > "2027-01-03" }
    ];
  }

  /* ── Demo data (only in ?demo mode; separate storage key) ── */
  function seedDemo() {
    if (Object.keys(state.logs).length) return;
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const end = TODAY < P.endDate ? TODAY : P.endDate;
    for (let d = P.startDate; d <= end; d = addDays(d, 1)) {
      if (d === TODAY) continue;
      const wd = weekday(d), t = dayType(d), i = diffDays(P.startDate, d);
      const l = {};
      l.water = Math.round((waterTarget(d) - (rnd() < 0.3 ? 0.75 : 0) + (rnd() < 0.2 ? 0.25 : 0)) * 4) / 4;
      l.palms = Math.max(3, Math.min(5, Math.round((4.2 + rnd() * 1.2) * 2) / 2));
      l.sleep = Math.round((6.4 + rnd() * 1.9) * 4) / 4;
      l.sayur = rnd() < 0.65 ? 2 : 1;
      l.ate = rnd() < 0.85;
      if (t !== "rest") l.am = rnd() < 0.95;
      if (t === "two") l.pm = l.sleep >= 6 && rnd() < 0.88;
      if (wd === 0 || d === P.startDate) {
        const water = i < 6 ? 0 : 1.9;
        const fat = Math.max(0, i - 4) * 0.088;
        l.weight = +(P.startWeight - water - fat + (rnd() - 0.5) * 0.5).toFixed(1);
        if (d === P.startDate) l.weight = 87.5;
        l.waist = +(98 - i * 0.055 + (rnd() - 0.5) * 0.4).toFixed(1);
        if (d === P.startDate) l.waist = 98;
      }
      const wk = weekOf(d);
      const light = weekInfo(d)?.type === "Light";
      if (wd === 1 && wk >= 2) l.lifts = { "trap-dl": { kg: 70 + Math.floor((wk - 2) / 2) * 5 - (light ? 0 : 0), speed: rnd() < 0.75 ? "fast" : "slow" } };
      if (wd === 3) l.lifts = { "push-press": { kg: 10 + Math.floor((wk - 1) / 3) * 2, speed: rnd() < 0.7 ? "fast" : "slow" }, "row": { kg: 40 + Math.floor((wk - 1) / 2) * 2.5, speed: rnd() < 0.7 ? "fast" : "slow" } };
      l.notes = t === "two" ? "Class: technique + 3 rounds pads." : t === "sat" ? "Zone 2, talk test fine." : "";
      state.logs[d] = l;
    }
    save(true);
  }
  if (DEMO) seedDemo();

  /* ── Utils ── */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k === "html") el.innerHTML = v; // only used with static, trusted strings
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "dataset") Object.assign(el.dataset, v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(k));
    return el;
  }
  const kg = (v, d = 1) => (v == null ? "—" : v.toFixed(d));
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2200);
  }

  /* In-page confirm (the published page's frame blocks window.confirm) */
  function ask(message, okLabel = "OK", danger = false) {
    const dlg = $("#ask-modal");
    $("#ask-text").textContent = message;
    const ok = $("#ask-ok");
    ok.textContent = okLabel;
    ok.classList.toggle("danger", !!danger);
    return new Promise((resolve) => {
      const done = (v) => { dlg.close(); ok.onclick = null; $("#ask-cancel").onclick = null; dlg.oncancel = null; resolve(v); };
      ok.onclick = () => done(true);
      $("#ask-cancel").onclick = () => done(false);
      dlg.oncancel = () => done(false);
      dlg.showModal();
    });
  }
  /* Save a text file: <a download> locally, the downloads capability when published */
  async function saveFile(filename, text) {
    if (LOCAL) {
      const a = h("a", { href: URL.createObjectURL(new Blob([text], { type: "application/json" })), download: filename });
      document.body.append(a); a.click(); a.remove();
      return "saved";
    }
    try {
      const dl = window.claude && typeof window.claude.use === "function" ? await window.claude.use("downloads") : null;
      if (dl) { await dl.save({ filename, data: text }); return "saved"; }
    } catch (e) { console.warn(e); }
    try { await navigator.clipboard.writeText(text); return "copied"; } catch { return "failed"; }
  }

  window.P1 = {
    P, DEMO, KEY, TODAY, realToday, totalDays,
    parse, fmt, addDays, diffDays, short, long, dm, DOW, MON,
    weekOf, weekInfo, dayIndex, weekday, inPhase, dayType, waterTarget,
    get state() { return state; }, set state(v) { state = v; },
    LOCAL, save, onChange, onRemote, onSync, get sync() { return sync; }, log, ensureLog, setField, hasData,
    series, weighIns, latest, currentWeight, trend, corridor, corridorAt,
    VERDICT_ROWS, verdict, score, sessionsExpected, liftHistory, liftAdvice, milestones,
    $, $$, h, kg, toast, ask, saveFile
  };
})();
