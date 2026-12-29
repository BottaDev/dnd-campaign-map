// ── Chronicle graph — view
// Browser only: the Characters section's graph mode (#/characters/graph[/<personId>]), the "See in the graph" link on a
// character's page and the page's "Relations in detail" block — React elements through the ui facade (ui.h), registered
// with ChronicleViews (docs/plans/SHARED_ARCHITECTURE.md §7, §12). Data comes from ChronicleGraph (the pure module);
// what this file keeps is visit state only, in ui.local:
//   { center, filters, filtersOpen, byCenter: { <personId>: { expanded: [ids], view: {k,cx,cy}|null, selected: {kind,id}|null, focus } } }
// so Back from a person's page returns to the same centre, expansion, zoom, selection and filters.
// Pan and zoom move only the world's transform (applied directly while the gesture lasts, saved when it ends); the
// nodes and edges are one memoized SVG subtree, rebuilt only when what they show changes. Narrative dates come from the
// calendar feature (ChronicleModel.peer); without it an event's own row still says its campaign day.
(function (root) {
  const Views = root.ChronicleViews, G = root.ChronicleGraph;
  if (!Views || !G) return;

  const SECTION = "characters", MODE = "graph";
  const MOVE_TOLERANCE = 6;                        // px: a press that moves further is a pan, not a click
  const FAMILIES = ["turning", "social", "neutral", "arcane", "vision", "discovery", "journey", "conflict", "member"];
  const KEY_DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  const famOf = type => (G.RELATION_TYPES[type] || G.RELATION_TYPES.unknown).family;
  const famCls = type => (famOf(type) === "member" ? "cc-gf-member" : `ev-${famOf(type)}`);

  const css = id => (root.CSS && root.CSS.escape ? root.CSS.escape(id) : String(id).replace(/["\\]/g, "\\$&"));

  // ── Gesture state (one graph on screen at a time) ─────────────────────────
  // The viewport, its element and the pose being shown: `pose` follows the gesture, `from` remembers what it was worked
  // out from (centre, saved view, layout), so a re-render during a drag never throws the gesture back.
  const g = { vp: null, el: null, world: null, pose: null, from: {}, down: null, commitTimer: null, ro: null, api: null };

  // ── Visit state ───────────────────────────────────────────────────────────
  const stateOf = (ui, c) => ((ui.local.byCenter || {})[c] || {});
  function patch(ui, c, p, cb) {
    ui.setLocal(cur => { const by = cur.byCenter || {}; return { byCenter: { ...by, [c]: { ...(by[c] || {}), ...p } } }; }, cb);
  }
  // Filters hold for every centre; what they leave is laid out anew, so no saved view is kept for it.
  function setFilters(ui, f) {
    ui.setLocal(cur => ({ filters: G.normalizeFilters(f), byCenter: Object.fromEntries(Object.entries(cur.byCenter || {}).map(([k, s]) => [k, { ...s, view: null }])) }));
  }
  function centreOf(ui, arg) {
    const m = ui.model, a = arg != null && arg !== "" ? String(arg) : null;
    if (a) return a;
    const last = ui.local.center;
    return last && m.personById.has(last) ? last : G.defaultCenter(m);
  }
  function goCentre(ui, id) {
    ui.setLocal({ center: id });
    ui.navigate(ui.viewHref(SECTION, MODE, id));
    const p = ui.model.personById.get(id);
    if (p) ui.say(about(ui, "graph.say.centred", { name: p }));
  }

  // ── Derived data, memoized on what it depends on ──────────────────────────
  const memo = {};
  function cached(slot, deps, fn) {
    const c = memo[slot];
    if (c && c.deps.length === deps.length && c.deps.every((d, i) => d === deps[i])) return c.val;
    const val = fn();
    memo[slot] = { deps, val };
    return val;
  }
  function graphData(m, c, expanded, filters, shape) {
    return cached("data", [m, c, expanded.join("\u0001"), JSON.stringify(filters), shape], () => {
      const base = G.ego(m, c, expanded), view = G.applyFilters(base, filters, m), lay = G.layout(view, m, shape), geo = G.edgeGeometry(view, lay);
      return { base, view, lay, geo, box: G.extent(lay, geo), list: G.listOf(view), history: G.historyOf(view, m), options: G.filterOptions(base, m), nodeById: new Map(view.nodes.map(n => [n.id, n])) };
    });
  }

  // ── The pose: which part of the graph is on the plate ─────────────────────
  // { k, cx, cy } = screen pixels per world unit, and the world point (from the graph's centre) in the middle of the
  // plate. In these units a bigger layout (somebody expanded) or a smaller plate neither rescales nor moves what is on
  // screen. The page's viewport only wires the wheel, the drag and the pinch: its own arithmetic is relative to a world
  // as wide as the plate, which pins a small graph to the middle, under the card.
  const ZOOM = { min: 0.3, max: 3, read: 0.8, fit: 1.35 }, PAD = 10;
  // The proportions of the drawing: a phone's plate is taller than wide, the narrowest ones more so.
  const shapeOf = ui => (!ui.isMobile ? "round" : root.innerWidth < 360 ? "slim" : "tall");
  const same = (a, b) => !!a && !!b && Math.abs(a.k - b.k) < 1e-4 && Math.abs(a.cx - b.cx) < 0.5 && Math.abs(a.cy - b.cy) < 0.5;
  const ready = () => !!(g.api && g.world && g.el && g.el.clientWidth);
  // The part of the plate for the graph: under the buttons where they take much of its width (a phone), and clear of the
  // open card — beside it when it is docked, above it otherwise.
  function freeArea(whole) {
    const w = g.el.clientWidth, ctl = boxOf(".cc-graph-ctl"), card = whole ? null : boxOf(".cc-graph-panel");
    const area = { x0: 0, y0: ctl && ctl.x1 > w / 3 ? ctl.y1 : 0, x1: w, y1: g.el.clientHeight };
    if (card && card.x0 > card.y0) area.x1 = card.x0; else if (card) area.y1 = card.y0;
    return area;
  }
  // Something laid over the plate, in the plate's own pixels (null when it is not there).
  function boxOf(selector) {
    const el = g.el.parentNode.querySelector(selector), p = g.el.getBoundingClientRect(), r = el && el.getBoundingClientRect();
    return r && { x0: r.left - p.left, y0: r.top - p.top, x1: r.right - p.left, y1: r.bottom - p.top };
  }
  const midOf = b => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 });
  // The pose that shows a world point in the middle of an area of the plate.
  function aim(area, k, at) {
    const m = midOf(area), s = g.api.d.lay.size;
    return { k, cx: at.x - s / 2 - (m.x - g.el.clientWidth / 2) / k, cy: at.y - s / 2 - (m.y - g.el.clientHeight / 2) / k };
  }
  // Fitted: everybody and their names, as large as they fit.
  function fitPose(area) {
    const b = g.api.d.box;
    return aim(area, Math.min(ZOOM.fit, (area.x1 - area.x0 - 2 * PAD) / (b.x1 - b.x0), (area.y1 - area.y0 - 2 * PAD) / (b.y1 - b.y0)), midOf(b));
  }
  // The view before anyone moves it: fitted, or on a plate too small to read it so (a phone), readable: whole across, or
  // down, where it fits, around the centre where it does not — or, with the buttons over it, from its top: nobody starts
  // under them, and the centre stays in sight. A card opening does not change it.
  function startPose() {
    const area = freeArea(true), f = fitPose(area), s = g.api.d.lay.size, b = g.api.d.box, all = midOf(b), k = ZOOM.read;
    if (f.k >= k) return f;
    const half = (area.y1 - area.y0) / 2 / k;
    return aim(area, k, { x: (b.x1 - b.x0) * k <= area.x1 - area.x0 ? all.x : s / 2, y: b.y1 - b.y0 <= 2 * half ? all.y : area.y0 ? Math.max(b.y0 - PAD / k + half, s / 2 - half + 70 / k) : s / 2 });
  }
  // Never past the graph: the middle of the free area stays on it. Never smaller than needed to see it all.
  function bound(p) {
    const area = freeArea(), k = Math.max(Math.min(ZOOM.min, fitPose(area).k), Math.min(ZOOM.max, p.k)), b = g.api.d.box, lo = aim(area, k, { x: b.x0, y: b.y0 }), hi = aim(area, k, { x: b.x1, y: b.y1 });
    return { k, cx: Math.min(hi.cx, Math.max(lo.cx, p.cx)), cy: Math.min(hi.cy, Math.max(lo.cy, p.cy)) };
  }
  function apply() {
    const w = g.el.clientWidth, h = g.el.clientHeight, p = g.pose, s = g.api.d.lay.size, r = n => Math.round(n * 10) / 10;
    g.world.style.transform = `translate(${r(w / 2 - (s / 2 + p.cx) * p.k)}px,${r(h / 2 - (s / 2 + p.cy) * p.k)}px) scale(${Math.round(p.k * s / w * 1e4) / 1e4})`;
  }
  // After every render and every change of the plate's size: the saved view, or the one in use, or a fitted one — which
  // is worked out again while nobody has moved it and what it fits changes.
  function settle(resized) {
    if (!ready()) return;
    const a = g.api, f = g.from, moved = f.centre !== a.centre || f.view !== a.view;
    if (moved) g.pose = a.view ? { ...a.view } : null;
    if (!a.view && (resized || f.lay !== a.d.lay)) g.pose = null;
    g.from = { centre: a.centre, view: a.view, lay: a.d.lay };
    if (!g.pose) { g.pose = startPose(); if (a.person) uncover([a.person]); }
    apply();
  }
  // The view the gesture ended on is saved for this centre (Back and the language switch find it again).
  function commit() {
    clearTimeout(g.commitTimer); g.commitTimer = null;
    if (ready() && g.pose && !same(g.pose, g.api.view || startPose())) patch(g.api.ui, g.api.centre, { view: { ...g.pose } });
  }
  function panBy(dx, dy) { const p = g.pose; g.pose = bound({ k: p.k, cx: p.cx - dx / p.k, cy: p.cy - dy / p.k }); apply(); }
  // Zoom about a point of the plate: what lies under it stays there.
  function zoomAt(x, y, f) {
    const p = g.pose, k = bound({ ...p, k: p.k * f }).k, dx = x - g.el.clientWidth / 2, dy = y - g.el.clientHeight / 2;
    g.pose = bound({ k, cx: p.cx + dx / p.k - dx / k, cy: p.cy + dy / p.k - dy / k }); apply();
  }
  function zoomBy(f) { if (!ready()) return; const m = midOf(freeArea()); zoomAt(m.x, m.y, f); commit(); }
  function fit() { if (!ready()) return; g.pose = fitPose(freeArea()); apply(); commit(); }
  // Bring people into the free area, moving as little as possible: all of them, or the first one when they do not fit.
  function reveal(ids) { if (ready() && g.pose) { uncover(ids); apply(); commit(); } }
  function uncover(ids) {
    const lay = g.api.d.lay, bodies = ids.map(id => lay.nodes.get(id)).filter(Boolean).map(G.bounds), f = freeArea(), p = g.pose, s = lay.size;
    if (!bodies.length) return;
    const all = bodies.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }));
    const box = (all.x1 - all.x0) * p.k <= f.x1 - f.x0 - 2 * PAD && (all.y1 - all.y0) * p.k <= f.y1 - f.y0 - 2 * PAD ? all : bodies[0];
    // How far the span a–b must move to lie within lo–hi (centred there when it is longer).
    const shift = (a, b, lo, hi) => (b - a > hi - lo ? (lo + hi - a - b) / 2 : a < lo ? lo - a : b > hi ? hi - b : 0);
    const X = x => g.el.clientWidth / 2 + (x - s / 2 - p.cx) * p.k, Y = y => g.el.clientHeight / 2 + (y - s / 2 - p.cy) * p.k;
    const dx = shift(X(box.x0), X(box.x1), f.x0 + PAD, f.x1 - PAD), low = shift(Y(box.y0), Y(box.y1), f.y0 + PAD, f.y1 - PAD), b = boxOf(".cc-graph-ctl");
    // Not behind the buttons either.
    const dy = b && X(box.x0) + dx < b.x1 && Y(box.y0) + low < b.y1 ? b.y1 + PAD - Y(box.y0) : low;
    if (dx || dy) g.pose = { k: p.k, cx: p.cx - dx / p.k, cy: p.cy - dy / p.k };
  }
  // Stable ref for the plate (a new function at every render would detach and re-attach the viewport each time).
  const vpRef = el => attach(g.api && g.api.ui, el);
  function attach(ui, el) {
    if (el === g.el || (el && !ui)) return;
    if (g.el) { g.vp.detach(); if (g.ro) g.ro.disconnect(); }
    g.el = el;
    if (!el) return;
    if (!g.vp) g.vp = ui.Viewport({ aspectRatio: 1 });
    g.vp.attach(el, panBy,
      (x, y, f) => { zoomAt(x, y, f); clearTimeout(g.commitTimer); g.commitTimer = setTimeout(commit, 300); },
      () => { el.style.cursor = ""; commit(); });
    if (root.ResizeObserver) { g.ro = new root.ResizeObserver(() => settle(true)); g.ro.observe(el); }
    settle(true);
  }
  function focusNode(id) {
    const el = g.el && g.el.querySelector(`[data-node="${css(id)}"]`);
    if (el) el.focus({ preventScroll: true });
  }

  // ── The SVG: edges, then nodes ────────────────────────────────────────────
  // (its emblem where the records give one, as everywhere else; for anybody else, two letters; a picture lies over them)
  function nodeShape(h, p, r, ui) {
    const cat = p.category, em = ui && ui.personEmblem(p), src = ui && ui.picOf(p);
    const e = r * 1.05, letter = !ui ? null : em !== "person" ? h("g", { key: "m", className: "cc-gn-e", transform: `translate(${-e / 2} ${-e / 2})` }, ui.emblem(em, { size: e })) : h("text", { key: "m", className: "cc-gn-m", dy: "0.35em" }, ui.letters(p));
    // Of anybody but a person the shape stays around the picture, as in the directory (css/people.css).
    const shaped = cat === "deity" || cat === "creature" || cat === "faction", i = shaped ? r * 0.74 : r;
    if (src) return [...(shaped ? nodeShape(h, { category: cat }, r) : [h("circle", { key: "bg", className: "cc-gn-shape", r })]), letter,
      h("image", { key: src, href: src, x: -i, y: -i, width: 2 * i, height: 2 * i, clipPath: "url(#cc-gclip)", preserveAspectRatio: "xMidYMid slice", onError: ev => { ev.currentTarget.style.display = "none"; } }),
      shaped ? null : h("circle", { key: "rim", className: "cc-gn-rim", r })];
    if (cat === "deity") return [h("circle", { key: "o", className: "cc-gn-shape", r }), h("circle", { key: "i", className: "cc-gn-inner", r: r - 5 }), letter];
    if (cat === "creature") return [h("path", { key: "d", className: "cc-gn-shape", d: `M0 ${-r}L${r} 0L0 ${r}L${-r} 0Z` }), letter];
    if (cat === "faction") return [h("path", { key: "s", className: "cc-gn-shape", d: `M${-r * 0.85} ${-r * 0.8}H${r * 0.85}V${r * 0.05}C${r * 0.85} ${r * 0.55} ${r * 0.4} ${r * 0.85} 0 ${r}C${-r * 0.4} ${r * 0.85} ${-r * 0.85} ${r * 0.55} ${-r * 0.85} ${r * 0.05}Z` }), letter];
    return [h("circle", { key: "c", className: "cc-gn-shape", r }), letter];
  }
  // The ties in words are those of one person: the chosen one, else the centre (of a chosen tie, only itself); a
  // suspected one between others keeps its "?". Once something is chosen, everything it does not touch recedes.
  function buildSvg(ui, d, sel, focus, matches, hitR, onKey) {
    const { h, t, model: m } = ui, { view, lay, geo } = d, c = view.center;
    const selNode = sel && sel.kind === "node" ? sel.id : null, selEdge = sel && sel.kind === "edge" ? sel.id : null, hub = selNode || c;
    const geoById = new Map(geo.map(x => [x.id, x])), named = new Set(view.edges.filter(e => (selEdge ? e.id === selEdge : e.from === hub || e.to === hub)));
    const lit = sel ? new Set([...named].flatMap(e => [e.from, e.to]).concat(selNode || [])) : null;
    const words = new Map([...named].map(e => [e.id, tieWords(ui, e)]).concat(view.edges.filter(e => !named.has(e) && unsure(e)).map(e => [e.id, ["?"]])).filter(x => x[1].length));
    const places = G.labelPlaces(lay, geo, [...words]);
    const edges = view.edges.map(e => {
      const gm = geoById.get(e.id), at = places.get(e.id); if (!gm) return null;
      const dim = matches ? !(matches.has(e.from) && matches.has(e.to)) : !!sel && !named.has(e);
      const cls = `cc-ge ${famCls(e.type)}${looks(e)}` + (e.origin === "faction" ? " is-member" : "")
        + (selEdge === e.id ? " is-sel" : selNode && named.has(e) ? " is-near" : "") + (dim ? " is-dim" : "");
      return h("g", { key: e.id, className: cls, "data-edge": e.id, onClick: ev => { ev.stopPropagation(); if (!moved(ev)) openTie(ui, c, e); } },
        h("title", null, `${pairText(ui, e)} · ${tieText(ui, e)}`),
        h("path", { className: "cc-ge-l", d: gm.d, markerEnd: e.directed ? `url(#cc-ga-${famOf(e.type)})` : undefined }),
        h("path", { className: "cc-ge-hit", d: gm.d }),
        at ? h("text", { className: "cc-ge-t" }, words.get(e.id).map((line, i, all) => h("tspan", { key: i, x: at.x, y: at.y + (i - (all.length - 1) / 2) * G.LAYOUT.tieLineH, dy: "0.35em" }, line))) : null);
    });
    const nodes = view.nodes.map(n => {
      const p = m.personById.get(n.id), pos = lay.nodes.get(n.id); if (!p || !pos) return null;
      const r = pos.r, isC = n.id === c, more = n.hiddenCount, b = G.badgeOf(pos), dim = matches ? !matches.has(n.id) : !!lit && !lit.has(n.id);
      const cls = `cc-gn cat-${p.category}` + (isC ? " is-centre" : "") + (selNode === n.id ? " is-sel" : "") + (matches && !dim ? " is-match" : "") + (dim ? " is-dim" : "");
      const kind = p.kind === "pc" ? t("kinds.partyMember") : t(`personCategoryOne.${p.category}`);
      const aria = [p.name, kind, isC ? t("graph.isCentre") : "", more ? t("graph.more", { count: more }) : ""].filter(Boolean).join(", ");
      return h("g", { key: n.id, className: cls, transform: `translate(${pos.x} ${pos.y})`, "data-node": n.id, role: "button", tabIndex: focus === n.id ? 0 : -1,
          "aria-label": aria, "aria-pressed": selNode === n.id ? "true" : "false", onClick: ev => { ev.stopPropagation(); if (!moved(ev)) choose(ui, c, n.id); } },
        h("circle", { className: "cc-gn-hit", r: Math.max(hitR, r + 4) }),
        h("circle", { className: "cc-gn-ring", r: r + 5 }),
        ...nodeShape(h, p, r, ui),
        h("text", { className: "cc-gn-l" }, pos.name.map((line, i) => h("tspan", { key: i, x: 0, y: r + 17 + i * (G.LAYOUT.nameLineH + (isC ? 1 : 0)) }, line))),
        more ? h("g", { className: "cc-gn-b", transform: `translate(${b.x} ${b.y})`, "aria-hidden": "true" },
          h("circle", { r: b.r }), h("text", { dy: "0.35em" }, `+${more}`)) : null);
    });
    const markers = FAMILIES.map(f => h("marker", { key: f, id: `cc-ga-${f}`, className: f === "member" ? "cc-gf-member" : `ev-${f}`, viewBox: "0 0 10 10", refX: 8, refY: 5,
      markerWidth: 11, markerHeight: 11, markerUnits: "userSpaceOnUse", orient: "auto-start-reverse" }, h("path", { className: "cc-ga", d: "M0 0L10 5L0 10z" })));
    const p0 = m.personById.get(c);
    return h("svg", { className: "cc-graph-svg", viewBox: `0 0 ${lay.size} ${lay.size}`, role: "group", "aria-roledescription": t("graph.mode"),
        "aria-label": about(ui, "graph.aria", { name: p0 }, { people: t("graph.people", { count: view.nodes.length }), edges: t("graph.edges", { count: view.edges.length }) }), "aria-describedby": "cc-graph-list", onKeyDown: onKey },
      h("defs", null, h("clipPath", { id: "cc-gclip", clipPathUnits: "objectBoundingBox" }, h("circle", { cx: 0.5, cy: 0.5, r: 0.5 })), ...markers),
      h("g", { className: "cc-graph-edges" }, edges), h("g", { className: "cc-graph-nodes" }, nodes));
  }

  // ── Interactions ──────────────────────────────────────────────────────────
  // The click that ends a drag. Each press is used once, and a click without one (assistive technology's) is never a drag.
  const moved = ev => { const p = g.down; g.down = null; return !!p && ev.detail !== 0 && Math.hypot(ev.clientX - p.x, ev.clientY - p.y) > MOVE_TOLERANCE; };
  // Choosing opens the card, clear of whom it is about (on a phone, where it is the lower half of the plate, the page
  // brings the plate into view too). A tie's takes the focus to its title (the button that opened it is gone); closing
  // gives it back to the person.
  function choose(ui, c, id, cb) { patch(ui, c, { selected: { kind: "node", id }, focus: id }, () => { reveal([id]); if (cb) cb(); showCard(ui); }); }
  function showCard(ui) {
    if (!ui.isMobile) return;
    const card = g.el && g.el.parentNode.querySelector(".cc-graph-panel");
    // In a window too low for the two (css/graph.css) the card lies under the plate.
    if (card && root.getComputedStyle(card).position === "static") card.scrollIntoView({ block: "start" });
    else ui.reveal();
  }
  function openTie(ui, c, e) {
    const st = stateOf(ui, c), far = [e.from, e.to].includes(st.focus) && st.focus !== c ? st.focus : G.otherEnd(e, c);
    patch(ui, c, { selected: { kind: "edge", id: e.id }, focus: far }, () => {
      reveal([far, G.otherEnd(e, far)]);
      const title = g.el && g.el.parentNode.querySelector(".cc-gpanel-t");
      if (title) title.focus({ preventScroll: true });
      showCard(ui);
    });
  }
  function close(ui, c) { const id = stateOf(ui, c).focus || c; patch(ui, c, { selected: null }, () => focusNode(id)); }
  function setExpanded(ui, c, d, id, open) {
    const m = ui.model, st = stateOf(ui, c), p = m.personById.get(id), n = d.base && d.base.nodes.find(x => x.id === id);
    const expanded = open ? G.expand(st.expanded || [], id) : G.collapse(m, c, st.expanded || [], id);
    // The pose in use is saved first, so the bigger graph is not fitted again: nobody on screen moves or shrinks.
    patch(ui, c, { expanded, focus: id, ...(g.pose ? { view: { ...g.pose } } : {}) }, () => {
      focusNode(id);
      reveal([id, ...(open ? g.api.d.view.nodes.filter(x => x.parentId === id).map(x => x.id) : [])]);
    });
    if (p) ui.say(open ? ui.t("graph.say.expanded", { name: p.name, count: n ? n.hiddenCount : 0 }) : ui.t("graph.say.collapsed", { name: p.name }));
  }
  function keyHandler(ui, c, d, focus, sel) {
    return ev => {
      const on = ev.target && ev.target.closest && ev.target.closest("[data-node]"), id = on ? on.getAttribute("data-node") : focus, dir = KEY_DIRS[ev.key];
      if (dir) {
        ev.preventDefault();
        const next = G.nearestInDirection(d.lay.nodes, id, dir[0], dir[1]);
        if (next) patch(ui, c, { focus: next }, () => { focusNode(next); reveal([next]); });
      } else if (ev.key === "Home") {
        ev.preventDefault(); patch(ui, c, { focus: c }, () => { focusNode(c); reveal([c]); });
      } else if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault(); choose(ui, c, id);
      } else if (ev.key === "+" || ev.key === "=" || ev.key === "Add") {
        const n = d.nodeById.get(id); if (n && id !== c && n.hiddenCount) { ev.preventDefault(); setExpanded(ui, c, d, id, true); }
      } else if (ev.key === "-" || ev.key === "Subtract") {
        const n = d.nodeById.get(id); if (n && n.expanded) { ev.preventDefault(); setExpanded(ui, c, d, id, false); }
      } else if (ev.key === "Escape" && sel) {
        ev.preventDefault(); ev.stopPropagation(); patch(ui, c, { selected: null, focus: id }, () => focusNode(id));
      }
    };
  }

  // ── Pieces of the page ────────────────────────────────────────────────────
  const btn = (h, props, ...kids) => h("button", { type: "button", ...props }, ...kids);
  // What became of a tie, when its last recorded change says it is not as it was ("" otherwise).
  const stateText = (ui, e) => (e.state && e.state !== "current" ? ui.t(`graph.state.${e.state}`) : "");
  // Still only suspected: nobody has confirmed it or ruled it out.
  const unsure = e => e.certainty === "suspected" && e.state !== "refuted";
  // How a tie looks beyond its colour: dashed while only suspected, dotted once ruled out, thin when it is over.
  const looks = e => (unsure(e) ? " is-suspected" : "") + (e.state === "refuted" ? " is-refuted" : e.state === "past" ? " is-past" : "");
  // A tie on its line: its kind (with "?" while it is only suspected) and, under it, what became of it; [] = nothing to say.
  const tieWords = (ui, e) => [[e.type === "unknown" ? "" : ui.t(`graph.type.${e.type}`), unsure(e) ? "?" : ""].filter(Boolean).join(" "), stateText(ui, e)].filter(Boolean);
  // The same in a line of text: its kind, what became of it, whether it is only suspected.
  const tieText = (ui, e) => [ui.t(`graph.type.${e.type}`), stateText(ui, e), unsure(e) ? ui.t("graph.state.suspected") : ""].filter(Boolean).join(" · ");
  const typeBadge = (ui, e) => ui.h("span", { className: `cc-gtype ${famCls(e.type)}${looks(e)}` },
    ui.h("svg", { className: "cc-gtype-s", viewBox: "0 0 24 8", "aria-hidden": "true" }, ui.h("line", { x1: 1, y1: 4, x2: 23, y2: 4 })), tieText(ui, e));
  // The same, left out where it would only say "Unclassified" (a confirmed relation nobody has classified yet).
  const tieBadge = (ui, e) => (e.type === "unknown" && !unsure(e) && !stateText(ui, e) ? null : typeBadge(ui, e));
  // The pair as it reads: "A → B" for a directed relation, "A ↔ B" otherwise.
  function pairText(ui, e) {
    const m = ui.model, a = m.personById.get(e.from).name, b = m.personById.get(e.to).name;
    return e.directed ? ui.t("graph.panel.directed", { from: a, to: b }) : ui.t("graph.panel.undirected", { a, b });
  }
  // A phrase with people's names inside it ({ name: person }), as the language joins them (Spanish: "del perro…").
  function about(ui, key, people, more) {
    const keys = Object.keys(people), who = Object.values(people), write = (...names) => ui.t(key, { ...more, ...Object.fromEntries(keys.map((k, i) => [k, names[i]])) });
    return /^es/.test(ui.lang) ? G.inSpanish(write, ...who) : write(...who.map(p => p.name));
  }
  // What a directed tie means, in a sentence that holds whether or not it is over: "Devotion of … to …".
  function sentence(ui, e) {
    const of = ui.model.personById;
    return e.directed ? about(ui, `graph.sentence.${e.type}`, { from: of.get(e.from), to: of.get(e.to) }) : "";
  }
  // The calendar's date of an event, and the log's own wording where that says something else ("" without a date: the
  // event's row already says its day and session).
  function dateText(ui, ev) {
    const cal = ui.M.peer("calendar"), day = ev.when ? ev.when.from : null;
    if (!cal || day == null) return "";
    const info = cal.dateInfo ? cal.dateInfo(ui.model, day) : null, recorded = info && info.recorded ? ui.t("calendar.recordedAs", { date: info.recorded }) : "";
    return [cal.labelFor(ui.model, day, "date"), recorded].filter(Boolean).join(" · ");
  }
  // What happened to a tie (one of G.changesOf), in words; the last time it changed in nature, into what.
  const changeText = (ui, x) => ui.t(`graph.change.${x.kind}`) + (x.kind === "nature" && !x.before && x.edge.type !== "unknown" ? `: ${ui.t(`graph.type.${x.edge.type}`).toLocaleLowerCase(ui.lang)}` : "");
  // The last thing that happened to a tie, on one line ("" when nothing is recorded).
  function lastChange(ui, e) {
    const x = G.changesOf(e).pop();
    return x ? ui.metaLine([changeText(ui, x), ui.sessLabel(ui.model.eventById.get(x.eventId).session)]) : "";
  }
  // Changes as they happened, each with its date and the event that tells it: of one tie, or (`paired`) of several, each
  // with its pair and kind. What happened while the tie was of another kind says so, and is never named by today's.
  function timeline(ui, list, paired) {
    const { h, t } = ui;
    return h("ol", { className: "cc-gchanges" }, list.map((x, i) => {
      const kind = x.before || x.edge.type === "unknown" ? "" : t(`graph.type.${x.edge.type}`);
      return h("li", { key: i, "data-change": x.kind, "data-of": x.edge.id },
        h("p", { className: "cc-gchange-t" }, paired ? h("span", { className: "cc-gchange-p" }, pairText(ui, x.edge), kind ? h("span", { className: "cc-row-sub" }, " · " + kind) : null) : null, h("b", null, changeText(ui, x)),
          [x.before && x.kind !== "nature" ? t("graph.panel.before") : "", dateText(ui, ui.model.eventById.get(x.eventId))].filter(Boolean).map(s => " · " + s)), eventRow(ui, x.eventId));
    }));
  }
  const eventRow = (ui, id) => ui.evRowEl(ui.evRow(ui.model.eventById.get(id)));
  // Where the chronicle records a tie: what happened to it, in story order; and the other events that show it with the
  // logs that say it.
  const happened = (ui, e) => (!e.changes.length ? null : ui.h("div", { className: "cc-gpanel-sec" }, ui.h("p", { className: "cc-gpanel-k" }, ui.t("graph.panel.changes")), timeline(ui, G.changesOf(e))));
  function shownIn(ui, e) {
    const { h, t, model: m } = ui, changed = new Set(e.changes.map(x => x.eventId)), others = e.eventIds.filter(id => !changed.has(id));
    const log = n => ui.relRow({ key: `s${n}`, href: ui.href("session", n), title: ui.sessLabel(n), sub: m.sessionByNo.get(n).title });
    return others.length || e.sessions.length ? h("div", { className: "cc-gpanel-sec" }, h("p", { className: "cc-gpanel-k" }, t("graph.panel.events")),
      h("div", { className: "cc-rows" }, others.map(id => h("span", { key: id }, eventRow(ui, id))), e.sessions.map(log))) : null;
  }
  const recorded = e => e.eventIds.length > 0 || e.sessions.length > 0;
  function closeBtn(ui, c) {
    return btn(ui.h, { className: "cc-gpanel-x", onClick: () => close(ui, c), "aria-label": ui.t("graph.card.close"), title: ui.t("graph.card.close") }, "✕");
  }
  function nodeCard(ui, c, d, id) {
    const { h, t, model: m } = ui, p = m.personById.get(id), n = d.nodeById.get(id);
    const kind = p.kind === "pc" ? t("kinds.partyMember") : t(`personCategoryOne.${p.category}`);
    // Their ties, each a way to what happened to it: with the centre, and with the others.
    const mine = d.view.edges.filter(e => e.from === id || e.to === id), toCentre = id === c ? [] : mine.filter(e => G.otherEnd(e, id) === c), rest = mine.filter(e => !toCentre.includes(e));
    const ties = (list, named) => h("ul", { className: "cc-gpanel-edges" }, list.map(e => h("li", { key: e.id },
      btn(h, { className: "cc-gedge-btn", "data-tie": e.id, onClick: () => openTie(ui, c, e) },
        h("span", { className: named ? "cc-gedge-n" : "cc-sr" }, m.personById.get(G.otherEnd(e, id)).name), tieBadge(ui, e), h("span", { className: "cc-gedge-l" }, G.labelFrom(e, id) || sentence(ui, e)),
        e.changes.length ? h("span", { className: "cc-gedge-c" }, ui.icon("recent"), lastChange(ui, e)) : null, h("span", { className: "cc-go" }, ui.icon("next"))))));
    return h("div", { className: "cc-gpanel-in" },
      h("div", { className: "cc-gpanel-h" }, h("span", { className: ui.sealCls(p, "sm"), style: ui.seal(p) }, ui.mono(p)),
        h("div", { className: "cc-gpanel-hb" }, h("h3", { className: "cc-gpanel-t" }, p.name), h("span", { className: "cc-row-sub" }, kind)), closeBtn(ui, c)),
      toCentre.length ? h("div", { className: "cc-gpanel-sec" }, h("p", { className: "cc-gpanel-k" }, about(ui, "graph.card.toCentre", { name: m.personById.get(c) })), ties(toCentre)) : null,
      h("div", { className: "cc-gpanel-acts" },
        h("a", { className: "cc-btn ghost", href: ui.href("character", id) }, ui.icon("character"), t("graph.card.open")),
        id !== c ? btn(h, { className: "cc-btn ghost", onClick: () => goCentre(ui, id) }, ui.icon("target"), t("graph.card.centreHere")) : null,
        id !== c && n && (n.hiddenCount || n.expanded) ? btn(h, { className: "cc-btn ghost", "aria-expanded": n.expanded ? "true" : "false", onClick: () => setExpanded(ui, c, d, id, !n.expanded) },
          ui.icon(n.expanded ? "fold" : "unfold"), n.expanded ? t("graph.card.collapse") : `${t("graph.card.expand")} (+${n.hiddenCount})`) : null),
      rest.length ? h("div", { className: "cc-gpanel-sec" }, h("p", { className: "cc-gpanel-k" }, t(toCentre.length ? "graph.card.others" : "graph.card.edges")), ties(rest, true)) : null);
  }
  function edgePanel(ui, c, e) {
    const { h, t, model: m } = ui, ends = [e.from, e.to].map(id => m.personById.get(id));
    // In a family the recorded words ("Su padre adoptivo") say it better than the kind can ("madre o padre de").
    const says = e.type === "family" && ends.some(p => G.labelFrom(e, p.id)) ? "" : sentence(ui, e);
    const sides = ends.map(p => G.labelFrom(e, p.id) ? h("div", { key: p.id, className: "cc-gpanel-side" }, h("p", { className: "cc-gpanel-k" }, about(ui, "graph.panel.onPage", { name: p })), h("p", { className: "cc-gpanel-p" }, G.labelFrom(e, p.id))) : null);
    return h("div", { className: "cc-gpanel-in" },
      h("div", { className: "cc-gpanel-h" }, h("div", { className: "cc-gpanel-hb" }, h("p", { className: "cc-gpanel-k" }, t("graph.panel.title")), h("h3", { className: "cc-gpanel-t", tabIndex: -1 }, pairText(ui, e)),
        h("p", { className: "cc-gpanel-p" }, typeBadge(ui, e)), says ? h("p", { className: "cc-gpanel-p" }, says) : null), closeBtn(ui, c)),
      happened(ui, e),
      e.origin === "faction" ? null : h("div", { className: "cc-gpanel-sec" }, sides),
      recorded(e) ? shownIn(ui, e) : h("p", { className: "cc-gpanel-p is-quiet" }, t("graph.panel.noEvents")),
      h("div", { className: "cc-chips cc-gpanel-ends" }, ends.map(p => h("span", { key: p.id }, ui.chip(ui.personChip(p))))));
  }
  // Filters: what kind of entity, which relations, how certain, only the party's, which factions — only the values that
  // tell something apart on this graph (G.filterOptions), and whatever is already on.
  function filtersPanel(ui, d, f) {
    const { h, t, model: m } = ui, set = next => setFilters(ui, { ...f, ...next }), has = d.options;
    const toggle = (key, v) => set({ [key]: f[key].includes(v) ? f[key].filter(x => x !== v) : [...f[key], v] });
    const chip = (key, v, label, n) => btn(h, { key: v, className: "cc-gchip" + (f[key].includes(v) ? " is-on" : ""), "aria-pressed": f[key].includes(v) ? "true" : "false", onClick: () => toggle(key, v) },
      label, n != null ? h("span", { className: "n" }, n) : null);
    const cats = Object.keys(ui.M.PERSON_CATEGORIES).filter(k => has.categories.includes(k) || f.categories.includes(k));
    const types = G.TYPES.filter(k => has.types[k] || f.types.includes(k));
    const factions = m.people.filter(p => has.factions.includes(p.id) || f.factions.includes(p.id));
    const certainty = has.certainty || f.certainty !== "all", party = has.party || f.party;
    const group = (label, kids) => h("div", { className: "cc-gfilter", role: "group", "aria-label": label }, h("p", { className: "cc-gpanel-k" }, label), h("div", { className: "cc-gchips" }, kids));
    const close = () => ui.setLocal({ filtersOpen: false }), hidden = d.view.hidden && d.view.hidden.nodes;
    const left = hidden ? h("span", { key: "left", className: "cc-results-t" }, t("graph.filter.hidden", { count: hidden })) : null;
    const groups = [
      group(t("graph.filter.categories"), cats.map(k => chip("categories", k, t(`personCategory.${k}`)))),
      group(t("graph.filter.types"), types.map(k => chip("types", k, t(`graph.type.${k}`), has.types[k] || 0))),
      certainty ? group(t("graph.filter.certainty"), h("div", { className: "cc-seg" }, G.CERTAINTY_FILTERS.map(k => btn(h, { key: k, className: f.certainty === k ? "is-on" : "", "aria-pressed": f.certainty === k ? "true" : "false", onClick: () => set({ certainty: k }) }, t(`graph.certainty.${k}`))))) : null,
      party ? group(t("graph.filter.whose"), btn(h, { className: "cc-gchip" + (f.party ? " is-on" : ""), "aria-pressed": f.party ? "true" : "false", onClick: () => set({ party: !f.party }) }, t("graph.filter.party"))) : null,
      factions.length ? group(t("graph.filter.factions"), factions.map(p => chip("factions", p.id, p.name))) : null];
    // Under the bar; as a sheet where they would push the plate off the screen (phones, low windows).
    if (ui.sheets) return ui.sheet({ id: "cc-graph-filters", cls: "cc-graph-filters", title: t("graph.filters"), close, foot: [
      btn(h, { key: "clear", className: "cc-btn ghost", onClick: () => setFilters(ui, {}) }, t("graph.filter.clear")),
      btn(h, { key: "show", className: "cc-btn", onClick: close }, t("graph.filter.show"))] }, ...groups, left);
    ui.layer({ id: "filters", close });
    return h("div", { className: "cc-graph-filters", id: "cc-graph-filters" }, ...groups,
      h("div", { className: "cc-gfilter-foot" }, left,
        h("span", { className: "cc-flex" }),
        btn(h, { className: "cc-linkbtn", disabled: G.isDefault(f), onClick: () => setFilters(ui, {}) }, t("graph.filter.clear"))));
  }
  // How the ties on the plate came to be what they are, in story order; nothing when no change is recorded.
  function history(ui, d) {
    const { h, t } = ui;
    return d.history.length ? h("details", { className: "cc-graph-legend cc-graph-hist" }, h("summary", null, ui.icon("recent"), t("graph.history.title", { count: d.history.length })), timeline(ui, d.history, true)) : null;
  }
  function legend(ui, d) {
    const { h, t, model: m } = ui, types = G.TYPES.filter(k => d.view.edges.some(e => e.type === k));
    const line = (cls, label, key) => h("li", { key, className: `cc-gleg-i ${cls}` }, h("svg", { className: "cc-gleg-s", viewBox: "0 0 36 10", "aria-hidden": "true" }, h("line", { x1: 2, y1: 5, x2: 30, y2: 5 }),
      /is-dir/.test(cls) ? h("path", { d: "M28 1L35 5L28 9z" }) : null), label);
    const cats = Object.keys(ui.M.PERSON_CATEGORIES).filter(k => d.view.nodes.some(n => m.personById.get(n.id).category === k));
    const shape = k => h("li", { key: k, className: `cc-gleg-i` }, h("svg", { className: "cc-gleg-n", viewBox: "-14 -14 28 28", "aria-hidden": "true" },
      h("g", { className: `cc-gn cat-${k}` }, ...nodeShape(h, { category: k, name: "", sealImg: null }, 11))), t(`personCategory.${k}`));
    return h("details", { className: "cc-graph-legend" }, h("summary", null, ui.icon("legend"), t("graph.legend.title")),
      h("div", { className: "cc-gleg" },
        h("div", null, h("p", { className: "cc-gpanel-k" }, t("graph.legend.types")), h("ul", null, types.map(k => line(`cc-ge ${famCls(k)}` + (k === "membership" ? " is-member" : ""), t(`graph.type.${k}`), k)))),
        h("div", null, h("p", { className: "cc-gpanel-k" }, t("graph.legend.lines")), h("ul", null,
          line("cc-ge ev-neutral", t("graph.legend.confirmed"), "c"), line("cc-ge ev-neutral is-suspected", t("graph.legend.suspected"), "s"), line("cc-ge ev-neutral is-dir", t("graph.legend.directed"), "d"),
          d.view.edges.some(e => e.state === "past") ? line("cc-ge ev-neutral is-past", t("graph.legend.past"), "p") : null,
          d.view.edges.some(e => e.state === "refuted") ? line("cc-ge ev-neutral is-refuted", t("graph.legend.refuted"), "r") : null)),
        h("div", null, h("p", { className: "cc-gpanel-k" }, t("graph.legend.shapes")), h("ul", null, cats.map(shape)))));
  }
  // The text alternative (G.listOf): everybody drawn, each under the one they hang from, then the ties between them that
  // the nesting does not say.
  function textList(ui, c, d) {
    const { h, t, model: m } = ui, { tree, between } = d.list, link = id => h("a", { className: "cc-a", href: ui.href("character", id) }, m.personById.get(id).name);
    const tie = (e, id) => h("span", { key: e.id, className: "cc-galt-tie", "data-tie": e.id }, tieBadge(ui, e), " ", G.labelFrom(e, id) || sentence(ui, e),
      e.eventIds.length ? h("span", { className: "cc-row-sub" }, " · " + t("graph.list.events", { count: e.eventIds.length })) : null);
    const item = (x, par) => h("li", { key: x.id, "data-person": x.id },
      h("div", { className: "cc-galt-row" }, link(x.id), x.ties.map(e => tie(e, par)),
        btn(h, { className: "cc-linkbtn", onClick: () => goCentre(ui, x.id), "aria-label": about(ui, "graph.find.centreOn", { name: m.personById.get(x.id) }) }, t("graph.list.centre"))),
      x.kids.length ? h("ul", null, x.kids.map(k => item(k, x.id))) : null);
    return h("details", { className: "cc-graph-alt" }, h("summary", null, ui.icon("legend"), t("graph.list.title", { count: d.view.edges.length })),
      h("div", { id: "cc-graph-list" }, h("p", { className: "cc-gpanel-p" }, t("graph.list.lead", { name: m.personById.get(c).name })),
        tree.length ? h("ul", { className: "cc-galt" }, tree.map(x => item(x, c))) : null,
        between.length ? [h("p", { key: "k", className: "cc-gpanel-k cc-galt-k" }, t("graph.list.between")),
          h("ul", { key: "l", className: "cc-galt" }, between.map(e => h("li", { key: e.id }, h("div", { className: "cc-galt-row" }, h("span", null, link(e.from), e.directed ? " → " : " ↔ ", link(e.to)), tie(e, e.from)))))] : null));
  }
  function picker(ui, c) {
    const { h, t, model: m } = ui;
    const list = m.people.filter(p => (m.graph.edgesOf.get(p.id) || []).length).sort((a, b) => ui.cmp(a.name, b.name)).map(p => ({ value: p.id, label: p.name }));
    return h("label", { className: "cc-graph-pick" }, h("span", { className: "cc-gpanel-k" }, t("graph.centre")),
      h("select", { className: "cc-input", value: m.personById.has(c) && list.some(o => o.value === c) ? c : "", "aria-label": t("graph.centreAria"),
        onChange: e => { if (e.target.value) goCentre(ui, e.target.value); } }, ui.options(list, "—")));
  }
  // What the Characters search finds, in the graph: matches lit (the rest dimmed); a way to each match.
  function findStrip(ui, c, d, found) {
    const { h, t, model: m } = ui, ids = [...found.hits.keys()], shown = ids.filter(id => d.nodeById.has(id));
    const reach = ids.filter(id => !d.nodeById.has(id) && (m.graph.edgesOf.get(id) || []).length).slice(0, 6);
    const msg = shown.length || reach.length ? t("graph.find.count", { shown: shown.length, count: ids.length }) : t("graph.find.none");
    ui.findMsg("characters", msg);
    return h("div", { className: "cc-graph-find" }, h("span", { className: "cc-results-t", id: "cc-characters-status" }, msg),
      shown.slice(0, 6).map(id => btn(h, { key: id, className: "cc-gchip is-match", onClick: () => choose(ui, c, id, () => focusNode(id)) },
        about(ui, "graph.find.select", { name: m.personById.get(id) }))),
      reach.map(id => btn(h, { key: id, className: "cc-gchip", onClick: () => goCentre(ui, id) }, ui.icon("target"), about(ui, "graph.find.centreOn", { name: m.personById.get(id) }))));
  }
  const emptyBox = (ui, c, msg, extra) => ui.h("div", { className: "cc-graph" }, ui.h("div", { className: "cc-empty cc-graph-empty" }, ui.h("p", { style: { margin: "0 0 10px" } }, msg), extra || null,
    ui.model.graph.edges.length ? ui.h("div", { className: "cc-graph-pickrow" }, ui.h("p", { className: "cc-gpanel-p" }, ui.t("graph.empty.pick")), picker(ui, c)) : null));

  // ── The mode ──────────────────────────────────────────────────────────────
  function render(ui, arg) {
    const { h, t, model: m } = ui;
    if (!m || !m.graph) return null;
    const c = centreOf(ui, arg);
    // The centre named by the route is the one the bare #/characters/graph comes back to.
    if (arg != null && ui.local.center !== c && m.personById.has(c)) Promise.resolve().then(() => ui.setLocal({ center: c }));
    if (!m.graph.edges.length) return emptyBox(ui, c, t("graph.empty.none"));
    const person = m.personById.get(c);
    if (!person) return emptyBox(ui, c, t("graph.empty.unknown", { id: c }));
    if (!(m.graph.edgesOf.get(c) || []).length) return emptyBox(ui, c, t("graph.empty.person", { name: person.name }), h("a", { className: "cc-linkbtn", href: ui.href("character", c) }, person.name));
    const st = stateOf(ui, c), f = G.normalizeFilters(ui.local.filters), d = graphData(m, c, st.expanded || [], f, shapeOf(ui));
    let sel = st.selected || null;
    if (sel && !(sel.kind === "node" ? d.nodeById.has(sel.id) : d.view.edges.some(e => e.id === sel.id))) sel = null;
    const focus = st.focus && d.nodeById.has(st.focus) ? st.focus : sel && sel.kind === "node" ? sel.id : c;
    const q = ui.findVm(SECTION).query || "", found = q.trim() ? ui.M.findPeople(m, q) : null;
    const matches = found && found.searching ? new Set([...found.hits.keys()]) : null;
    g.api = { ui, centre: c, view: st.view || null, person: sel && sel.kind === "node" ? sel.id : null, d };
    // A person's target: 44 px across on screen, as far as their neighbours leave room.
    const hitR = Math.min(32, Math.round(22 / (st.view || g.pose || { k: ZOOM.read }).k));
    const onKey = keyHandler(ui, c, d, focus, sel);
    const svg = cached("svg", [d, sel && sel.kind + sel.id, focus, q, hitR, ui.lang], () => buildSvg(ui, d, sel, focus, matches, hitR, ev => g.onKey(ev)));
    g.onKey = onKey;
    const docked = !ui.isMobile && !(ui.isWide && ui.route.kind);
    const fOpen = !!ui.local.filtersOpen, nf = G.activeFilterCount(f);
    const selEdge = sel && sel.kind === "edge" ? d.view.edges.find(e => e.id === sel.id) : null;
    const panel = sel ? (selEdge ? edgePanel(ui, c, selEdge) : nodeCard(ui, c, d, sel.id)) : null;
    if (panel) ui.layer({ id: "card", card: true, close: () => close(ui, c) });
    const allHidden = d.view.nodes.length === 1 && d.base.nodes.length > 1;
    // What the page brings into view: the bar with the plate, or the plate alone while something else needs the room.
    const plateOnly = !!panel || (fOpen && !ui.sheets), reset = t("graph.resetView");
    return h("div", { className: "cc-graph" + (ui.isMobile ? " is-phone" : "") },
      found && found.searching ? findStrip(ui, c, d, found) : null,
      h("div", { "data-reveal": plateOnly ? undefined : "inside" },
        h("div", { className: "cc-graph-bar" }, picker(ui, c),
          btn(h, { className: "cc-btn ghost" + (fOpen ? " is-on" : ""), "aria-expanded": fOpen ? "true" : "false", "aria-controls": "cc-graph-filters", onClick: () => ui.setLocal({ filtersOpen: !fOpen }) },
            ui.icon("filter"), nf ? t("graph.filtersN", { count: nf }) : t("graph.filters")),
          btn(h, { className: "cc-btn ghost cc-graph-reset", "aria-label": reset, title: reset, onClick: () => { setFilters(ui, {}); patch(ui, c, { expanded: [], selected: null, focus: c }, () => { g.pose = null; settle(); }); } }, ui.icon("undo"), h("span", null, reset))),
        fOpen ? filtersPanel(ui, d, f) : null,
        h("div", { className: "cc-graph-plate" + (docked ? " is-docked" : "") + (panel ? " has-panel" : ""), "data-reveal": plateOnly ? "inside" : undefined },
          h("div", { className: "cc-graph-vp", ref: vpRef, "data-graph": c,
              onMouseDown: e => { g.down = { x: e.clientX, y: e.clientY }; if (e.button === 0 && !e.target.closest("[data-nopan]")) g.vp && g.vp.startDrag(e.clientX, e.clientY, cur => { if (g.el) g.el.style.cursor = cur; }); },
              onTouchStart: e => { const p = e.touches[0]; if (p) g.down = { x: p.clientX, y: p.clientY }; },
              onClick: e => { if (!moved(e) && sel && !e.target.closest("[data-node],[data-edge],[data-nopan]")) patch(ui, c, { selected: null }); } },
            // A new ref at every render on purpose: it places the world once each render is on the page (settle).
            h("div", { className: "cc-graph-world", ref: el => { g.world = el; settle(); } }, svg)),
          h("div", { className: "cc-graph-ctl", "data-nopan": "1" },
            h("div", { className: "cc-zoomgrp" },
              btn(h, { className: "cc-zbtn", onClick: () => zoomBy(1.4), "aria-label": t("graph.zoomIn"), title: t("graph.zoomIn") }, "+"),
              btn(h, { className: "cc-zbtn", onClick: () => zoomBy(1 / 1.4), "aria-label": t("graph.zoomOut"), title: t("graph.zoomOut") }, "−")),
            btn(h, { className: "cc-zbtn solo", onClick: fit, "aria-label": t("graph.fit"), title: t("graph.fit") }, ui.icon("target"))),
          allHidden ? h("div", { className: "cc-graph-note", "data-nopan": "1" }, h("p", null, about(ui, "graph.filter.allHidden", { name: person })),
            btn(h, { className: "cc-linkbtn", onClick: () => setFilters(ui, {}) }, t("graph.filter.clear"))) : null,
          panel ? h("div", { key: sel.kind + sel.id, className: "cc-graph-panel", "data-nopan": "1", role: "region", "aria-label": selEdge ? t("graph.panel.title") : m.personById.get(sel.id).name,
            onKeyDown: e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(ui, c); } } }, panel) : null)),
      h("p", { className: "cc-graph-hint" }, t(ui.isMobile ? "graph.hintTouch" : "graph.hint")),
      history(ui, d), legend(ui, d), textList(ui, c, d));
  }

  // ── On a character's page ─────────────────────────────────────────────────
  // The link to the graph centred on them (only with relations to show).
  function action(ui, p) {
    return p && (p.relationEdges || []).length ? ui.action(ui.viewHref(SECTION, MODE, p.id), "relation", ui.t("person.viewGraph")) : null;
  }
  // What the page's own Relationships list (each relation with its words and kind) cannot say: where each one is recorded
  // and how it changed — those that changed first. Folded, and only for the recorded relations; nothing without any. A pure
  // function of the model and the person (the reading pane is memoized).
  function block(ui, p) {
    const { h, t, model: m } = ui;
    if (!p || !m.graph) return null;
    const all = (p.relationEdges || []).map(r => m.graph.edgeById.get(r.edgeId)).filter(e => e && recorded(e)), changed = all.filter(e => e.changes.length);
    if (!all.length) return null;
    const rows = [...changed, ...all.filter(e => !e.changes.length)];
    return h("details", { key: `graph-${p.id}`, className: "cc-disc cc-gblock" }, h("summary", null, ui.icon("relation"), t("graph.block.title"), " ",
      h("span", { className: "n" }, changed.length ? t("graph.block.changed", { count: changed.length }) : rows.length)),
      h("div", { className: "cc-disc-b" }, rows.map(e => {
        const o = m.personById.get(G.otherEnd(e, p.id)), turned = G.changesOf(e).some(x => x.before);
        // A tie that was of another kind is not headed by today's: the change that made it so names it.
        const now = turned ? h("span", { className: "cc-row-sub" }, [stateText(ui, e), unsure(e) ? t("graph.state.suspected") : ""].filter(Boolean).join(" · ")) : tieBadge(ui, e);
        return h("div", { key: e.id, className: "cc-gblock-r", "data-tie": e.id },
          h("h3", { className: "cc-gblock-h" }, h("a", { className: "cc-a", href: ui.href("character", o.id) }, o.name), " ", now), happened(ui, e), shownIn(ui, e));
      })));
  }

  Views.register({
    id: "graph", order: 40,
    modes: { characters: { graph: { label: ui => ui.t("graph.mode"), icon: "graph", render } } },
    actions: { character: action },
    blocks: { character: block },
  });
})(typeof self !== "undefined" ? self : this);
