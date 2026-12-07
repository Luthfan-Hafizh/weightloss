/* Progress photos in IndexedDB (never leaves the browser) + before/after slider. */
(function () {
  const { $, h, DEMO, short, toast } = window.P1;
  const DB = DEMO ? "p1-photos-demo" : "p1-photos";
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore("photos", { keyPath: "id", autoIncrement: true });
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction("photos", mode);
      const out = fn(t.objectStore("photos"));
      t.oncomplete = () => res(out && "result" in out ? out.result : undefined);
      t.onerror = () => rej(t.error);
    });
  }
  const all = () => tx("readonly", (s) => s.getAll());
  const add = (rec) => tx("readwrite", (s) => s.add(rec));
  const del = (id) => tx("readwrite", (s) => s.delete(id));
  const clear = () => tx("readwrite", (s) => s.clear());

  async function downscale(file, max = 1200) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise((res) => c.toBlob(res, "image/jpeg", 0.85));
  }

  const urls = new Map();
  const urlFor = (rec) => { if (!urls.has(rec.id)) urls.set(rec.id, URL.createObjectURL(rec.blob)); return urls.get(rec.id); };
  let selA = null, selB = null;

  async function render() {
    const view = $("#photo-view").value;
    let recs = [];
    try { recs = (await all()).filter((r) => r.view === view).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id)); }
    catch { $("#photos").replaceChildren(h("p", { class: "muted", text: "Photos need IndexedDB, which this browser blocked." })); return; }
    const root = $("#photos");
    if (!recs.length) {
      root.replaceChildren(h("div", { class: "photo-empty" }, h("div", null,
        h("strong", { text: `No ${view} photos yet` }),
        h("p", { class: "muted", text: "Take one on Wednesday 9 December before eating, then every few Sundays — same light, same spot. Pick the date in the Daily log first; the photo is saved to that date." }))));
      return;
    }
    if (!recs.find((r) => r.id === selA)) selA = recs[0].id;
    if (!recs.find((r) => r.id === selB)) selB = recs[recs.length - 1].id;
    const A = recs.find((r) => r.id === selA), B = recs.find((r) => r.id === selB);

    const after = h("div", { class: "after-wrap" }, h("img", { src: urlFor(B), alt: `${view} photo ${short(B.date)}` }));
    const handle = h("div", { class: "handle" });
    const range = h("input", { type: "range", min: 0, max: 100, value: 50, "aria-label": "Compare before and after" });
    range.addEventListener("input", () => { after.style.clipPath = `inset(0 0 0 ${range.value}%)`; handle.style.left = `${range.value}%`; });
    const cmp = h("div", { class: "compare" },
      h("img", { src: urlFor(A), alt: `${view} photo ${short(A.date)}` }), after, handle,
      h("span", { class: "tag l", text: `Before · ${short(A.date)}` }), h("span", { class: "tag r", text: `After · ${short(B.date)}` }), range);

    const list = h("div", null,
      h("div", { class: "photo-list" }, recs.map((r) => h("div", { class: `thumb${r.id === selA ? " sel-a" : ""}${r.id === selB ? " sel-b" : ""}` },
        h("button", { type: "button", style: "all:unset;cursor:pointer;display:block;width:100%;height:100%", title: "Click: set as After · Shift-click: set as Before", "aria-label": `Photo ${short(r.date)}`, onclick: (e) => { if (e.shiftKey) selA = r.id; else selB = r.id; render(); } },
          h("img", { src: urlFor(r), alt: "" }), h("span", { text: short(r.date) })),
        h("button", { type: "button", class: "del", "aria-label": `Delete photo ${short(r.date)}`, text: "✕", onclick: async () => { if (await window.P1.ask(`Delete the ${view} photo from ${short(r.date)}? This can't be undone.`, "Delete photo", true)) { await del(r.id); URL.revokeObjectURL(urls.get(r.id)); urls.delete(r.id); render(); } } })))),
      h("p", { class: "photo-help", text: "Click a photo to set it as After (orange). Shift-click to set Before (white). Drag the slider to compare." }),
      h("div", { class: "btn-row" },
        h("button", { class: "pill-btn ghost", type: "button", text: "Before = first", onclick: () => { selA = recs[0].id; render(); } }),
        h("button", { class: "pill-btn ghost", type: "button", text: "After = latest", onclick: () => { selB = recs[recs.length - 1].id; render(); } })));
    root.replaceChildren(cmp, list);
  }

  async function onFile(file, date) {
    if (!file) return;
    try {
      const blob = await downscale(file);
      await add({ date, view: $("#photo-view").value, blob, added: Date.now() });
      selB = null;
      toast(`Photo saved to ${short(date)}`);
      render();
    } catch (e) { console.error(e); toast("Couldn't read that image"); }
  }

  async function exportAll() {
    const recs = await all().catch(() => []);
    return Promise.all(recs.map((r) => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res({ date: r.date, view: r.view, data: fr.result }); fr.readAsDataURL(r.blob); })));
  }
  async function importAll(list) {
    await clear();
    for (const p of list || []) {
      const blob = await (await fetch(p.data)).blob();
      await add({ date: p.date, view: p.view, blob, added: Date.now() });
    }
    render();
  }

  window.Photos = { render, onFile, exportAll, importAll, clear };
})();
