(() => {
el('style', {textContent:`
.tr.o{height:60px}
.tr .c{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.c.drag{opacity:.8;z-index:9;outline:2px solid var(--ac);cursor:grabbing}
.tr.drop{outline:1px dashed var(--ac)}
@media(min-width:801px){#ruler+.tr{margin-top:22px}}
@media(max-width:800px){.tr.o{order:3;height:48px}.tr.t{order:4}.tr.o.under{order:1}}`}, document.head);

const lane = c => c.lane || 0;
const end = c => c.start + len(c);
const free = (list, c, n) => !list.some(o => o !== c && lane(o) === n &&
  c.start < end(o) - .01 && end(c) > o.start + .01);

// Clips stay where you drop them. Overlapping main clips push each other right.
lay = function () {
  for (const c of P.v) if (!c.lane && !c.placed) {
    c.start = Math.max(0, ...P.v.filter(o => o.placed && !o.lane).map(end));
    c.placed = true;
  }
  P.v.sort((a, b) => !!a.lane - !!b.lane || a.start - b.start);
  let s = 0;
  for (const c of P.v) if (!c.lane) { c.start = Math.max(c.start, s); s = end(c); }
  for (const c of P.a) if (!c.placed) {
    c.start = Math.max(0, ...P.a.filter(o => o.placed && !lane(o)).map(end));
    c.placed = true;
  }
  const groups = [[P.v.filter(c => c.lane > 0), 1, 1], [P.v.filter(c => c.lane < 0), 1, -1], [P.a, 0, 1]];
  for (const [list, first, sign] of groups) {
    const done = [];
    for (const c of list) {
      let n = Math.max(first, sign * lane(c));
      while (!free(done, c, sign * n)) n++;
      c.lane = sign * n;
      done.push(c);
    }
    const used = [...new Set(done.map(c => sign * lane(c)))].sort((a, b) => a - b);
    done.forEach(c => c.lane = sign * (used.indexOf(sign * lane(c)) + first));
  }
};

// Each layer needs its own player, so one file can appear on two layers at once
const clones = new Set();
const hook = e => {
  if (!ac || e.node) return;
  e.node = ac.createMediaElementSource(e);
  e.node.connect(ac.destination);
  e.node.connect(out);
};
const player = c => {
  const m = media[c.m];
  if (!c.lane || m.type === 'image') return m.el;
  m.lanes ||= {};
  if (!m.lanes[c.lane]) {
    const e = m.lanes[c.lane] = el(m.type, {src:m.el.src, preload:'auto'});
    clones.add(e);
    hook(e);
  }
  return m.lanes[c.lane];
};
const baseAudio = audio;
audio = function () { baseAudio(); clones.forEach(hook); };

const active = k => P[k].filter(c => T >= c.start && T < end(c))
  .sort((a, b) => (a.lane || -1e9) - (b.lane || -1e9));

sync = function () {
  const live = new Set();
  for (const k of ['v', 'a']) for (const c of active(k)) {
    if (media[c.m].type === 'image') continue;
    const e = player(c), want = c.in + (T - c.start) * c.speed;
    live.add(e);
    e.playbackRate = c.speed;
    e.volume = muted || TF[k].mute ? 0 : c.vol;
    if (Math.abs(e.currentTime - want) > (playing ? .3 : .05) && !e.seeking) e.currentTime = want;
    if (playing && e.paused) e.play().catch(() => {});
  }
  for (const e of [...media.map(m => m.el), ...clones])
    if (e.pause && (!playing || !live.has(e))) e.pause();
};

function paint(c) {
  const e = player(c), w = e.videoWidth || e.width, h = e.videoHeight || e.height;
  if (!w) return;
  const p = T - c.start, side = c.rot % 180;
  const k = Math.min(cv.width / (side ? h : w), cv.height / (side ? w : h));
  const z = c.zoom * (c.kb ? 1 + .15 * p / len(c) : 1);
  const x = window.effectFor?.(c, p) || {};
  x.before?.();
  g.save();
  x.clip?.();
  g.translate(cv.width / 2 + (c.x || 0), cv.height / 2 + (c.y || 0));
  g.rotate(c.rot * Math.PI / 180);
  g.translate(x.dx || 0, x.dy || 0);
  g.rotate(x.rot || 0);
  g.scale(c.flip * z * (x.scale || 1) * (x.sx ?? 1) * (x.mirror ? -1 : 1), z * (x.scale || 1) * (x.sy ?? 1));
  g.filter = (c.fx === 'None' ? '' : FX[c.fx] + ' ') + (x.filter || '') +
    `brightness(${c.bri}) contrast(${c.con}) saturate(${c.sat})`;
  if (c.fade.includes('in')) g.globalAlpha = Math.min(1, p);
  if (c.fade.includes('out')) g.globalAlpha = Math.min(g.globalAlpha, len(c) - p);
  g.globalAlpha *= x.alpha ?? 1;
  g.drawImage(e, -w * k / 2, -h * k / 2, w * k, h * k);
  g.restore();
  x.after?.();
}

draw = function () {
  const W = cv.width, H = cv.height;
  g.filter = 'none'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const shown = TF.v.hide ? [] : active('v');
  shown.forEach(paint);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (!TF.t.hide) for (const t of active('t')) window.paintText(t);
  if (shown.some(c => c.id === sel) && !playing && !rec) {
    g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 4; g.strokeRect(4, 4, W - 8, H - 8);
    for (const x of [0, W - 32]) for (const y of [0, H - 32]) g.fillRect(x, y, 32, 32);
  }
  if (!total()) {
    g.fillStyle = '#777'; g.font = '40px system-ui';
    g.fillText('Import media to start editing', W / 2, H / 2, W * .9);
  }
};

// Dragging on the preview moves the selected layer, or else the top one
const basePreview = cv.onpointerdown;
cv.onpointerdown = e => {
  const shown = active('v'), top = shown.find(c => c.id === sel) || shown.at(-1);
  if (!top) return;
  const order = [...P.v], n = hist.length;
  P.v.sort((a, b) => (b === top) - (a === top));
  basePreview(e);
  if (hist.length > n) hist[hist.length - 1] = JSON.stringify({...P, v:order});
  P.v = order;
};

// Left trim on a free clip also moves its start
function trimClip(e, k, c, side) {
  const {start, in:from} = c;
  trim(e, k, c, side);
  if (side || TF[k].lock || k === 't') return;
  const move = () => { c.start = Math.max(0, start + (c.in - from) / c.speed); ui(); };
  const up = () => {
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', up);
  };
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
}

function drop(k, c, start, row, above, below) {
  save();
  if (k === 't') c.start = start;
  else if (k === 'a') {
    c.start = start;
    if (below) c.lane = 1 + Math.max(0, ...P.a.map(lane));
    else if (row?.dataset.k === 'a') c.lane = +row.dataset.lane;
  } else {
    const to = above ? 1 + Math.max(0, ...P.v.map(lane))
      : below ? Math.min(0, ...P.v.map(lane)) - 1
      : row?.dataset.k === 'v' ? +row.dataset.lane : lane(c);
    P.v.splice(P.v.indexOf(c), 1);
    c.lane = to;
    c.start = start;
    c.placed = true;
    if (!to) {
      const mid = o => o.start + len(o) / 2;
      const others = P.v.filter(o => !o.lane);
      for (const o of others)
        if (mid(o) <= mid(c) && end(o) > c.start) c.start = end(o);
      for (const o of others)
        if (mid(o) > mid(c) && o.start <= c.start) o.start = c.start + .001;
    }
    P.v.push(c);
  }
  lay();
}

function grab(e, d, k, c) {
  if (e.button || e.target.closest('.h')) return;
  const x = e.clientX, y = e.clientY, touch = e.pointerType === 'touch';
  const locked = TF[k].lock;
  let ready = !touch, moved = false, start = c.start, row, above, below;
  const hold = setTimeout(() => { ready = true; if (!locked) d.classList.add('drag'); }, 300);
  const noScroll = v => ready && !locked && v.preventDefault();
  const move = v => {
    const dx = v.clientX - x, dy = v.clientY - y;
    if (!ready || locked || (!moved && Math.hypot(dx, dy) < 5)) return;
    moved = true;
    d.classList.add('drag');
    d.style.transform = `translate(${dx}px,${dy}px)`;
    start = Math.max(0, c.start + dx / pps);
    const points = [0, T, ...Object.values(P).flat().filter(o => o !== c).flatMap(o => [o.start, end(o)])];
    // window.snapGap is set by the magnet button: 0 turns snapping off
    const gap = window.snapGap ?? 8;
    for (const p of points) {
      if (Math.abs(p - start) * pps < gap) { start = p; break; }
      if (Math.abs(p - start - len(c)) * pps < gap) { start = Math.max(0, p - len(c)); break; }
    }
    const rows = [...document.querySelectorAll('#in .tr')];
    const rects = rows.map(r => r.getBoundingClientRect());
    const same = rects.filter((r, i) => rows[i].dataset.k === k);
    above = v.clientY < Math.min(...same.map(r => r.top));
    below = v.clientY > Math.max(...same.map(r => r.bottom));
    row = rows.find((r, i) => v.clientY >= rects[i].top && v.clientY <= rects[i].bottom);
    rows.forEach(r => r.classList.toggle('drop', r === row));
  };
  const up = v => {
    clearTimeout(hold);
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', up);
    removeEventListener('touchmove', noScroll);
    if (moved && v.type === 'pointerup') drop(k, c, start, row, above, below);
    else if (v.type === 'pointerup') sel = c.id;
    else if (!moved) return d.classList.remove('drag');
    ui();
  };
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  addEventListener('touchmove', noScroll, {passive:false});
}

function renderTracks() {
  const tl = $('in'), o = off();
  const side = [...tl.querySelectorAll('.side')], addAudio = tl.querySelector('#addaudio');
  const headers = {};
  tl.querySelectorAll('.tr').forEach(r => {
    const h = r.querySelector('.th');
    if (h) headers[r.classList[1]] = h;
    r.remove();
  });
  const head = $('head');
  const row = (k, n, cls, list) => {
    const r = el('div', {className:'tr ' + cls});
    tl.insertBefore(r, head);
    r.dataset.k = k;
    r.dataset.lane = n;
    r.append(headers[k].cloneNode(true));
    r.firstChild.querySelectorAll('button').forEach((b, i) =>
      b.onclick = () => headers[k].children[i].click());
    for (const c of list) {
      const d = el('div', {className:`c ${k}` + (c.id === sel ? ' on' : ''),
        textContent:c.text ?? c.name + '   ' + fmt(len(c)) + (c.fx && c.fx !== 'None' ? '   ' + c.fx : '')}, r);
      d.style.left = o + c.start * pps + 'px';
      d.style.width = len(c) * pps + 'px';
      if (k !== 't') d.style.backgroundImage = `url(${media[c.m].thumb})`;
      d.onpointerdown = e => grab(e, d, k, c);
      if (c.id === sel) {
        d.style.padding = '3px 17px';
        for (const s of [0, 1]) el('div', {className:'h', textContent:s ? '›' : '‹',
          style:s ? 'right:0' : 'left:0', onpointerdown:e => trimClip(e, k, c, s)}, d);
      }
    }
    return r;
  };
  const lanes = list => [...new Set(list.map(lane))].sort((a, b) => a - b);

  if (P.t.length) row('t', 0, 't', P.t);
  for (const n of lanes(P.v.filter(c => c.lane > 0)).reverse())
    row('v', n, 'o', P.v.filter(c => c.lane === n));
  row('v', 0, 'v', P.v.filter(c => !c.lane)).append(...side);
  for (const n of lanes(P.v.filter(c => c.lane < 0)).reverse())
    row('v', n, 'o under', P.v.filter(c => c.lane === n));
  for (const n of lanes(P.a)) row('a', n, 'a', P.a.filter(c => lane(c) === n));
  if (addAudio) (tl.querySelector('.tr.a') || row('a', 0, 'a', [])).append(addAudio);
}

// Move left and right swap a clip with its neighbour on the same track
const shift = dir => {
  const f = find();
  if (!f || TF[f.k].lock) return;
  const row = P[f.k].filter(o => lane(o) === lane(f.c)).sort((a, b) => a.start - b.start);
  const c = f.c, n = row[row.indexOf(c) + dir];
  if (!n) return;
  edit(() => {
    const [a, b] = dir < 0 ? [c, n] : [n, c];
    a.start = b.start;
    b.start = a.start + len(a);
  });
};
TOOLS['Move left'] = () => shift(-1);
TOOLS['Move right'] = () => shift(1);

const baseUi = ui;
ui = function () { baseUi(); renderTracks(); };
lay();
ui();
})();