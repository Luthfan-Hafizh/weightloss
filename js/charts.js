/* Hand-rolled SVG charts. Specs from the dataviz method: 2px lines, ≥8px
   markers with a 2px surface ring, hairline solid grid, one axis, crosshair +
   tooltip on lines, per-mark tooltip on bars, a table view for every chart. */
(function () {
  const { diffDays, addDays, dm, short, $, h } = window.P1;
  const NS = "http://www.w3.org/2000/svg";
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  function s(tag, attrs = {}, text) {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
    if (text != null) el.textContent = text;
    return el;
  }

  /* ── Tooltip (shared) ── */
  const tip = () => $("#tooltip");
  function showTip(x, y, title, rows) {
    const t = tip();
    t.replaceChildren(h("div", { class: "tt-date", text: title }),
      ...rows.map((r) => h("div", { class: "tt-row" },
        r.color ? h("span", { class: "tt-key", style: `background:${r.color}` }) : null,
        h("span", { class: "tt-val", text: r.value }),
        r.name ? h("span", { class: "tt-name", text: r.name }) : null)));
    t.hidden = false;
    const r = t.getBoundingClientRect();
    let left = x + 16, top = y - r.height - 12;
    if (left + r.width > innerWidth - 8) left = x - r.width - 16;
    if (top < 8) top = y + 16;
    t.style.left = `${Math.max(8, left)}px`;
    t.style.top = `${top}px`;
  }
  const hideTip = () => { tip().hidden = true; };

  /* ── Line chart over dates ──
     opts: { x0, x1, data:[{date,v}], band:[{date,lo,hi}], ranges:[{date,lo,hi,label}],
             goal:{v,label}, today, height, unit, decimals, yPad, compact, empty, tipExtra(date) } */
  function line(el, opts) {
    const W = Math.max(300, el.clientWidth || 600);
    const compact = !!opts.compact;
    const H = opts.height || (W < 560 ? 260 : 360);
    const m = { l: 40, r: compact ? 44 : 70, t: compact ? 12 : 18, b: compact ? 24 : 34 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const dec = opts.decimals ?? 1;
    const unit = opts.unit || "";
    const data = opts.data || [];

    // y-domain
    const vals = data.map((d) => d.v)
      .concat((opts.band || []).flatMap((b) => [b.lo, b.hi]))
      .concat((opts.ranges || []).flatMap((r) => [r.lo, r.hi]))
      .concat(opts.goal ? [opts.goal.v] : []);
    let yMin = vals.length ? Math.min(...vals) : 0, yMax = vals.length ? Math.max(...vals) : 1;
    const pad = opts.yPad ?? 0.8;
    yMin = Math.floor(yMin - pad); yMax = Math.ceil(yMax + pad);
    if (yMax - yMin < 2) yMax = yMin + 2;
    const span = yMax - yMin;
    const step = span <= 6 ? 1 : span <= 14 ? 2 : span <= 30 ? 5 : 10;
    yMin = Math.floor(yMin / step) * step; yMax = Math.ceil(yMax / step) * step;

    const days = diffDays(opts.x0, opts.x1);
    const x = (date) => m.l + (diffDays(opts.x0, date) / days) * iw;
    const y = (v) => m.t + (1 - (v - yMin) / (yMax - yMin)) * ih;

    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    const accent = css("--accent"), surface = css("--surface"), text = css("--text"), text2 = css("--text-2");

    // grid + y axis
    const grid = s("g", { class: "grid" }), ax = s("g", { class: "axis axis-y" });
    for (let v = yMin; v <= yMax + 1e-9; v += step) {
      grid.append(s("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }));
      ax.append(s("text", { x: m.l - 8, y: y(v) + 4 }, String(v)));
    }
    svg.append(grid, ax);

    // x axis ticks: weekly Mondays, thinned to fit
    const axx = s("g", { class: "axis" });
    const ticks = [];
    let t0 = opts.x0; while (window.P1.parse(t0).getDay() !== 1 && diffDays(opts.x0, t0) < 7) t0 = addDays(t0, 1);
    for (let d = t0; d <= opts.x1; d = addDays(d, 7)) ticks.push(d);
    const every = Math.ceil(ticks.length / Math.max(2, Math.floor(iw / (compact ? 90 : 70))));
    ticks.forEach((d, i) => {
      if (i % every) return;
      axx.append(s("text", { x: x(d), y: H - m.b + 18, "text-anchor": "middle" }, dm(d)));
    });
    svg.append(axx);

    // corridor band
    if (opts.band && opts.band.length > 1) {
      const top = opts.band.map((b) => `${x(b.date)},${y(b.hi)}`);
      const bot = opts.band.slice().reverse().map((b) => `${x(b.date)},${y(b.lo)}`);
      svg.append(s("polygon", { points: top.concat(bot).join(" "), fill: text, "fill-opacity": 0.07 }));
    }
    // goal hairline
    if (opts.goal) {
      svg.append(s("line", { x1: m.l, x2: W - m.r, y1: y(opts.goal.v), y2: y(opts.goal.v), stroke: text2, "stroke-width": 1, "shape-rendering": "crispEdges" }));
      svg.append(s("text", { class: "lbl", x: W - m.r + 8, y: y(opts.goal.v) + 4 }, opts.goal.label));
    }
    // checkpoint range bars
    (opts.ranges || []).forEach((r) => {
      const cx = x(r.date), top = y(r.hi), bot = y(r.lo);
      svg.append(s("rect", { x: cx - 5, y: top, width: 10, height: Math.max(4, bot - top), rx: 4, fill: text, "fill-opacity": 0.22 }));
      if (!compact && r.label) svg.append(s("text", { class: "lbl", x: cx, y: top - 8, "text-anchor": cx > W - m.r - 30 ? "end" : "middle" }, r.label));
    });
    // today marker
    if (opts.today && opts.today >= opts.x0 && opts.today <= opts.x1) {
      const tx = x(opts.today);
      svg.append(s("line", { x1: tx, x2: tx, y1: m.t, y2: H - m.b, stroke: css("--line-2"), "stroke-width": 1, "shape-rendering": "crispEdges" }));
      if (!compact) svg.append(s("text", { class: "lbl", x: tx + 6, y: m.t + 10 }, "Today"));
    }

    // data
    if (data.length) {
      if (data.length > 1) {
        svg.append(s("path", { d: "M" + data.map((p) => `${x(p.date)},${y(p.v)}`).join("L"), fill: "none", stroke: accent, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }));
      }
      const dots = s("g");
      data.forEach((p, i) => {
        const last = i === data.length - 1;
        if (!compact || last || data.length <= 14) dots.append(s("circle", { cx: x(p.date), cy: y(p.v), r: last ? 5 : 4, fill: accent, stroke: surface, "stroke-width": 2 }));
      });
      svg.append(dots);
      const lp = data[data.length - 1];
      svg.append(s("text", { class: "lbl-strong", x: x(lp.date) + 10, y: y(lp.v) + 4 }, `${lp.v.toFixed(dec)}${unit ? " " + unit : ""}`));
    } else if (opts.empty) {
      svg.append(s("text", { class: "empty-msg", x: m.l + iw / 2, y: m.t + ih / 2 }, opts.empty));
    }

    // hover layer: crosshair snaps to nearest logged point
    const cross = s("line", { class: "crosshair", y1: m.t, y2: H - m.b, visibility: "hidden" });
    const ring = s("circle", { r: 7, fill: "none", stroke: text, "stroke-width": 2, visibility: "hidden" });
    const hit = s("rect", { x: m.l, y: 0, width: iw, height: H, fill: "transparent", tabindex: data.length ? 0 : -1, role: "presentation" });
    svg.append(cross, ring, hit);
    let idx = -1;
    function focusPoint(i, cx, cy) {
      if (!data.length) return;
      idx = Math.max(0, Math.min(data.length - 1, i));
      const p = data[idx];
      const px = x(p.date), py = y(p.v);
      cross.setAttribute("x1", px); cross.setAttribute("x2", px); cross.setAttribute("visibility", "visible");
      ring.setAttribute("cx", px); ring.setAttribute("cy", py); ring.setAttribute("visibility", "visible");
      const rows = [{ value: `${p.v.toFixed(dec)} ${unit}`.trim(), name: opts.seriesName || "", color: accent }];
      if (opts.tipExtra) rows.push(...opts.tipExtra(p));
      const box = svg.getBoundingClientRect();
      const scale = box.width / W;
      showTip(cx ?? box.left + px * scale, cy ?? box.top + py * scale, short(p.date), rows);
    }
    function nearest(evt) {
      const box = svg.getBoundingClientRect();
      const mx = (evt.clientX - box.left) * (W / box.width);
      let best = 0, bd = Infinity;
      data.forEach((p, i) => { const d = Math.abs(x(p.date) - mx); if (d < bd) { bd = d; best = i; } });
      return best;
    }
    hit.addEventListener("pointermove", (e) => focusPoint(nearest(e), e.clientX, e.clientY));
    hit.addEventListener("pointerdown", (e) => focusPoint(nearest(e), e.clientX, e.clientY));
    const clear = () => { cross.setAttribute("visibility", "hidden"); ring.setAttribute("visibility", "hidden"); hideTip(); };
    hit.addEventListener("pointerleave", clear);
    hit.addEventListener("blur", clear);
    hit.addEventListener("focus", () => focusPoint(idx < 0 ? data.length - 1 : idx));
    hit.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { focusPoint(idx - 1); e.preventDefault(); }
      if (e.key === "ArrowRight") { focusPoint(idx + 1); e.preventDefault(); }
      if (e.key === "Escape") clear();
    });

    el.replaceChildren(svg);
  }

  /* ── Horizontal bars with a threshold, emphasis colouring ── */
  function hbars(el, opts) {
    const W = Math.max(300, el.clientWidth || 600);
    const rows = opts.data;
    const narrow = W < 520;
    const labelW = narrow ? 0 : Math.min(240, W * 0.38);
    const rowH = narrow ? 46 : 30, barH = narrow ? 14 : 18;
    const m = { l: labelW + 8, r: 52, t: 22, b: 8 };
    const H = m.t + rows.length * rowH + m.b;
    const max = Math.max(...rows.map((r) => r.v));
    const xs = (v) => m.l + (v / max) * (W - m.l - m.r);
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    const accent = css("--accent"), muted = "#4d4a44", surface = css("--surface");

    // threshold
    const tx = xs(opts.threshold);
    svg.append(s("line", { x1: tx, x2: tx, y1: m.t - 8, y2: H - m.b, stroke: css("--text-2"), "stroke-width": 1, "shape-rendering": "crispEdges" }));
    svg.append(s("text", { class: "lbl", x: tx + 6, y: m.t - 10 }, opts.thresholdLabel));

    rows.forEach((r, i) => {
      const top = m.t + i * rowH + (narrow ? 20 : (rowH - barH) / 2);
      const x0 = m.l, x1 = Math.max(x0 + 6, xs(r.v)), rad = 4;
      const good = r.v <= opts.threshold;
      const g = s("g", { tabindex: 0, role: "img", "aria-label": `${r.food}: ${r.label} kcal per gram of protein` });
      g.append(s("path", {
        d: `M${x0},${top}H${x1 - rad}Q${x1},${top} ${x1},${top + rad}V${top + barH - rad}Q${x1},${top + barH} ${x1 - rad},${top + barH}H${x0}Z`,
        fill: good ? accent : muted
      }));
      if (narrow) g.append(s("text", { class: "lbl", x: m.l, y: top - 6 }, r.food));
      else g.append(s("text", { class: "lbl", x: labelW, y: top + barH / 2 + 4, "text-anchor": "end" }, r.food));
      g.append(s("text", { class: "lbl-strong", x: x1 + 8, y: top + barH / 2 + 4 }, r.label));
      // generous hit area
      const hitEl = s("rect", { x: 0, y: m.t + i * rowH, width: W, height: rowH, fill: "transparent" });
      g.prepend(hitEl);
      const show = (cx, cy) => showTip(cx, cy, r.food, [{ value: `${r.label} kcal / g protein`, color: good ? accent : muted, name: good ? "good value" : "poor value" }]);
      g.addEventListener("pointermove", (e) => show(e.clientX, e.clientY));
      g.addEventListener("pointerleave", hideTip);
      g.addEventListener("focus", () => { const b = g.getBoundingClientRect(); show(b.left + b.width * 0.6, b.top); });
      g.addEventListener("blur", hideTip);
      g.addEventListener("pointerenter", () => g.querySelector("path").setAttribute("fill-opacity", 0.8));
      g.addEventListener("pointerout", () => g.querySelector("path").removeAttribute("fill-opacity"));
      svg.append(g);
    });
    void surface;
    el.replaceChildren(svg);
  }

  /* ── Table view (every chart has one) ── */
  function table(el, headers, rows) {
    const t = h("table", { class: "data-table" },
      h("thead", null, h("tr", null, headers.map((x) => h("th", { text: x })))),
      h("tbody", null, rows.map((r) => h("tr", null, r.map((c) => h("td", { text: c }))))));
    el.replaceChildren(t);
  }

  window.Charts = { line, hbars, table, showTip, hideTip };
})();
