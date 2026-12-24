// Screens of the TV interface: tabs (home, browse, radio, library, search, settings) and detail pages
// (album, playlist, artist, room). Each builder gets a screen {el, page, off} and fills s.page.
(function () {
  'use strict';
  const T = window.__tv;
  if (!T) return;
  const h = T.h, S = T.screens;
  const rel = (x, k) => (x && x.relationships && x.relationships[k] && x.relationships[k].data) || [];
  const attrs = (x) => (x && x.attributes) || {};
  const notVideo = (x) => !/music-videos|uploaded-videos/.test(x.type);

  T.css(`
.spot { flex: none; width: var(--w, 300px); transition: transform .15s ease-out; }
.spot .lb { height: 66px; overflow: hidden; }
.spot .bd { font-size: 11.5px; font-weight: 600; color: rgba(255,255,255,.72); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.spot .tt { font-size: 15px; font-weight: 700; margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.spot .st { font-size: 12.5px; color: rgba(255,255,255,.72); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.spot .art { position: relative; width: var(--w, 300px); height: calc(var(--w, 300px) / 1.78); border-radius: 9px; overflow: hidden; background: #1c1c1e; margin-top: 8px; }
.spot .art img, .spot .art .noart { width: 100%; height: 100%; object-fit: cover; }
.spot .blurb { position: absolute; left: 0; right: 0; bottom: 0; padding: 30px 10px 8px; font-size: 12px; line-height: 1.35;
  background: linear-gradient(transparent, rgba(0,0,0,.8)); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.spot.focus { transform: scale(1.05); }
.spot.focus .art { outline: 2.5px solid #fff; outline-offset: 2px; }
.more .art { display: flex; align-items: center; justify-content: center; font-size: 30px; color: #8a8a8e; }

.chips { display: flex; gap: 10px; padding: 0 var(--gut) 6px; flex-wrap: wrap; }
.chip { display: inline-flex; align-items: center; gap: 7px; padding: 8px 16px; border-radius: 20px; background: rgba(255,255,255,.1);
  font-size: 13.5px; transition: transform .15s, background-color .15s, color .15s; }
.chip .ic { font-size: 15px; }
.chip.sel { background: rgba(255,255,255,.24); color: #fff; font-weight: 600; }
.chip.focus { background: #fff; color: #000; transform: scale(1.06); }
.grid { display: flex; gap: 14px; padding: 10px var(--gut) 6px; }
.cols2 { display: flex; gap: 12px; padding: 0 calc(var(--gut) - 12px); }
.cols2 .item { flex: 1; min-width: 0; }

.detail .side { position: absolute; left: calc(var(--nav) + var(--gut)); top: 30px; width: 190px; }
.detail .side .cover { width: 190px; height: 190px; border-radius: 12px; overflow: hidden; background: #1c1c1e; }
.detail .side .cover img, .detail .side .cover .noart { width: 100%; height: 100%; object-fit: cover; }
.detail .side .nm { font-size: 19px; font-weight: 700; margin-top: 14px; line-height: 1.25; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.detail .side .by { font-size: 14.5px; color: #ff5a6e; margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.detail .side .meta { font-size: 13px; color: rgba(255,255,255,.72); margin-top: 6px; }
.detail .side .nt { font-size: 12px; color: rgba(255,255,255,.72); margin-top: 10px; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 6; -webkit-box-orient: vertical; overflow: hidden; }
.detail .page { margin-left: 250px; padding-right: 40px; max-width: 1000px; }
.detail .btns { gap: 8px; }
.detail .btn { padding: 9px 14px; font-size: 13.5px; }
.detail .list { padding: 6px 0; }
.item .pop { width: 6px; height: 6px; border-radius: 50%; background: #8a8a8e; flex: none; margin-right: -8px; }
.item .pop.off { visibility: hidden; }

.hero { position: relative; height: 230px; margin: -24px 0 18px; overflow: hidden; }
.hero img { width: 100%; height: 100%; object-fit: cover; object-position: center 30%; }
.hero { -webkit-mask-image: linear-gradient(#000 60%, transparent); mask-image: linear-gradient(#000 60%, transparent); }
.hero .sh { position: absolute; inset: 0; background: linear-gradient(rgba(0,0,0,.05), rgba(0,0,0,.55)); }
.hero .tx { position: absolute; left: var(--gut); right: var(--gut); bottom: 84px; text-shadow: 0 2px 12px rgba(0,0,0,.6); }
.hero .nm { font-size: 38px; font-weight: 800; letter-spacing: -.5px; }
.hero .fx { font-size: 14.5px; color: #c8c8cc; margin-top: 4px; }
.bio { margin: 0 var(--gut) 16px; font-size: 14px; line-height: 1.5; color: rgba(255,255,255,.8); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; max-width: 760px; }

.sbox { height: 40px; border-radius: 14px; background: rgba(255,255,255,.12); display: flex; align-items: center;
  padding: 0 14px; font-size: 15px; color: rgba(255,255,255,.6); overflow: hidden; white-space: nowrap; }
.sbox.has { color: #fff; }
.sbox .caret { width: 2px; height: 18px; margin-left: 2px; background: #fa233b; flex: none; }
.sbox input { all: unset; flex: 1; min-width: 0; color: #fff; font-size: 15px; caret-color: #fa233b; }
.srch .page { position: absolute; inset: 0 0 0 var(--nav); padding: 0; }
.keyb { position: absolute; left: var(--gut); top: 30px; bottom: 14px; width: 222px; overflow: visible; }
.keyb .keys { display: flex; gap: 5px; margin-top: 5px; }
.keyb .keys:first-of-type { margin-top: 12px; }
.key { flex: 1; min-width: 0; height: 37px; border-radius: 11px; background: rgba(255,255,255,.1); display: flex; align-items: center; justify-content: center;
  font-size: 14px; font-weight: 500; white-space: nowrap; }
.key.small { font-size: 12.5px; }
.key.focus { background: #f5f5f7; color: #111; }
.res { position: absolute; left: calc(var(--gut) + 234px); right: 0; top: 0; bottom: 0; transition: opacity .15s; }
.res.old { opacity: .55; }
.res .page { position: relative; inset: auto; padding: 30px 0 60px; }
.res .list { padding: 4px calc(var(--gut) - 12px); }
.head { display: flex; align-items: center; justify-content: space-between; padding-right: var(--gut); }
.head h1 { margin-bottom: 10px; }
.head .chips { padding: 0; flex: none; }
.item .th.mosaic { display: grid; }
.item .th.mosaic .ic { font-size: 18px; }
.lib .item .th { width: 48px; height: 48px; border-radius: 8px; }
.item .val { color: rgba(255,255,255,.72); font-size: 13px; flex: none; }
.item.focus .val { color: #555; }
.set h2 { margin: 18px var(--gut) 4px; font-size: 14.5px; color: rgba(255,255,255,.72); }
.set, .wide { max-width: 1100px; }
.wide { padding: 0 calc(var(--gut) - 12px); }
.set .item { margin: 0 calc(var(--gut) - 12px); }
`);

  // ---------------------------------------------------------------- shared pieces

  // A shelf of songs: OK plays all of them starting from the chosen one.
  function songShelf(title, songs) {
    const shelf = T.shelf(title, songs, { w: 130 });
    if (!shelf) return null;
    [...shelf.querySelectorAll('.card')].forEach((c, i) => { c._onok = () => T.playSongs(songs, i); });
    return shelf;
  }

  T.playSongs = async function (songs, i) {
    const mk = T.mk(), el = T.cur();
    T.busy(true, el);
    try {
      mk.shuffleMode = 0;
      await mk.setQueue({ songs: songs.map((x) => x.id), startWith: i || 0, startPlaying: true });
      if (mk.playbackState !== 2) await mk.play();
      T.onPlay && T.onPlay(songs[i || 0]);
    } catch (e) {
      console.log('amtv playSongs', e);
      T.play(songs[i || 0]);
    } finally {
      T.busy(false, el);
    }
  };

  // Spotlight: wide editorial cards with a label block above (keeps every image on one line).
  function spotCard(el) {
    const a = attrs(el), ct = rel(el, 'contents')[0];
    if (!ct) return null;
    const ca = attrs(ct), ea = Object.assign({}, ca.editorialArtwork, a.editorialArtwork);
    const wide = ea.subscriptionHero || ea.superHeroWide || ea.storeFlowcase || ea.staticDetailSquare || ca.artwork || a.artwork;
    const notes = ca.editorialNotes || {};
    return h('div', { class: 'spot f', onok: () => T.activate(ct), onhold: () => T.itemMenu(ct) },
      h('div', 'lb', h('div', 'bd', a.designBadge || (ct.type === 'stations' ? T.t('Радио') : '')),
        h('div', 'tt', T.title(ct)), h('div', 'st', ca.artistName || ca.curatorName || notes.tagline || '')),
      h('div', { class: 'art', style: 'background:' + T.color(wide) },
        T.img(T.art(wide, T.px(300), T.px(300) * 9 / 16)), a.designTag || notes.short ? h('div', 'blurb', T.plain(a.designTag || notes.short)) : null));
  }

  function spotShelf(title, els) {
    const cards = els.map(spotCard).filter(Boolean);
    if (!cards.length) return null;
    return h('section', 'shelf row', title ? h('h2', null, title) : null,
      h('div', 'vp', h('div', { class: 'track', style: '--w:300px' }, cards)));
  }

  function moreCard(item) {
    return h('div', { class: 'card more f', onok: () => T.open('room', { item }) },
      h('div', 'art', T.icon('chevron')), h('div', 't1', T.t('Ещё')));
  }

  // An editorial grouping/room's children → shelves (spotlights, songs, albums/playlists/stations).
  function editorial(children) {
    const out = [];
    for (const k of children) {
      const a = attrs(k), title = a.name || a.title || '';
      const kids = rel(k, 'children'), contents = rel(k, 'contents').filter(notVideo);
      if (kids.length && rel(kids[0], 'contents').length) { out.push(spotShelf(title, kids)); continue; }
      if (!contents.length) continue;
      if (contents.every((x) => x.type === 'songs')) { out.push(songShelf(title, contents)); continue; }
      const shelf = T.shelf(title, contents, { w: 130 });
      if (shelf && k.type === 'editorial-elements' && contents.length >= 10) shelf.querySelector('.track').append(moreCard(k));
      out.push(shelf);
    }
    return out.filter(Boolean);
  }

  // Load, render, and handle errors the same way everywhere.
  function load(s, fn) {
    T.loading(s);
    const run = () => { return fn().then((nodes) => {
      s.page.replaceChildren(...[].concat(nodes).flat(Infinity).filter(Boolean));
      if (!s.page.querySelector('.f')) T.empty(s, T.t('Здесь пока пусто'));
      T.ready(s);
    }).catch((e) => T.fail(s, e, () => { T.loading(s); run(); })); };
    run();
  }

  // ---------------------------------------------------------------- tabs

  const RECS = ['/v1/me/recommendations', { limit: 20, 'include[personal-recommendation]': 'contents' }];
  const LISTS = [T.LIB[0][2], T.LIB[0][3]];
  T.homeKept = () => T.kept(...RECS) && T.kept(...LISTS);

  // Local change: your playlists first, then Apple's recommendations. Either one shows if the other fails.
  S.home = function (s) {
    load(s, async () => {
      const [mine, apple] = await Promise.allSettled([T.api(...LISTS, 0, true), T.api(...RECS, 0, true)]);
      if (mine.status === 'rejected' && apple.status === 'rejected') throw apple.reason;
      const lists = (mine.value && mine.value.data) || [];
      const recs = (apple.value && apple.value.data) || [];
      const rows = recs.map((r) => ({ title: T.title(r), kind: attrs(r).kind, items: rel(r, 'contents').filter(notVideo) }))
        .filter((r) => r.items.length);
      // "Top picks": the lead item of each recommendation row, captioned with that row's title.
      const seen = new Set(), picks = [];
      for (const r of rows) {
        if (r.kind !== 'music-recommendations' || /made for you/i.test(r.title)) continue;
        const x = r.items.find((i) => !seen.has(i.id));
        if (x) { seen.add(x.id); picks.push(Object.assign({}, x, { _sub: r.title })); }
        if (picks.length >= 10) break;
      }
      const out = [];
      const own = T.shelf(T.t('Ваши плейлисты'), lists.slice(0, 20), { w: 130 });
      if (own && lists.length > 20) {
        own.querySelector('.track').append(h('div', { class: 'card more f', onok: () => T.section('playlists', true) },
          h('div', 'art', T.icon('chevron')), h('div', 't1', T.t('Ещё'))));
      }
      out.push(own);
      if (picks.length >= 3) {
        const shelf = T.shelf(T.t('Лучшее для вас'), picks, { w: 180 });
        [...shelf.querySelectorAll('.t2')].forEach((t, i) => { t.textContent = picks[i]._sub; });
        out.push(shelf);
      }
      for (const r of rows) out.push(T.shelf(r.title, r.items, { w: /made for you/i.test(r.title) ? 160 : 130 }));
      return out;
    });
  };

  const BROWSE = ['/v1/editorial/{sf}/groupings', { name: 'music', platform: 'web', include: 'tabs',
    extend: 'editorialArtwork', 'art[url]': 'f', 'limit[contents]': 12 }];
  // Local change: what the other tabs open with, one request at a time (the same calls: served from the cache).
  T.preload = async function () {
    for (const a of [[...BROWSE, 0, true], ...T.LIB.slice(0, 3).map((l) => [l[2], l[3], 0, true])]) {
      await T.quiet();
      try { await T.api(...a); } catch (e) { console.log('amtv preload', e); }
    }
    await T.quiet();
    if (T.kept(...BROWSE)) T.prepare('browse');       // its data is here: only the building was left
  };

  S.browse = function (s) {
    load(s, async () => {
      const g = (await T.api(...BROWSE, 0, true)).data[0];
      return editorial(rel(rel(g, 'tabs')[0], 'children'));
    });
  };

  // "See all" pages: editorial rooms (a flat list) and groupings (shelves).
  S.room = function (s, p) {
    const x = p.item;
    load(s, async () => {
      const out = [h('h1', null, T.title(x) || attrs(x).name || '')];
      let items = rel(x, 'contents').filter(notVideo);
      try {
        const r = (await T.api('/v1/editorial/{sf}/rooms/' + x.id, { include: 'contents', extend: 'editorialArtwork',
          'limit[contents]': 100, platform: 'web' })).data[0];
        if (r) { out[0].textContent = T.title(r) || out[0].textContent; items = rel(r, 'contents').filter(notVideo); }
      } catch (e) { console.log('amtv room', e); }
      if (items.every((i) => i.type === 'songs')) out.push(songShelf('', items));
      else out.push(grid(items));
      return out;
    });
  };

  // Cards in rows (as many as fit), every row a focus row; long ones are built a part at a time, and all of them
  // again when the screen's size changes.
  function grid(items) {
    const box = h('div', 'gridbox');
    const build = (box2, all) => {
      const { n, w } = T.cols(140, 14), rows = [];
      for (let i = 0; i < items.length; i += n) rows.push(items.slice(i, i + n));
      return T.parts(box2, rows, (row) => h('div', { class: 'grid row', style: '--w:' + w + 'px' }, row.map((x) => T.card(x, { w }))), all ? rows.length || 1 : 4);
    };
    let inner = build(h('div'));
    box.append(inner);
    box._regrid = () => {
      const fresh = build(h('div'), true);
      inner.replaceWith(fresh);
      inner = fresh;
    };
    return box;
  }

  // Local change: a playlist as a line: its picture, its name, who made it, how many songs it has and how long it
  // plays. The last two come once the line is on screen; what Apple doesn't say is left out.
  function playlistRow(x) {
    const a = attrs(x), cat = attrs(rel(x, 'catalog')[0]);
    const by = a.curatorName || cat.curatorName || (a.canEdit && !a.hasCollaboration && T.native.profileName ? T.native.profileName() : '');
    const b = h('div', 'b', by || '\u00a0'), d = h('span', 'd');
    const row = h('div', { class: 'item f row', onok: () => T.activate(x), onhold: () => T.itemMenu(x), onfocus: () => T.dwell(x) },
      T.cover(x, 48, 'th'), h('div', 'tx', h('div', 'a', T.title(x)), b), d);
    row._item = x;
    T.whenSeen(row, async () => {
      const info = await T.listInfo(x);
      if (!info || !row.isConnected) return;
      b.textContent = [by, info.n != null ? info.n + T.t(' песен') : ''].filter(Boolean).join(' · ') || '\u00a0';
      d.textContent = info.ms ? T.long(info.ms) : '';
    });
    return row;
  }

  // A two-way choice kept for this profile: [List | Cards] and the like.
  function choice(pref, opts, done) {
    const box = h('div', 'chips row', opts.map(([v, label]) => h('div', { class: 'chip f', 'data-v': v, onok: () => {
      T.setPref(pref, v);
      mark();
      done();
    } }, label)));
    const mark = () => box.querySelectorAll('.chip').forEach((el) => el.classList.toggle('sel', el.dataset.v === T.pref(pref)));
    mark();
    return box;
  }
  T.choice = choice;

  // Library: one section at a time, picked in the side menu (T.section).
  S.library = function (s) {
    const head = h('div', 'head'), body = h('div', 'lib');
    s.page.append(head, body);
    let section = null, items = [];
    function render() {
      if (section === 'songs') body.replaceChildren(songList(items));
      else if (section === 'playlists' && T.pref('view') === 'list') body.replaceChildren(T.parts(h('div', 'list wide'), items, playlistRow, 12));
      else body.replaceChildren(grid(items));
    }
    s.pick = function pick(id, again) {
      if (section === id && !again) return;
      section = id;
      const [, label, path, params] = T.LIB.find((l) => l[0] === id);
      T.scrollTop(s);
      s.focusEl = null;
      head.replaceChildren(...[h('h1', null, label), id === 'playlists' ? choice('view', [['list', T.t('Список')], ['cards', T.t('Карточки')]],
        () => { if (section === 'playlists' && items.length) render(); }) : null].filter(Boolean));
      body.replaceChildren(h('div', 'skel', [1, 2, 3, 4, 5].map(() => h('div'))));
      items = [];
      T.api(path, params, 0, id !== 'songs').then(async (r) => {
        let list = (r.data || []).filter(notVideo);
        if (id === 'artists') list = await withArtistArt(list);
        if (section !== id) return;
        items = list;
        if (!items.length) body.replaceChildren(h('div', 'msg', T.t('Пусто')));
        else render();
        T.ready(s);
      }).catch((e) => {
        if (section !== id) return;
        body.replaceChildren(h('div', 'msg err', T.t('Не удалось загрузить: ') + T.plain(e && (e.errorCode || e.message))),
          h('div', { class: 'row', style: 'margin: 0 var(--gut)' }, h('div', { class: 'btn f', onok: () => s.pick(id, true) }, T.t('Повторить'))));
        T.ready(s);
      });
    };
    s.onview = () => { if (section === 'playlists' && items.length) render(); };
    s.pick(T.libSection);
  };

  // Library artists come without pictures; the catalog has them (20 per request).
  async function withArtistArt(items) {
    const ids = items.map((x) => rel(x, 'catalog')[0] && rel(x, 'catalog')[0].id).filter(Boolean);
    const art = {};
    for (let i = 0; i < ids.length; i += 20) {
      try {
        const r = await T.api('/v1/catalog/{sf}/artists', { ids: ids.slice(i, i + 20).join(',') });
        for (const a of r.data || []) art[a.id] = attrs(a).artwork;
      } catch (e) { break; }
    }
    return items.map((x) => {
      const c = rel(x, 'catalog')[0];
      return c ? Object.assign({}, c, { attributes: Object.assign({}, attrs(c), { artwork: art[c.id] || attrs(c).artwork }) }) : x;
    });
  }

  function songList(songs) {
    return T.parts(h('div', 'list wide'), songs, (x, i) => songRow(x, i, (_, j) => T.playSongs(songs, j), { art: true, row: true, album: true }), 14);
  }

  function songRow(x, i, onok, opt) {
    const a = attrs(x);
    opt = opt || {};
    return h('div', { class: 'item f' + (opt.row ? ' row' : ''), 'data-id': x.id, 'data-cid': (a.playParams && a.playParams.catalogId) || '',
      onok: () => onok(x, i), onhold: () => T.itemMenu(x) },
      opt.pop != null ? h('i', 'pop' + (opt.pop ? '' : ' off')) : null,
      opt.num ? h('span', 'n', a.trackNumber || i + 1) : null,
      opt.art ? T.img(T.art(a.artwork, T.px(opt.size || 44)), 'th') : null,
      h('div', 'tx', h('div', 'a', a.name || '', a.contentRating === 'explicit' ? T.icon('explicit', 'ex') : null), opt.sub !== false ? h('div', 'b', [a.artistName, opt.album ? a.albumName : null].filter(Boolean).join(' — ')) : null),
      h('span', 'd', a.durationInMillis ? T.dur(a.durationInMillis) : ''));
  }
  T.songRow = songRow;

  // Mark the playing track in any list on this screen.
  function markNow(s) {
    const upd = () => {
      const np = T.mk().nowPlayingItem;
      const id = np && np.id, cid = np && (np.songId || (np.attributes && np.attributes.playParams && np.attributes.playParams.catalogId));
      s.el.querySelectorAll('.item[data-id]').forEach((r) => r.classList.toggle('now', !!id && (r.dataset.id === id || r.dataset.id === cid || r.dataset.cid === id)));
    };
    T.on('nowPlayingItemDidChange', upd, s);
    upd();
    return upd;
  }

  // ---------------------------------------------------------------- search

  const HISTORY = 'amtv.search';
  const history = {
    get() { try { return JSON.parse(localStorage.getItem(HISTORY)) || []; } catch (e) { return []; } },
    add(t) {
      const l = [t].concat(this.get().filter((x) => x.toLowerCase() !== t.toLowerCase())).slice(0, 12);
      try { localStorage.setItem(HISTORY, JSON.stringify(l)); } catch (e) {}
    },
    del(t) { try { localStorage.setItem(HISTORY, JSON.stringify(this.get().filter((x) => x !== t))); } catch (e) {} },
  };

  // Local change: our own keys on the left and the results beside them, changing as you type (the TV's
  // keyboard covered them). It is still one key away, for accents, voice or a phone; a real keyboard types too.
  S.search = function (s) {
    s.el.classList.add('srch');
    const input = h('input', { type: 'search', enterkeyhint: 'search' });
    const box = h('div', 'sbox');
    const keys = h('div', 'keyb zone'), res = h('div', 'res zone'), body = h('div', 'page');
    res._page = body;
    res.append(body);
    let term = '', timer = 0, seq = 0, editing = false, found = '';

    const key = (label, run, cls) => h('div', { class: 'key f' + (cls || ''), onok: run }, label);
    const letters = 'abcdefghijklmnopqrstuvwxyz0123456789';
    const rows = [];
    for (let i = 0; i < letters.length; i += 6) {
      rows.push(h('div', 'keys row', [...letters.slice(i, i + 6)].map((ch) => key(ch.toUpperCase(), () => s.type(ch)))));
    }
    keys.append(box, ...rows,
      h('div', 'keys row', key(T.t('Пробел'), () => s.type(' '), ' small'), key(T.t('Стереть'), () => s.type('\b'), ' small')),
      h('div', 'keys row', key(T.t('Очистить'), () => set(''), ' small'), key(T.t('Клавиатура ТВ'), edit, ' small')));
    s.page.append(keys, res);

    function paint() {
      if (editing) return;
      box.classList.toggle('has', !!term);
      box.replaceChildren(...(term ? [h('span', { style: 'white-space:pre' }, term.slice(-24)), h('i', 'caret')] : [T.t('Артисты, альбомы, песни…')]));
    }
    // Any change makes the answers still on their way too old to show.
    function set(t) {
      stop();
      changed(t);
    }
    function changed(t) {
      term = t.slice(0, 80);
      seq++;
      paint();
      clearTimeout(timer);
      if (term.trim().length < 2) return recents();
      res.classList.add('old');
      timer = setTimeout(() => run(term.trim()), 300);
    }
    s.type = (ch) => set(ch === '\b' ? [...term].slice(0, -1).join('') : term + ch);

    function edit() {
      editing = true;
      input.value = term;
      box.replaceChildren(input);
      T.native.typing && T.native.typing(false);              // the field takes the letters itself
      input.focus();
      T.native.keyboard();
    }
    function stop() {
      if (!editing) return;
      editing = false;
      input.blur();
      paint();
      T.native.typing && T.native.typing(T.active() === s);
    }
    s.onkey = (k) => {
      if (!editing) return false;
      stop();
      return k === 'back';
    };
    input.addEventListener('input', () => changed(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (term.trim().length >= 2) history.add(term.trim());
      stop();
    });
    res._onenter = () => { if (found) history.add(found); };   // went to the results: worth remembering

    function show(...nodes) {
      const here = T.cur() && res.contains(T.cur());
      res.classList.remove('old');
      T.scrollTop({ page: body });
      body.replaceChildren(...nodes.filter(Boolean));
      res._mem = null;
      if (here) T.focus(body.querySelector('.f') || keys.querySelector('.f'));
    }
    function recents() {
      found = '';
      const list = history.get();
      show(list.length ? h('h2', null, T.t('Недавние')) : null,
        list.length ? h('div', 'list', list.map((t) => h('div', { class: 'item f row', onok: () => set(t),
          onhold: () => { history.del(t); recents(); T.toast(T.t('Удалено из истории')); } }, h('div', 'tx', h('div', 'a', t))))) : null,
        h('div', { class: 'msg', style: 'margin-top:24px;font-size:14px' }, T.t('Удерживайте OK на чём угодно — появится меню.')));
    }

    async function run(t) {
      const my = seq;
      try {
        const r = (await T.api('/v1/catalog/{sf}/search', { term: t, types: 'artists,songs,albums,playlists,stations', limit: 15 })).results || {};
        if (my !== seq) return;
        const of = (k) => (r[k] && r[k].data) || [];
        const songs = of('songs');
        const nodes = [
          T.shelf(T.t('Артисты'), of('artists'), { w: 92, round: true }),
          songs.length ? h('h2', null, T.t('Песни')) : null,
          songs.length ? h('div', 'list', songs.slice(0, 6).map((x, i) => songRow(x, i, (_, j) => T.playSongs(songs, j), { art: true, row: true, album: true }))) : null,
          T.shelf(T.t('Альбомы'), of('albums'), { w: 120 }),
          T.shelf(T.t('Плейлисты'), of('playlists'), { w: 120 }),
          T.shelf(T.t('Станции'), of('stations'), { w: 120 }),
        ].filter(Boolean);
        found = nodes.length ? t : '';
        show(...(nodes.length ? nodes : [h('div', 'msg', T.t('Ничего не нашлось'))]));
      } catch (e) {
        if (my !== seq) return;
        found = '';
        show(h('div', 'msg err', T.t('Поиск не удался: ') + T.plain(e && (e.errorCode || e.message))),
          h('div', { class: 'row', style: 'margin: 0 var(--gut)' }, h('div', { class: 'btn f', onok: () => changed(term) }, T.t('Повторить'))));
      }
    }
    s.ondrop = () => { clearTimeout(timer); seq++; };
    paint();
    recents();
    T.ready(s);
  };

  // ---------------------------------------------------------------- settings

  S.settings = function (s) {
    const item = (label, sub, run, val) => h('div', { class: 'item f row', onok: run },
      h('div', 'tx', h('div', 'a', label), sub ? h('div', 'b', sub) : null), val ? h('span', 'val', val) : null);
    // A choice kept for this profile: OK lists its values, the current one ticked.
    const opt = (pref, label, sub, values, done) => {
      const name = () => values.find((v) => v[0] === T.pref(pref))[1];
      const el = item(label, sub, () => T.menu(label, values.map(([v, text]) => ({ label: text, on: v === T.pref(pref), run: () => {
        T.setPref(pref, v);
        el.querySelector('.val').textContent = name();
        if (done) done();
      } }))), name());
      s.onshow = ((before) => () => { before && before(); el.querySelector('.val').textContent = name(); })(s.onshow);
      return el;
    };
    // Lyrics on or off is the player's own button; here it can be set before anything plays.
    const live = (label, sub, name, menu) => {
      const el = item(label, sub, () => T.menu(label, menu(() => { el.querySelector('.val').textContent = name(); })), name());
      s.onshow = ((before) => () => { before && before(); el.querySelector('.val').textContent = name(); })(s.onshow);
      return el;
    };
    const lyricsItem = live(T.t('Текст песни в плеере'), null, () => T.lyricsOn() ? T.t('Включён') : T.t('Выключен'),
      (done) => [false, true].map((v) => ({ label: v ? T.t('Включён') : T.t('Выключен'), on: T.lyricsOn() === v, run: () => { T.setLyrics(v); done(); } })));
    const sleepName = (m) => m === 'song' ? T.t('В конце песни') : m ? m + T.t(' мин') : T.t('Выключен');
    const sleepItem = live(T.t('Таймер сна'), T.t('Музыка встанет на паузу'),
      () => T.sleep.mode > 0 ? T.t('Осталось ') + Math.max(1, Math.ceil((T.sleep.at - Date.now()) / 60000)) + T.t(' мин') : sleepName(T.sleep.mode),
      (done) => [0, 15, 30, 45, 60, 'song'].map((m) => ({ label: sleepName(m), on: T.sleep.mode === m, run: () => { T.setSleep(m); done(); } })));
    const N = T.native;
    s.page.append(h('h1', null, T.t('Настройки')), h('div', 'list set',
      h('h2', null, T.t('Аккаунт')),
      // Back to "Who's listening?" (each Apple account in its own profile).
      N.switchAccount ? item(T.t('Сменить аккаунт'), T.t('Сейчас: ') + N.profileName(), () => N.switchAccount()) : null,
      item(T.t('Выйти из Apple ID'), null, () => T.menu(T.t('Выйти из Apple ID?'), [
        { label: T.t('Отмена'), run: () => {} },
        { label: T.t('Выйти'), run: () => T.mk().unauthorize().then(() => {
          T.left();
          if (N.accountGone) N.accountGone();                  // its card in "Who's listening?" goes too
          location.reload();
        }) }])),
      h('h2', null, T.t('Внешний вид')),
      opt('effects', T.t('Эффекты'), null, [['full', T.t('Полные')], ['lite', T.t('Упрощённые')]]),
      opt('lyrics', T.t('Размер текста песни'), null, [['s', T.t('Маленький')], ['m', T.t('Средний')], ['l', T.t('Большой')]]),
      opt('view', T.t('Плейлисты'), null, [['list', T.t('Список')], ['cards', T.t('Карточки')]], () => T.libraryView()),
      h('h2', null, T.t('Навигация')),
      opt('start', T.t('Первый экран'), T.t('Со следующего запуска'), [['home', T.t('Главная')], ['library', T.t('Медиатека')], ['browse', T.t('Обзор')], ['search', T.t('Поиск')]]),
      item(T.t('Режим сайта'), T.t('Сайт Apple Music, стрелками пульта. «Назад» вернёт сюда.'), () => T.site()),
      opt('pointer', T.t('Курсор в режиме сайта'), T.t('Если что-то на сайте не поддаётся стрелкам'), [['0', T.t('Выключен')], ['1', T.t('Включён')]]),
      h('h2', null, T.t('Плеер')),
      opt('quality', T.t('Качество звука'), T.t('Со следующей песни'), [['high', T.t('Высокое (256 кбит/с)')], ['std', T.t('Экономное (64 кбит/с)')]], () => T.applyQuality(T.mk())),
      opt('shuffle', T.t('Перемешивать'), T.t('Альбомы и плейлисты, включённые целиком'), [['0', T.t('Выключен')], ['1', T.t('Включён')]]),
      opt('repeat', T.t('Повтор'), T.t('С этим режимом приложение открывается'), [['none', T.t('Выключен')], ['all', T.t('Весь список')], ['one', T.t('Одна песня')]], () => T.applyRepeat(T.mk())),
      opt('autoplay', T.t('Автовоспроизведение'), T.t('Похожие песни, когда очередь закончится'), [['0', T.t('Выключен')], ['1', T.t('Включён')]], () => T.applyAutoplay(T.mk())),
      lyricsItem, sleepItem,
      opt('hide', T.t('Скрывать кнопки через'), null, ['5', '7', '15', '30'].map((v) => [v, v + T.t(' с')])),
      h('h2', null, T.t('Общие')),
      // Every language under its own name: the item can be found from any of them, and each is one step away.
      item(T.t('Язык'), T.LANGS.map((l) => l[1]).join(' · '), () => T.menu(T.t('Язык'), T.LANGS.map(([id, name]) => (
        { label: name, on: id === T.lang, run: () => { if (id !== T.lang) T.setLang(id); } })))),
      item(T.t('Обновить данные'), T.t('Сбросить кэш подборок и медиатеки'), () => { T.forget(''); T.toast(T.t('Кэш сброшен')); })),
      h('div', { class: 'msg', style: 'margin-top:30px;font-size:13px' },
        T.t('Регион: ') + T.sf().toUpperCase() + T.t(' · Apple Music в браузере, интерфейс для пульта.')));
    T.ready(s);
  };

  // ---------------------------------------------------------------- detail pages

  // The same first requests the album/playlist pages make (same keys → served from the cache).
  T.prefetch = function (x) {
    const quiet = (p) => p.catch(() => {});
    if (x.type === 'albums' && /^\d+$/.test(x.id)) {
      quiet(T.api('/v1/catalog/{sf}/albums/' + x.id, { include: 'artists' }));
      quiet(T.api('/v1/catalog/{sf}/albums/' + x.id + '/tracks', { limit: 100, extend: 'popularity' }));
    } else if (x.type === 'playlists' || x.type === 'library-playlists') {
      const lib = /^p\./.test(x.id);
      const base = lib ? '/v1/me/library/playlists/' + x.id : '/v1/catalog/{sf}/playlists/' + x.id;
      quiet(T.api(base, {}));
      quiet(T.api(base + '/tracks', { limit: 100, include: lib ? 'catalog' : undefined }));
    }
  };

  function detailFrame(s, x, by, onBy) {
    s.el.classList.add('detail');
    const a = attrs(x);
    const side = h('div', 'side',
      h('div', { class: 'cover', style: 'background:' + T.color(a.artwork) }, T.cover(x, 190)),
      h('div', 'nm', T.title(x)), by ? h('div', 'by', by) : null, h('div', 'meta'), h('div', 'nt', T.plain(T.notes(a))));
    s.el.insertBefore(side, s.page);
    return side;
  }

  function actions(x, tracks) {
    return h('div', 'btns row',
      h('div', { class: 'btn red f', onok: () => T.play(x) }, T.icon('play'), T.t('Слушать')),
      h('div', { class: 'btn f', onok: () => T.play(x, { shuffle: true }) }, T.icon('shuffle'), T.t('Перемешать')),
      /^(albums|playlists)$/.test(x.type) ? h('div', { class: 'btn f', onok: () => T.addToLibrary(x) }, T.icon('plus')) : null,
      h('div', { class: 'btn f', onok: () => T.itemMenu(x) }, T.icon('more')));
  }

  // Local change: the action buttons plus a sort button (original order, by title, by artist) over the track
  // list. Sorted, a row plays the list as shown (playSongs); in the original order, as before (playOrig).
  // more: tracks still on their way, a promise; its add(list) calls put them at the end. Sorting waits for it.
  function sortable(s, x, tracks, rowOf, playOrig, more) {
    const labels = [T.t('По порядку'), T.t('По названию'), T.t('По исполнителю')];
    const key = [null, (t) => attrs(t).name || '', (t) => (attrs(t).artistName || '') + ' - ' + (attrs(t).name || '')];
    let mode = 0, ready = null;
    const marks = markNow(s);
    const list = h('div', 'list');
    const render = () => {
      const k = key[mode];
      const arr = k ? tracks.slice().sort((a, b) => k(a).localeCompare(k(b), undefined, { sensitivity: 'base', numeric: true })) : tracks;
      // Local change: in parts, each in its own box: a new order simply leaves the old box behind.
      const box = h('div');
      const play = k ? (_, j) => T.playSongs(arr, j) : playOrig;
      ready = new Promise((r) => { box._built = r; });
      list.replaceChildren(box);
      T.parts(box, arr.slice(), (t, i) => rowOf(t, i, play), 16);
      ready.then(() => marks());
      marks();
    };
    const label = h('span', null, labels[0]);
    let waiting = false;
    const sort = () => { mode = (mode + 1) % 3; label.textContent = labels[mode]; render(); };
    const bSort = h('div', { class: 'btn f', onok: async () => {
      if (waiting) return;
      if (more) {
        waiting = true;
        T.busy(true, bSort);
        await more;
        T.busy(false, bSort);
        waiting = false;
        if (!s.el.isConnected) return;
      }
      sort();
      if (T.cur() === bSort || !T.cur() || !T.cur().isConnected) T.focus(bSort);
    } }, label);
    const acts = actions(x);
    acts.append(bSort);
    render();
    const nodes = [acts, list];
    nodes.add = async (fresh) => {                            // only ever in the original order: sorting waits
      await ready;
      const at = tracks.length;
      tracks.push(...fresh);
      list.append(...fresh.map((t, i) => rowOf(t, at + i, playOrig)));
    };
    nodes.marked = marks;
    return nodes;
  }

  // Album: catalog id (numeric) or library (l.…, resolved to the catalog when it has one).
  S.album = function (s, p) {
    let x = p.item;
    const side = detailFrame(s, x, attrs(x).artistName);
    load(s, async () => {
      if (/^l\./.test(x.id)) {
        const lib = (await T.api('/v1/me/library/albums/' + x.id, { include: 'catalog,tracks' })).data[0];
        const c = rel(lib, 'catalog')[0];
        if (c) x = c;
        else return sortable(s, lib, rel(lib, 'tracks'), (t, i, play) => songRow(t, i, play, { num: true, sub: false, row: true }),
          (_, j) => T.play(lib, { startWith: j }));
      }
      const [al, tr] = await Promise.all([
        T.api('/v1/catalog/{sf}/albums/' + x.id, { include: 'artists' }),
        T.api('/v1/catalog/{sf}/albums/' + x.id + '/tracks', { limit: 100, extend: 'popularity' }),
      ]);
      const album = al.data[0], a = attrs(album);
      const tracks = (tr.data || []).filter((t) => t.type === 'songs');
      side.querySelector('.meta').textContent = [String(a.releaseDate || '').slice(0, 4), (a.genreNames || [])[0], tracks.length + T.t(' песен')]
        .filter(Boolean).join(' · ');
      side.querySelector('.nt').textContent = T.plain(T.notes(a));
      const artist = rel(album, 'artists')[0];
      if (artist) {
        const by = side.querySelector('.by');
        if (by) by.textContent = a.artistName;
      }
      // Popular dots: top quarter of this album by Apple's popularity, at most 5, above the median.
      const pops = tracks.map((t) => attrs(t).popularity).filter((v) => v != null).sort((m, n) => n - m);
      const cut = pops.length >= 4 ? Math.max(pops[Math.min(4, Math.floor(pops.length / 4))], pops[Math.floor(pops.length / 2)] + 1e-9) : Infinity;
      const out = sortable(s, album, tracks, (t, i, play) => songRow(t, i, play,
        { num: true, sub: attrs(t).artistName !== a.artistName, row: true, pop: attrs(t).popularity >= cut }),
        (_, j) => T.play(album, { startWith: j }));
      if (artist) out.push(h('div', { class: 'btns row', style: 'margin-top:14px' },
        h('div', { class: 'btn f', onok: () => T.open('artist', { item: artist }) }, T.t('Об артисте: ') + a.artistName)));
      return out;
    });
  };

  S.playlist = function (s, p) {
    const x = p.item;
    const side = detailFrame(s, x, attrs(x).curatorName || (rel(x, 'catalog')[0] && attrs(rel(x, 'catalog')[0]).curatorName));
    load(s, async () => {
      const lib = /^p\./.test(x.id);
      const base = lib ? '/v1/me/library/playlists/' + x.id : '/v1/catalog/{sf}/playlists/' + x.id;
      // Local change: the playlist and its first 100 tracks together, then the page shows; the rest (up to
      // 500 in all, as before) joins the end of the list as it arrives.
      const [plr, firstPage] = await Promise.all([T.api(base, {}),
        T.api(base + '/tracks', { limit: 100, include: lib ? 'catalog' : undefined })]);
      const pl = plr.data[0], a = attrs(pl);
      const tracks = (firstPage.data || []).filter(notVideo);
      const count = () => { side.querySelector('.meta').textContent = tracks.length + T.t(' песен'); };
      if (T.notes(a)) side.querySelector('.nt').textContent = T.plain(T.notes(a));
      let nodes = null;
      const rest = async () => {
        await new Promise((r) => setTimeout(r, 300));          // the page itself first
        let next = firstPage.next, guard = 1;
        try {
          while (next && guard++ < 5 && s.el.isConnected) {
            const r = await T.api(next, {});
            await nodes.add((r.data || []).filter(notVideo));
            next = r.next;
          }
        } catch (e) {
          console.log('amtv playlist rest', e);
          T.toast(T.t('Не удалось загрузить. ') + T.plain(e && (e.errorCode || e.message) || ''));
        }
        count();
        nodes.marked();
      };
      const more = firstPage.next ? rest() : null;
      nodes = sortable(s, pl, tracks, (t, i, play) => songRow(t, i, play, { art: true, row: true, album: true }),
        (_, j) => T.play(pl, { startWith: j }), more);
      if (!more) count();
      return nodes;
    });
  };

  S.artist = function (s, p) {
    let x = p.item;
    load(s, async () => {
      if (/^r\./.test(x.id)) {
        const lib = (await T.api('/v1/me/library/artists/' + x.id, { include: 'catalog' })).data[0];
        x = rel(lib, 'catalog')[0] || x;
      }
      const r = (await T.api('/v1/catalog/{sf}/artists/' + x.id, {
        views: 'top-songs,latest-release,full-albums,singles,featured-playlists,similar-artists',
        extend: 'editorialArtwork,artistBio,bornOrFormed,origin',
      })).data[0];
      const a = attrs(r), v = r.views || {};
      const view = (k) => (v[k] && v[k].data) || [];
      const ea = a.editorialArtwork || {};
      const heroArt = ea.superHeroWide || ea.storeFlowcase || a.artwork;
      const facts = [a.origin, a.bornOrFormed, (a.genreNames || [])[0]].filter(Boolean).join(' · ');
      const top = view('top-songs'), heroPx = T.px(innerWidth / T.u, 3840);
      return [
        h('div', 'hero', T.img(T.art(heroArt, heroPx, Math.round(heroPx * 230 * T.u / innerWidth))), h('div', 'sh'),
          h('div', 'tx', h('div', 'nm', a.name), facts ? h('div', 'fx', facts) : null)),
        a.artistBio || T.notes(a) ? h('div', 'bio', T.plain(a.artistBio || T.notes(a))) : null,
        top.length ? h('div', { class: 'btns row', style: 'margin: 0 var(--gut) 8px' },
          h('div', { class: 'btn red f', onok: () => T.playSongs(top, 0) }, T.icon('play'), T.t('Популярное')),
          h('div', { class: 'btn f', onok: () => { T.mk().shuffleMode = 1; T.playSongs(top.slice().sort(() => Math.random() - 0.5), 0); } }, T.icon('shuffle'), T.t('Перемешать'))) : null,
        songShelf(T.t('Популярные песни'), top),
        T.shelf(T.t('Последний релиз'), view('latest-release'), { w: 160 }),
        T.shelf(T.t('Альбомы'), view('full-albums')),
        T.shelf(T.t('Синглы и EP'), view('singles')),
        T.shelf(T.t('Плейлисты'), view('featured-playlists')),
        T.shelf(T.t('Похожие артисты'), view('similar-artists'), { w: 110, round: true }),
      ];
    });
  };
})();
