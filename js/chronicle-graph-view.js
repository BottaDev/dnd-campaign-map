// ── Chronicle graph — view
// Browser only: the Characters section's graph mode (#/characters/graph[/<personId>]), the "See in the graph" link on a
// character's page and the page's "Relations in detail" block — React elements through the ui facade (ui.h), registered
// with ChronicleViews (docs/plans/SHARED_ARCHITECTURE.md §7, §12). Data comes from ChronicleGraph (the pure module);
// what this file keeps is visit state only, in ui.local:
//   { center, filters, filtersOpen, byCenter: { <personId>: { expanded: [ids], view: {scale,x,y}|null, selected: {kind,id}|null, focus } } }
// so Back from a person's page returns to the same centre, expansion, zoom, selection and filters.
// Pan and zoom move only the world's transform (applied directly while the gesture lasts, saved when it ends); the
// nodes and edges are one memoized SVG subtree, rebuilt only when what they show changes.
(function (root) {
  const Views = root.ChronicleViews, G = root.ChronicleGraph;
  if (!Views || !G) return;

  const SECTION = "characters", MODE = "graph";
  const MOVE_TOLERANCE = 6;                        // px: a press that moves further is a pan, not a click
  const FAMILIES = ["turning", "social", "neutral", "arcane", "vision", "discovery", "journey", "conflict", "member"];
  const KEY_DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  const famOf = type => (G.RELATION_TYPES[type] || G.RELATION_TYPES.unknown).family;
  const famCls = type => (famOf(type) === "member" ? "cc-gf-member" : `ev-${famOf(type)}`);
  const short = name => (name.length > G.LAYOUT.labelChars ? name.slice(0, G.LAYOUT.labelChars - 1).trimEnd() + "…" : name);
  const css = id => (root.CSS && root.CSS.escape ? root.CSS.escape(id) : String(id).replace(/["\\]/g, "\\$&"));

  // ── Gesture state (one graph on screen at a time) ─────────────────────────
  // The viewport, its element and the transform being shown: `live` follows the gesture, `shown` remembers which
  // saved view it came from, so a re-render during a drag never throws the gesture back.
  const g = { vp: null, el: null, world: null, size: null, live: null, shown: undefined, down: null, commitTimer: null, ro: null, api: null };

  // ── Visit state ───────────────────────────────────────────────────────────
  const stateOf = (ui, c) => ((ui.local.byCenter || {})[c] || {});
  function patch(ui, c, p, cb) {
    ui.setLocal(cur => { const by = cur.byCenter || {}; return { byCenter: { ...by, [c]: { ...(by[c] || {}), ...p } } }; }, cb);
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
    if (p) ui.say(ui.t("graph.say.centred", { name: p.name }));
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
  function graphData(m, c, expanded, filters) {
    return cached("data", [m, c, expanded.join("\u0001"), JSON.stringify(filters)], () => {
      const base = G.ego(m, c, expanded), view = G.applyFilters(base, filters, m), lay = G.layout(view, m);
      return { base, view, lay, geo: G.edgeGeometry(view, lay), nodeById: new Map(view.nodes.map(n => [n.id, n])) };
    });
  }

  // ── Viewport wiring ───────────────────────────────────────────────────────
  const fitView = () => {
    const el = g.el;
    if (!el || !el.clientWidth) return { scale: 1, x: 0, y: 0 };
    return g.vp.clamp({ scale: Math.min(1, el.clientHeight / el.clientWidth), x: 0, y: 0 });
  };
  const transformOf = v => `translate(${Math.round(v.x * 10) / 10}px,${Math.round(v.y * 10) / 10}px) scale(${Math.round(v.scale * 1000) / 1000})`;
  const apply = () => { if (g.world && g.live) g.world.style.transform = transformOf(g.live); };
  // The view the gesture ended on is saved for this centre (Back and the language switch find it again).
  function commit() {
    clearTimeout(g.commitTimer); g.commitTimer = null;
    const a = g.api, v = g.live;
    if (!a || !v) return;
    const was = stateOf(a.ui, a.centre).view || startView(), same = Math.abs(was.scale - v.scale) < 1e-4 && Math.abs(was.x - v.x) < 0.5 && Math.abs(was.y - v.y) < 0.5;
    if (!same) patch(a.ui, a.centre, { view: { ...v } });
  }
  // Stable ref callbacks (a new function at every render would detach and re-attach the viewport each time).
  const vpRef = el => attach(g.api && g.api.ui, el);
  const worldRef = el => { g.world = el; };
  function attach(ui, el) {
    if (el === g.el || (el && !ui)) return;
    if (g.el) { g.vp.detach(); if (g.ro) g.ro.disconnect(); }
    g.el = el;
    if (!el) return;
    if (!g.vp) g.vp = ui.Viewport({ min: 0.25, max: 4, aspectRatio: 1 });
    g.vp.attach(el,
      (dx, dy) => { g.live = g.vp.pan(g.live || startView(), dx, dy); apply(); },
      (px, py, f) => { g.live = g.vp.zoom(g.live || startView(), px, py, f); apply(); clearTimeout(g.commitTimer); g.commitTimer = setTimeout(commit, 300); },
      () => { el.style.cursor = ""; commit(); });
    // The plate's size: a fitted view follows it; a saved one is kept inside it.
    const measure = () => {
      if (!el.clientWidth) return;
      const was = g.size; g.size = { w: el.clientWidth, h: el.clientHeight };
      if (was && was.w === g.size.w && was.h === g.size.h) return;
      const a = g.api, saved = a && stateOf(a.ui, a.centre).view;
      g.live = saved ? g.vp.clamp(saved) : startView();
      apply();
    };
    if (root.ResizeObserver) { g.ro = new root.ResizeObserver(measure); g.ro.observe(el); }
    root.requestAnimationFrame(measure);
  }
  function zoomBy(f) {
    const el = g.el; if (!el || !g.vp) return;
    g.live = g.vp.zoom(g.live || startView(), el.clientWidth / 2, el.clientHeight / 2, f); apply(); commit();
  }
  // Keep a node on screen (keyboard moves, a node chosen from the search): centred when it is near an edge.
  function reveal(lay, id) {
    const el = g.el, p = lay.nodes.get(id);
    if (!el || !p || !g.vp || !el.clientWidth) return;
    const v = g.live || startView(), k = el.clientWidth * v.scale / lay.size, sx = v.x + p.x * k, sy = v.y + p.y * k, pad = 48;
    if (sx >= pad && sx <= el.clientWidth - pad && sy >= pad && sy <= el.clientHeight - pad) return;
    g.live = g.vp.center(v, { xp: p.x / lay.size * 100, yp: p.y / lay.size * 100 }, v.scale); apply(); commit();
  }
  function focusNode(id) {
    const el = g.el && g.el.querySelector(`[data-node="${css(id)}"]`);
    if (el) el.focus({ preventScroll: true });
  }

  // ── The SVG: edges, then nodes ────────────────────────────────────────────
  function nodeShape(h, p, r) {
    const cat = p.category;
    if (p.sealImg) return [h("circle", { key: "bg", className: "cc-gn-shape", r }), h("image", { key: "img", href: p.sealImg, x: -r, y: -r, width: 2 * r, height: 2 * r, clipPath: "url(#cc-gclip)", preserveAspectRatio: "xMidYMid slice" }), h("circle", { key: "rim", className: "cc-gn-rim", r })];
    const mono = (p.name.replace(/^(the|an?|el|la|los|las|un|una)\s+/i, "").match(/[A-Za-zÀ-ÿ]/) || ["?"])[0].toUpperCase();
    const letter = h("text", { key: "m", className: "cc-gn-m", dy: "0.35em" }, mono);
    if (cat === "deity") return [h("circle", { key: "o", className: "cc-gn-shape", r }), h("circle", { key: "i", className: "cc-gn-inner", r: r - 5 }), letter];
    if (cat === "creature") return [h("path", { key: "d", className: "cc-gn-shape", d: `M0 ${-r}L${r} 0L0 ${r}L${-r} 0Z` }), letter];
    if (cat === "faction") return [h("path", { key: "s", className: "cc-gn-shape", d: `M${-r * 0.85} ${-r * 0.8}H${r * 0.85}V${r * 0.05}C${r * 0.85} ${r * 0.55} ${r * 0.4} ${r * 0.85} 0 ${r}C${-r * 0.4} ${r * 0.85} ${-r * 0.85} ${r * 0.55} ${-r * 0.85} ${r * 0.05}Z` }), letter];
    return [h("circle", { key: "c", className: "cc-gn-shape", r }), letter];
  }
  function buildSvg(ui, d, sel, focus, matches, hitR, onKey) {
    const { h, t, model: m } = ui, { view, lay, geo } = d, c = view.center;
    const selNode = sel && sel.kind === "node" ? sel.id : null, selEdge = sel && sel.kind === "edge" ? sel.id : null;
    const geoById = new Map(geo.map(x => [x.id, x]));
    const near = id => selNode != null && (id === selNode);
    const edges = view.edges.map(e => {
      const gm = geoById.get(e.id); if (!gm) return null;
      const a = m.personById.get(e.from), b = m.personById.get(e.to), typed = e.type !== "unknown";
      const touch = near(e.from) || near(e.to), on = selEdge === e.id;
      const dim = matches && !(matches.has(e.from) && matches.has(e.to));
      const cls = `cc-ge ${famCls(e.type)}` + (e.certainty === "suspected" ? " is-suspected" : "") + (on ? " is-sel" : touch ? " is-near" : "") + (dim ? " is-dim" : "") + (e.origin === "faction" ? " is-member" : "");
      const label = (typed ? t(`graph.type.${e.type}`) : "") + (e.certainty === "suspected" ? " ?" : "");
      const title = `${e.directed ? t("graph.panel.directed", { from: a.name, to: b.name }) : t("graph.panel.undirected", { a: a.name, b: b.name })} · ${t(`graph.type.${e.type}`)}${e.certainty === "suspected" ? " · " + t("graph.certainty.suspected") : ""}`;
      return h("g", { key: e.id, className: cls, "data-edge": e.id, onClick: ev => onEdgeClick(ui, c, e.id, ev) },
        h("title", null, title),
        h("path", { className: "cc-ge-l", d: gm.d, markerEnd: e.directed ? `url(#cc-ga-${famOf(e.type)})` : undefined }),
        h("path", { className: "cc-ge-hit", d: gm.d }),
        label && (touch || on || e.certainty === "suspected") ? h("text", { className: "cc-ge-t", x: gm.mx, y: gm.my, dy: "-0.4em" }, label) : null);
    });
    const nodes = view.nodes.map(n => {
      const p = m.personById.get(n.id), pos = lay.nodes.get(n.id); if (!p || !pos) return null;
      const r = pos.r, isC = n.id === c, more = n.hiddenCount;
      const cls = `cc-gn cat-${p.category}` + (isC ? " is-centre" : "") + (selNode === n.id ? " is-sel" : "") + (matches ? (matches.has(n.id) ? " is-match" : " is-dim") : "");
      const kind = p.kind === "pc" ? t("kinds.partyMember") : t(`personCategoryOne.${p.category}`);
      const aria = [p.name, kind, isC ? t("graph.isCentre") : "", more ? t("graph.more", { count: more }) : ""].filter(Boolean).join(", ");
      return h("g", { key: n.id, className: cls, transform: `translate(${pos.x} ${pos.y})`, "data-node": n.id, role: "button", tabIndex: focus === n.id ? 0 : -1,
          "aria-label": aria, "aria-pressed": selNode === n.id ? "true" : "false", onClick: ev => onNodeClick(ui, c, n.id, ev), onFocus: () => { g.focusId = n.id; } },
        h("circle", { className: "cc-gn-hit", r: Math.max(hitR, r + 4) }),
        h("circle", { className: "cc-gn-ring", r: r + 5 }),
        ...nodeShape(h, p, r),
        h("text", { className: "cc-gn-l", y: r + 17 }, short(p.name)),
        more ? h("g", { className: "cc-gn-b", transform: `translate(${Math.round(r * 0.78)} ${-Math.round(r * 0.78)})`, "aria-hidden": "true" },
          h("circle", { r: 11 }), h("text", { dy: "0.35em" }, `+${more}`)) : null);
    });
    const markers = FAMILIES.map(f => h("marker", { key: f, id: `cc-ga-${f}`, className: f === "member" ? "cc-gf-member" : `ev-${f}`, viewBox: "0 0 10 10", refX: 8, refY: 5,
      markerWidth: 11, markerHeight: 11, markerUnits: "userSpaceOnUse", orient: "auto-start-reverse" }, h("path", { className: "cc-ga", d: "M0 0L10 5L0 10z" })));
    const p0 = m.personById.get(c);
    return h("svg", { className: "cc-graph-svg", viewBox: `0 0 ${lay.size} ${lay.size}`, role: "group", "aria-roledescription": t("graph.mode"),
        "aria-label": t("graph.aria", { name: p0.name, people: view.nodes.length, edges: view.edges.length }), "aria-describedby": "cc-graph-list", onKeyDown: onKey },
      h("defs", null, h("clipPath", { id: "cc-gclip", clipPathUnits: "objectBoundingBox" }, h("circle", { cx: 0.5, cy: 0.5, r: 0.5 })), ...markers),
      h("g", { className: "cc-graph-edges" }, edges), h("g", { className: "cc-graph-nodes" }, nodes));
  }

  // ── Interactions ──────────────────────────────────────────────────────────
  const moved = ev => !!g.down && Math.hypot(ev.clientX - g.down.x, ev.clientY - g.down.y) > MOVE_TOLERANCE;
  function onNodeClick(ui, c, id, ev) { ev.stopPropagation(); if (moved(ev)) return; patch(ui, c, { selected: { kind: "node", id }, focus: id }); }
  function onEdgeClick(ui, c, id, ev) { ev.stopPropagation(); if (moved(ev)) return; patch(ui, c, { selected: { kind: "edge", id } }); }
  function setExpanded(ui, c, d, id, open) {
    const m = ui.model, st = stateOf(ui, c), p = m.personById.get(id), n = d.base && d.base.nodes.find(x => x.id === id);
    const expanded = open ? G.expand(st.expanded || [], id) : G.collapse(m, c, st.expanded || [], id);
    patch(ui, c, { expanded, focus: id }, () => focusNode(id));
    if (p) ui.say(open ? ui.t("graph.say.expanded", { name: p.name, count: n ? n.hiddenCount : 0 }) : ui.t("graph.say.collapsed", { name: p.name }));
  }
  function keyHandler(ui, c, d, focus, sel) {
    return ev => {
      const on = ev.target && ev.target.closest && ev.target.closest("[data-node]"), id = on ? on.getAttribute("data-node") : focus, dir = KEY_DIRS[ev.key];
      if (dir) {
        ev.preventDefault();
        const next = G.nearestInDirection(d.lay.nodes, id, dir[0], dir[1]);
        if (next) patch(ui, c, { focus: next }, () => { focusNode(next); reveal(d.lay, next); });
      } else if (ev.key === "Home") {
        ev.preventDefault(); patch(ui, c, { focus: c }, () => { focusNode(c); reveal(d.lay, c); });
      } else if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault(); patch(ui, c, { selected: { kind: "node", id }, focus: id });
      } else if (ev.key === "+" || ev.key === "=" || ev.key === "Add") {
        const n = d.nodeById.get(id); if (n && id !== c && n.hiddenCount) { ev.preventDefault(); setExpanded(ui, c, d, id, true); }
      } else if (ev.key === "-" || ev.key === "Subtract") {
        const n = d.nodeById.get(id); if (n && n.expanded) { ev.preventDefault(); setExpanded(ui, c, d, id, false); }
      } else if (ev.key === "Escape" && sel) {
        ev.preventDefault(); ev.stopPropagation(); patch(ui, c, { selected: null }, () => focusNode(id));
      }
    };
  }

  // ── Pieces of the page ────────────────────────────────────────────────────
  const btn = (h, props, ...kids) => h("button", { type: "button", ...props }, ...kids);
  function typeBadge(ui, e) {
    const { h, t } = ui;
    return h("span", { className: `cc-gtype ${famCls(e.type)}` + (e.certainty === "suspected" ? " is-suspected" : "") },
      h("svg", { className: "cc-gtype-s", viewBox: "0 0 24 8", "aria-hidden": "true" }, h("line", { x1: 1, y1: 4, x2: 23, y2: 4 })),
      t(`graph.type.${e.type}`), e.certainty === "suspected" ? " · " + t("graph.certainty.suspected") : "");
  }
  // The same, left out where it would only say "Unclassified" (a confirmed relation nobody has classified yet).
  const tieBadge = (ui, e) => (e.type === "unknown" && e.certainty !== "suspected" ? null : typeBadge(ui, e));
  // The view before anyone moves it: the whole graph on a wide plate; on a narrow one (a phone), large enough to read.
  function startView() {
    const el = g.el, f = fitView();
    if (!el || !el.clientWidth) return f;
    const s = Math.min(1.4, 440 / el.clientWidth);
    return s > f.scale + 0.01 ? g.vp.center(f, { xp: 50, yp: 50 }, s) : f;
  }
  // The pair as it reads: "A → B" for a directed relation, "A ↔ B" otherwise.
  function pairText(ui, e) {
    const m = ui.model, a = m.personById.get(e.from).name, b = m.personById.get(e.to).name;
    return e.directed ? ui.t("graph.panel.directed", { from: a, to: b }) : ui.t("graph.panel.undirected", { a, b });
  }
  function closeBtn(ui, c) {
    return btn(ui.h, { className: "cc-gpanel-x", onClick: () => patch(ui, c, { selected: null }, () => focusNode(g.focusId || c)), "aria-label": ui.t("graph.card.close") }, "✕");
  }
  function nodeCard(ui, c, d, id) {
    const { h, t, model: m } = ui, p = m.personById.get(id), n = d.nodeById.get(id);
    const kind = p.kind === "pc" ? t("kinds.partyMember") : t(`personCategoryOne.${p.category}`);
    const toCentre = id === c ? [] : d.view.edges.filter(e => (e.from === id && e.to === c) || (e.to === id && e.from === c));
    const mine = d.view.edges.filter(e => e.from === id || e.to === id);
    return h("div", { className: "cc-gpanel-in" },
      h("div", { className: "cc-gpanel-h" }, h("span", { className: ui.sealCls(p, "sm"), style: ui.seal(p) }, ui.mono(p)),
        h("div", { className: "cc-gpanel-hb" }, h("h3", { className: "cc-gpanel-t" }, p.name), h("span", { className: "cc-row-sub" }, kind)), closeBtn(ui, c)),
      toCentre.length ? h("div", { className: "cc-gpanel-sec" }, h("p", { className: "cc-gpanel-k" }, t("graph.card.toCentre", { name: m.personById.get(c).name })),
        toCentre.map(e => h("p", { key: e.id, className: "cc-gpanel-p" }, tieBadge(ui, e), " ", G.labelFrom(e, c) || roleText(ui, e)))) : null,
      h("div", { className: "cc-gpanel-acts" },
        h("a", { className: "cc-btn ghost", href: ui.href("character", id) }, ui.icon("characters"), t("graph.card.open")),
        id !== c ? btn(h, { className: "cc-btn ghost", onClick: () => goCentre(ui, id) }, ui.icon("target"), t("graph.card.centreHere")) : null,
        id !== c && n && (n.hiddenCount || n.expanded) ? btn(h, { className: "cc-btn ghost", "aria-expanded": n.expanded ? "true" : "false", onClick: () => setExpanded(ui, c, d, id, !n.expanded) },
          ui.icon(n.expanded ? "fold" : "unfold"), n.expanded ? t("graph.card.collapse") : `${t("graph.card.expand")} (+${n.hiddenCount})`) : null),
      mine.length ? h("div", { className: "cc-gpanel-sec" }, h("p", { className: "cc-gpanel-k" }, t("graph.card.edges")),
        h("ul", { className: "cc-gpanel-edges" }, mine.map(e => h("li", { key: e.id },
          btn(h, { className: "cc-gedge-btn", onClick: () => patch(ui, c, { selected: { kind: "edge", id: e.id } }) },
            h("span", { className: "cc-gedge-n" }, m.personById.get(G.otherEnd(e, id)).name), tieBadge(ui, e), h("span", { className: "cc-gedge-l" }, G.labelFrom(e, id) || roleText(ui, e))))))) : null);
  }
  // A membership edge has no wording of its own: its type and roles say it.
  function roleText(ui, e) {
    const m = ui.model;
    return e.origin === "faction" ? ui.t("graph.panel.memberOf", { member: m.personById.get(e.to).name, faction: m.personById.get(e.from).name }) : "";
  }
  function edgePanel(ui, c, e) {
    const { h, t, model: m } = ui, ends = [e.from, e.to].map(id => m.personById.get(id));
    const evs = e.eventIds.map(id => m.eventById.get(id)).filter(Boolean);
    const first = evs[0], when = first && first.when && first.when.label ? first.when.label : first ? ui.dayText(first) : "";
    const sides = e.origin === "faction" ? [h("p", { key: "m", className: "cc-gpanel-p" }, roleText(ui, e))]
      : ends.map(p => G.labelFrom(e, p.id) ? h("div", { key: p.id, className: "cc-gpanel-side" }, h("p", { className: "cc-gpanel-k" }, t("graph.panel.onPage", { name: p.name })), h("p", { className: "cc-gpanel-p" }, G.labelFrom(e, p.id))) : null);
    return h("div", { className: "cc-gpanel-in" },
      h("div", { className: "cc-gpanel-h" }, h("div", { className: "cc-gpanel-hb" }, h("p", { className: "cc-gpanel-k" }, t("graph.panel.title")), h("h3", { className: "cc-gpanel-t" }, pairText(ui, e)),
        h("p", { className: "cc-gpanel-p" }, typeBadge(ui, e), e.role ? ` · ${t(`graph.role.${e.role}`)}: ${m.personById.get(e.target).name}` : "")), closeBtn(ui, c)),
      h("div", { className: "cc-gpanel-sec" }, sides),
      h("div", { className: "cc-chips cc-gpanel-ends" }, ends.map(p => h("span", { key: p.id }, ui.chip(ui.personChip(p))))),
      h("div", { className: "cc-gpanel-sec" }, h("p", { className: "cc-gpanel-k" }, t("graph.panel.events")),
        evs.length ? [when ? h("p", { key: "since", className: "cc-gpanel-p" }, t("graph.panel.since", { when })) : null,
          h("div", { key: "rows", className: "cc-rows" }, evs.map(ev => h("span", { key: ev.id }, ui.evRowEl(ui.evRow(ev)))))]
          : h("p", { className: "cc-gpanel-p is-quiet" }, t("graph.panel.noEvents"))));
  }
  // Filters: what kind of entity, which relations, how certain, only the party's, which factions.
  function filtersPanel(ui, d, f) {
    const { h, t, model: m } = ui, set = next => ui.setLocal({ filters: G.normalizeFilters({ ...f, ...next }) });
    const toggle = (key, v) => set({ [key]: f[key].includes(v) ? f[key].filter(x => x !== v) : [...f[key], v] });
    const chip = (key, v, label, n) => btn(h, { key: v, className: "cc-gchip" + (f[key].includes(v) ? " is-on" : ""), "aria-pressed": f[key].includes(v) ? "true" : "false", onClick: () => toggle(key, v) },
      label, n != null ? h("span", { className: "n" }, n) : null);
    const cats = Object.keys(ui.M.PERSON_CATEGORIES).filter(k => d.base.nodes.some(n => m.personById.get(n.id).category === k) || f.categories.includes(k));
    const counts = {}; d.base.edges.forEach(e => { counts[e.type] = (counts[e.type] || 0) + 1; });
    const types = G.TYPES.filter(k => counts[k] || f.types.includes(k));
    const factions = m.people.filter(p => p.category === "faction" && (m.graph.edgesOf.get(p.id) || []).length);
    const group = (label, kids) => h("div", { className: "cc-gfilter", role: "group", "aria-label": label }, h("p", { className: "cc-gpanel-k" }, label), h("div", { className: "cc-gchips" }, kids));
    return h("div", { className: "cc-graph-filters", id: "cc-graph-filters" },
      group(t("graph.filter.categories"), cats.map(k => chip("categories", k, t(`personCategory.${k}`)))),
      group(t("graph.filter.types"), types.map(k => chip("types", k, t(`graph.type.${k}`), counts[k] || 0))),
      group(t("graph.filter.certainty"), [h("div", { key: "s", className: "cc-seg" }, G.CERTAINTY_FILTERS.map(k => btn(h, { key: k, className: f.certainty === k ? "is-on" : "", "aria-pressed": f.certainty === k ? "true" : "false", onClick: () => set({ certainty: k }) }, t(`graph.certainty.${k}`)))),
        btn(h, { key: "p", className: "cc-gchip" + (f.party ? " is-on" : ""), "aria-pressed": f.party ? "true" : "false", onClick: () => set({ party: !f.party }) }, t("graph.filter.party"))]),
      factions.length ? group(t("graph.filter.factions"), factions.map(p => chip("factions", p.id, p.name))) : null,
      h("div", { className: "cc-gfilter-foot" },
        d.view.hidden && d.view.hidden.nodes ? h("span", { className: "cc-results-t" }, t("graph.filter.hidden", { count: d.view.hidden.nodes })) : null,
        h("span", { className: "cc-flex" }),
        btn(h, { className: "cc-linkbtn", disabled: G.isDefault(f), onClick: () => ui.setLocal({ filters: { ...G.FILTER_DEFAULTS } }) }, t("graph.filter.clear"))));
  }
  function legend(ui, d) {
    const { h, t, model: m } = ui, types = G.TYPES.filter(k => d.view.edges.some(e => e.type === k));
    const line = (cls, label, key) => h("li", { key, className: `cc-gleg-i ${cls}` }, h("svg", { className: "cc-gleg-s", viewBox: "0 0 36 10", "aria-hidden": "true" }, h("line", { x1: 2, y1: 5, x2: 30, y2: 5 }),
      /is-dir/.test(cls) ? h("path", { d: "M28 1L35 5L28 9z" }) : null), label);
    const cats = Object.keys(ui.M.PERSON_CATEGORIES).filter(k => d.view.nodes.some(n => m.personById.get(n.id).category === k));
    const shape = k => h("li", { key: k, className: `cc-gleg-i` }, h("svg", { className: "cc-gleg-n", viewBox: "-14 -14 28 28", "aria-hidden": "true" },
      h("g", { className: `cc-gn cat-${k}` }, ...nodeShape(h, { category: k, name: "", sealImg: null }, 11).filter(x => x.type !== "text"))), t(`personCategory.${k}`));
    return h("details", { className: "cc-graph-legend" }, h("summary", null, ui.icon("legend"), t("graph.legend.title")),
      h("div", { className: "cc-gleg" },
        h("div", null, h("p", { className: "cc-gpanel-k" }, t("graph.legend.types")), h("ul", null, types.map(k => line(`cc-ge ${famCls(k)}`, t(`graph.type.${k}`), k)))),
        h("div", null, h("p", { className: "cc-gpanel-k" }, t("graph.legend.lines")), h("ul", null,
          line("cc-ge ev-neutral", t("graph.legend.confirmed"), "c"), line("cc-ge ev-neutral is-suspected", t("graph.legend.suspected"), "s"), line("cc-ge ev-neutral is-dir", t("graph.legend.directed"), "d"))),
        h("div", null, h("p", { className: "cc-gpanel-k" }, t("graph.legend.shapes")), h("ul", null, cats.map(shape)))));
  }
  // The text alternative: the ego network ring by ring, each person under the one they hang from.
  function textList(ui, c, d) {
    const { h, t, model: m } = ui, kids = new Map();
    d.view.nodes.forEach(n => { if (n.parentId != null) { if (!kids.has(n.parentId)) kids.set(n.parentId, []); kids.get(n.parentId).push(n.id); } });
    const item = id => {
      const n = d.nodeById.get(id), p = m.personById.get(id), par = n.parentId;
      const ties = d.view.edges.filter(e => (e.from === id && e.to === par) || (e.to === id && e.from === par));
      const sub = kids.get(id) || [];
      return h("li", { key: id },
        h("div", { className: "cc-galt-row" }, h("a", { className: "cc-a", href: ui.href("character", id) }, p.name),
          ties.map(e => h("span", { key: e.id, className: "cc-galt-tie" }, tieBadge(ui, e), " ", G.labelFrom(e, par) || roleText(ui, e),
            e.eventIds.length ? h("span", { className: "cc-row-sub" }, " · " + t("graph.list.events", { count: e.eventIds.length })) : null)),
          btn(h, { className: "cc-linkbtn", onClick: () => goCentre(ui, id), "aria-label": t("graph.find.centreOn", { name: p.name }) }, t("graph.list.centre"))),
        sub.length ? h("ul", null, sub.map(item)) : null);
    };
    const first = kids.get(c) || [];
    return h("details", { className: "cc-graph-alt" }, h("summary", null, ui.icon("legend"), t("graph.list.title", { count: d.view.edges.length })),
      h("div", { id: "cc-graph-list" }, h("p", { className: "cc-gpanel-p" }, t("graph.list.lead", { name: m.personById.get(c).name })),
        first.length ? h("ul", { className: "cc-galt" }, first.map(item)) : null));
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
      shown.slice(0, 6).map(id => btn(h, { key: id, className: "cc-gchip is-match", onClick: () => patch(ui, c, { selected: { kind: "node", id }, focus: id }, () => { focusNode(id); reveal(d.lay, id); }) },
        t("graph.find.select", { name: m.personById.get(id).name }))),
      reach.map(id => btn(h, { key: id, className: "cc-gchip", onClick: () => goCentre(ui, id) }, ui.icon("target"), t("graph.find.centreOn", { name: m.personById.get(id).name }))));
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
    const st = stateOf(ui, c), f = G.normalizeFilters(ui.local.filters), d = graphData(m, c, st.expanded || [], f);
    let sel = st.selected || null;
    if (sel && !(sel.kind === "node" ? d.nodeById.has(sel.id) : d.view.edges.some(e => e.id === sel.id))) sel = null;
    const focus = st.focus && d.nodeById.has(st.focus) ? st.focus : sel && sel.kind === "node" ? sel.id : c;
    const q = ui.findVm(SECTION).query || "", found = q.trim() ? ui.M.findPeople(m, q) : null;
    const matches = found && found.searching ? new Set([...found.hits.keys()]) : null;
    g.api = { ui, centre: c };
    // The world's transform: the saved view of this centre, else fitted to the plate.
    if (g.shown !== st.view || !g.live || g.shownCentre !== c) { g.live = st.view ? { ...st.view } : g.el ? startView() : null; g.shown = st.view; g.shownCentre = c; }
    const v = g.live || { scale: 1, x: 0, y: 0 };
    const hitR = g.size && g.size.w ? Math.min(40, 22 * d.lay.size / g.size.w) : 26;
    const onKey = keyHandler(ui, c, d, focus, sel);
    const svg = cached("svg", [d, sel && sel.kind + sel.id, focus, q, Math.round(hitR), ui.lang], () => buildSvg(ui, d, sel, focus, matches, hitR, ev => g.onKey(ev)));
    g.onKey = onKey;
    const docked = !ui.isMobile && !(ui.isWide && ui.route.kind);
    const fOpen = !!ui.local.filtersOpen, nf = G.activeFilterCount(f);
    const selEdge = sel && sel.kind === "edge" ? d.view.edges.find(e => e.id === sel.id) : null;
    const panel = sel ? (selEdge ? edgePanel(ui, c, selEdge) : nodeCard(ui, c, d, sel.id)) : null;
    const allHidden = d.view.nodes.length === 1 && d.base.nodes.length > 1;
    return h("div", { className: "cc-graph" + (ui.isMobile ? " is-phone" : "") },
      found && found.searching ? findStrip(ui, c, d, found) : null,
      h("div", { className: "cc-graph-bar" }, picker(ui, c),
        btn(h, { className: "cc-btn ghost" + (fOpen ? " is-on" : ""), "aria-expanded": fOpen ? "true" : "false", "aria-controls": "cc-graph-filters", onClick: () => ui.setLocal({ filtersOpen: !fOpen }) },
          ui.icon("filter"), nf ? t("graph.filtersN", { count: nf }) : t("graph.filters")),
        btn(h, { className: "cc-btn ghost", onClick: () => { ui.setLocal({ filters: { ...G.FILTER_DEFAULTS } }); patch(ui, c, { expanded: [], view: null, selected: null, focus: c }); } }, ui.icon("target"), t("graph.resetView"))),
      fOpen ? filtersPanel(ui, d, f) : null,
      h("div", { className: "cc-graph-plate" + (docked ? " is-docked" : "") + (panel ? " has-panel" : "") },
        h("div", { className: "cc-graph-vp", ref: vpRef, "data-graph": c,
            onMouseDown: e => { g.down = { x: e.clientX, y: e.clientY }; if (e.button === 0 && !e.target.closest("[data-nopan]")) g.vp && g.vp.startDrag(e.clientX, e.clientY, cur => { if (g.el) g.el.style.cursor = cur; }); },
            onTouchStart: e => { const p = e.touches[0]; if (p) g.down = { x: p.clientX, y: p.clientY }; },
            onClick: e => { if (!moved(e) && sel && !e.target.closest("[data-node],[data-edge],[data-nopan]")) patch(ui, c, { selected: null }); } },
          h("div", { className: "cc-graph-world", ref: worldRef, style: { transform: transformOf(v) } }, svg)),
        h("div", { className: "cc-graph-ctl", "data-nopan": "1" },
          h("div", { className: "cc-zoomgrp" },
            btn(h, { className: "cc-zbtn", onClick: () => zoomBy(1.4), "aria-label": t("graph.zoomIn"), title: t("graph.zoomIn") }, "+"),
            btn(h, { className: "cc-zbtn", onClick: () => zoomBy(1 / 1.4), "aria-label": t("graph.zoomOut"), title: t("graph.zoomOut") }, "−")),
          btn(h, { className: "cc-zbtn solo", onClick: () => { g.live = fitView(); apply(); patch(ui, c, { view: { ...g.live } }); }, "aria-label": t("graph.fit"), title: t("graph.fit") }, ui.icon("target"))),
        allHidden ? h("div", { className: "cc-graph-note", "data-nopan": "1" }, h("p", null, t("graph.filter.allHidden", { name: person.name })),
          btn(h, { className: "cc-linkbtn", onClick: () => ui.setLocal({ filters: { ...G.FILTER_DEFAULTS } }) }, t("graph.filter.clear"))) : null,
        panel ? h("div", { className: "cc-graph-panel", "data-nopan": "1", role: "region", "aria-label": selEdge ? t("graph.panel.title") : m.personById.get(sel.id).name,
          onKeyDown: e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); patch(ui, c, { selected: null }, () => focusNode(g.focusId || c)); } } }, panel) : null),
      h("p", { className: "cc-graph-hint" }, t("graph.hint")),
      legend(ui, d), textList(ui, c, d));
  }

  // ── On a character's page ─────────────────────────────────────────────────
  // The link to the graph centred on them (only with relations to show).
  function action(ui, p) {
    return p && (p.relationEdges || []).length ? ui.action(ui.viewHref(SECTION, MODE, p.id), "graph", ui.t("person.viewGraph")) : null;
  }
  // What the page's own Relationships list cannot say: the kind of each classified relation, its direction and
  // certainty, and the events it is recorded in. Nothing while the relations are unclassified (they are all listed
  // above already). A pure function of the model and the person (the reading pane is memoized).
  function block(ui, p) {
    const { h, t, model: m } = ui;
    if (!p || !m.graph) return null;
    const rows = (p.relationEdges || []).map(r => m.graph.edgeById.get(r.edgeId))
      .filter(e => e && e.origin === "relation" && (e.type !== "unknown" || e.certainty === "suspected" || e.eventIds.length));
    if (!rows.length) return null;
    return h("section", { className: "cc-gblock" }, h("h2", { className: "cc-h2" }, ui.icon("graph"), t("graph.block.title")),
      h("div", { className: "cc-rows" }, rows.map(e => {
        const o = m.personById.get(G.otherEnd(e, p.id));
        return h("div", { key: e.id, className: "cc-gblock-r" },
          h("div", { className: "cc-gblock-h" }, h("a", { className: "cc-a", href: ui.href("character", o.id) }, o.name), " ", typeBadge(ui, e)),
          h("p", { className: "cc-gpanel-p" }, pairText(ui, e), e.role ? ` · ${t(`graph.role.${e.role}`)}: ${m.personById.get(e.target).name}` : ""),
          e.eventIds.length ? h("div", { className: "cc-rows" }, e.eventIds.map(id => m.eventById.get(id)).filter(Boolean).map(ev => h("span", { key: ev.id }, ui.evRowEl(ui.evRow(ev))))) : null);
      })),
      h("div", { className: "cc-actrow" }, ui.action(ui.viewHref(SECTION, MODE, p.id), "graph", t("graph.block.open"))));
  }

  Views.register({
    id: "graph", order: 40,
    modes: { characters: { graph: { label: ui => ui.t("graph.mode"), icon: "graph", render } } },
    actions: { character: action },
    blocks: { character: block },
  });
})(typeof self !== "undefined" ? self : this);
