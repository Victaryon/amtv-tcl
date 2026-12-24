// Local change: Apple's own site with the remote's arrows, no pointer. The arrows move a focus ring between what
// can be pressed on screen (inside the site's components too), scrolling to it; with nothing further that way, the
// page scrolls. OK answers where to tap: MainActivity taps there like a finger would, so the site treats it as the
// person's own tap (and a text field brings up the TV keyboard by itself).
// It only looks at where things are: never at what is typed, and it presses nothing on its own. Idempotent.
(function () {
  if (window.__amtvSite) return;
  const S = window.__amtvSite = {};
  const WHAT = 'a[href], button:not([disabled]), input:not([type=hidden]):not([disabled]), select, textarea, [contenteditable=true],'
    + ' [role=button]:not([aria-disabled=true]), [role=link], [role=tab], [role=menuitem], [role=option], [role=slider], [role=checkbox],'
    + ' [role=row][tabindex], [tabindex="0"]:is(li, div, span)';
  let active = false, cur = null, ring = null, frame = 0;

  // Everything that can be pressed, open shadow roots included.
  function all(root, out) {
    for (const e of root.querySelectorAll('*')) {
      if (e.id === 'amtv-tv' || e === ring) continue;
      if (e.shadowRoot) all(e.shadowRoot, out);
      if (e.matches(WHAT)) out.push(e);
    }
    return out;
  }
  const up = (e) => e.parentElement || (e.getRootNode() instanceof ShadowRoot ? e.getRootNode().host : null);
  const holds = (a, b) => { for (let e = b; e; e = up(e)) if (e === a) return true; return false; };

  // What is under a point, through shadow roots.
  function at(x, y) {
    let e = document.elementFromPoint(x, y);
    while (e && e.shadowRoot) {
      const inner = e.shadowRoot.elementFromPoint(x, y);
      if (!inner || inner === e) break;
      e = inner;
    }
    return e;
  }
  const point = (r) => [Math.max(1, Math.min(innerWidth - 2, (Math.max(r.left, 0) + Math.min(r.right, innerWidth)) / 2)),
    Math.max(1, Math.min(innerHeight - 2, (Math.max(r.top, 0) + Math.min(r.bottom, innerHeight)) / 2))];
  const onScreen = (r) => r.right > 4 && r.bottom > 4 && r.left < innerWidth - 4 && r.top < innerHeight - 4;

  // On screen now and really reachable: big enough, visible, and not covered by something else (a dialog, a bar).
  function reachable(e) {
    const r = e.getBoundingClientRect();
    if (r.width < 8 || r.height < 8 || !onScreen(r)) return null;
    const cs = getComputedStyle(e);
    if (cs.visibility === 'hidden' || cs.pointerEvents === 'none') return null;
    for (let p = e, i = 0; p && i < 6; p = up(p), i++) if (+getComputedStyle(p).opacity < 0.1) return null;   // shown on hover only
    const [x, y] = point(r), top = at(x, y);
    return top && (holds(e, top) || holds(top, e)) ? r : null;
  }
  function items() {
    const list = [];
    for (const e of all(document, [])) {
      const r = reachable(e);
      if (r) list.push({ e, r });
    }
    return list;
  }

  function draw() {
    frame = 0;
    if (!active) return;
    const r = cur && cur.isConnected ? cur.getBoundingClientRect() : null;
    if (!ring) {
      ring = document.createElement('div');
      ring.id = 'amtv-site-ring';
      ring.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483645;pointer-events:none;box-sizing:border-box;border-radius:10px;'
        + 'border:3px solid #fff;box-shadow:0 0 0 2px rgba(0,0,0,.65),0 0 0 5px rgba(250,35,59,.65)';
    }
    if (!ring.isConnected) document.body.append(ring);
    if (!r || !onScreen(r)) { ring.style.display = 'none'; return; }
    ring.style.display = '';
    ring.style.width = r.width + 8 + 'px';
    ring.style.height = r.height + 8 + 'px';
    ring.style.transform = 'translate(' + (r.left - 4) + 'px,' + (r.top - 4) + 'px)';
  }
  const redraw = () => { if (active && !frame) frame = requestAnimationFrame(draw); };

  function mark(e) {
    cur = e;
    if (e) e.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
    redraw();
  }

  // The nearest one that way: how far it is, plus how much it is off to the side.
  function next(from, dir, list) {
    const side = dir === 'left' || dir === 'right', fwd = dir === 'right' || dir === 'down' ? 1 : -1;
    const a0 = side ? from.left : from.top, a1 = side ? from.right : from.bottom;
    const b0 = side ? from.top : from.left, b1 = side ? from.bottom : from.right;
    let best = null, score = Infinity;
    for (const { e, r } of list) {
      if (e === cur) continue;
      const c0 = side ? r.left : r.top, c1 = side ? r.right : r.bottom;
      const d0 = side ? r.top : r.left, d1 = side ? r.bottom : r.right;
      if (((c0 + c1) - (a0 + a1)) * fwd <= 4) continue;
      const gap = fwd > 0 ? c0 - a1 : a0 - c1;
      if (gap < -Math.min(a1 - a0, c1 - c0) / 2) continue;     // around or inside the current one
      const off = Math.max(0, d0 - b1, b0 - d1);
      if (off > Math.max(0, gap) * 2 + (side ? 160 : 260)) continue;   // that is more sideways than that way
      const v = Math.max(0, gap) + off * 3 + Math.abs((d0 + d1) - (b0 + b1)) * 0.1;
      if (v < score) { score = v; best = e; }
    }
    return best;
  }

  const fixedTo = (e) => { for (let p = e; p; p = up(p)) if (getComputedStyle(p).position === 'fixed') return p; return null; };
  // Going to el would leave what still scrolls that way (the page for the player's bar, a shelf for the sidebar):
  // scroll first.
  function leaves(el, dir) {
    const side = dir === 'left' || dir === 'right', fwd = dir === 'right' || dir === 'down';
    const out = fixedTo(el) !== fixedTo(cur);
    for (let e = cur; e; e = up(e)) {
      const root = e === document.scrollingElement;
      if (!root && !/auto|scroll/.test(getComputedStyle(e)[side ? 'overflowX' : 'overflowY'])) continue;
      const pos = side ? e.scrollLeft : e.scrollTop, max = side ? e.scrollWidth - e.clientWidth : e.scrollHeight - e.clientHeight;
      if (fwd ? max - pos > 8 : pos > 8) return out || !holds(e, el);
    }
    return false;
  }

  // Scrolls whatever scrolls around the middle of the screen (or the current one); true if it moved.
  function scroll(dir) {
    const side = dir === 'left' || dir === 'right', by = (dir === 'right' || dir === 'down' ? 1 : -1) * (side ? innerWidth : innerHeight) * 0.6;
    const start = cur && cur.isConnected ? cur : at(innerWidth / 2, innerHeight / 2);
    for (let e = start; e; e = up(e)) {
      const root = e === document.scrollingElement;
      if (!root && !/auto|scroll/.test(getComputedStyle(e)[side ? 'overflowX' : 'overflowY'])) continue;
      const was = side ? e.scrollLeft : e.scrollTop;
      if (side) e.scrollLeft += by; else e.scrollTop += by;
      if (Math.abs((side ? e.scrollLeft : e.scrollTop) - was) > 1) return true;
    }
    return false;
  }

  function begin(list) {
    // The one nearest the top left of the content: not the sidebar, nor the player's bar.
    let best = null, score = Infinity;
    for (const { e, r } of list) {
      const out = r.left < innerWidth * 0.27 || r.top < innerHeight * 0.12 || r.bottom > innerHeight * 0.86 || fixedTo(e);
      const v = Math.hypot(r.left - innerWidth * 0.3, r.top - innerHeight * 0.15) + (out ? 5000 : 0);
      if (v < score) { score = v; best = e; }
    }
    mark(best);
  }

  S.key = function (k) {
    if (!active) S.on(true);
    let list = items();
    const ok = cur && cur.isConnected && list.some((x) => x.e === cur);
    if (k === 'ok') {
      if (!ok) { begin(list); return 'moved'; }
      const [x, y] = point(cur.getBoundingClientRect());
      return 'tap:' + Math.round(x) + ',' + Math.round(y);
    }
    if (!ok) { begin(list); return 'moved'; }
    const el = next(cur.getBoundingClientRect(), k, list);
    if (el && !leaves(el, k)) { mark(el); return 'moved'; }
    if (!scroll(k)) {
      if (!el) return 'edge';
      mark(el);
      return 'moved';
    }
    // Scrolled: on to what just came in that way, else the nearest one still on screen.
    list = items();
    const r = cur.isConnected ? cur.getBoundingClientRect() : null;
    const to = r && next(r, k, list);
    if (to && !(el && fixedTo(to) !== fixedTo(cur))) mark(to);
    else if (!list.some((x) => x.e === cur)) begin(list);
    else redraw();
    return 'moved';
  };

  // MainActivity: site mode with the arrows came on or went off.
  S.on = function (on) {
    active = on;
    if (!on) { if (ring) ring.remove(); cur = null; return; }
    setTimeout(() => { if (active && !(cur && cur.isConnected)) begin(items()); }, 300);
  };
  // The site moves or rebuilds things: the ring follows, and starts over if its element is gone.
  addEventListener('scroll', redraw, true);
  addEventListener('resize', redraw);
  setInterval(() => {
    if (!active || document.visibilityState === 'hidden') return;
    if (cur && !cur.isConnected) begin(items());
    else redraw();
  }, 700);
})();
