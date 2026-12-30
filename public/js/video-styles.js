(() => {
Object.assign(FX, {Golden:'sepia(.45) saturate(1.7) brightness(1.05)', Dreamy:'brightness(1.12) saturate(1.3) blur(1px)'});
const GRADES = {
  Cinematic:'contrast(1.25) saturate(.85) sepia(.2)', 'Teal & orange':'sepia(.4) saturate(1.8) hue-rotate(-12deg) contrast(1.1)',
  Vintage:'sepia(.55) contrast(.9) brightness(1.05)', Retro:'sepia(.35) hue-rotate(-20deg) saturate(1.4)',
  Bright:'brightness(1.25) saturate(1.1)', Moody:'brightness(.75) contrast(1.3) saturate(.8)',
  Crisp:'contrast(1.35) saturate(1.2)', Pastel:'saturate(.7) brightness(1.2) contrast(.85)',
  Sunset:'sepia(.4) saturate(2) hue-rotate(-25deg)', Arctic:'hue-rotate(30deg) saturate(.8) brightness(1.15)',
  Emerald:'sepia(.5) hue-rotate(70deg) saturate(1.4)', Rose:'sepia(.5) hue-rotate(-50deg) saturate(1.6)',
  Lavender:'sepia(.5) hue-rotate(220deg) saturate(1.1)', Chrome:'saturate(1.5) contrast(1.2) brightness(1.05)',
  Matte:'contrast(.75) saturate(.9) brightness(1.05)', Silver:'grayscale(1) brightness(1.15) contrast(1.1)',
  Candy:'saturate(2.4) brightness(1.05)', Night:'brightness(.6) hue-rotate(25deg) saturate(.7)'
};
Object.assign(FX, GRADES);
const FILTERS = ['None','Black & white','Sepia','Warm','Cool','Vivid','Faded','Noir','Golden','Dreamy', ...Object.keys(GRADES)];
const EFFECTS = ['None','Blur','Negative','Zoom pulse','Shake','Spin','Flash','Vignette','Mirror'];

const effect = (c, p, X = g, V = cv) => ({
  Blur:{filter:'blur(8px) '},
  Negative:{filter:'invert(1) '},
  'Zoom pulse':{scale:1 + .08 * Math.abs(Math.sin(p * 5))},
  Shake:{dx:V.width * .02 * Math.sin(p * 45), scale:1.06},
  Spin:{rot:p < 1 ? (1 - p) * Math.PI * 2 : 0},
  Flash:{filter:`brightness(${1 + 2 * Math.max(0, 1 - (p % 1) * 5)}) `},
  Mirror:{mirror:true},
  Vignette:{after() {
    const W = V.width, H = V.height, r = Math.hypot(W, H) / 2;
    const v = X.createRadialGradient(W / 2, H / 2, r * .45, W / 2, H / 2, r);
    v.addColorStop(0, '#0000'); v.addColorStop(1, '#000d');
    X.fillStyle = v; X.fillRect(0, 0, W, H);
  }}
})[c.effect];

const TRANSITIONS = ['None','Fade','Fade out','Slide left','Slide up','Zoom in','Zoom out','Spin','Blur','Flash','Wipe','Circle','Bounce','Pop','Swing'];
const snap = document.createElement('canvas');
let snapEnd = -1;
const bounce = q => {
  const [o, k] = q < .364 ? [0, 0] : q < .727 ? [.545, .75] : q < .909 ? [.818, .9375] : [.955, .984];
  return 7.5625 * (q - o) ** 2 + k;
};
const transition = (c, p, X = g, V = cv) => {
  const q = Math.min(1, p / .6), r = 1 - q;
  if (c.trans === 'Fade out') return {alpha:Math.min(1, (len(c) - p) / .6)};
  if (q >= 1) return {};
  const W = V.width, H = V.height;
  return {
    Bounce:{dy:-H * (1 - bounce(q))},
    Pop:{scale:Math.max(.01, 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2)},
    Swing:{rot:.5 * Math.sin(q * 9) * r},
    Fade:{alpha:q},
    'Slide left':{dx:W * r * r},
    'Slide up':{dy:H * r * r},
    'Zoom in':{scale:.3 + .7 * q, alpha:q},
    'Zoom out':{scale:1 + r, alpha:q},
    Spin:{rot:r * Math.PI, scale:q, alpha:q},
    Blur:{filter:`blur(${30 * r}px) `, alpha:q},
    Flash:{filter:`brightness(${1 + 6 * r}) `},
    Wipe:{clip() { X.beginPath(); X.rect(0, 0, W * q, H); X.clip(); }},
    Circle:{clip() { X.beginPath(); X.arc(W / 2, H / 2, q * Math.hypot(W, H) / 2, 0, 7); X.clip(); }}
  }[c.trans] || {};
};

const tmp = document.createElement('canvas');
const rnd = i => (Math.sin(i * 91.7) * 43758.5) % 1 * .5 + .5;
const copy = V => { tmp.width = V.width; tmp.height = V.height; tmp.getContext('2d').drawImage(V, 0, 0); return tmp; };
// draws over the finished frame; k scales sizes so tiles match the full video
const over = fn => (p, X, V) => ({after() { X.save(); fn(X, V, p, V.width, V.height, V.width / 100); X.restore(); }});
const dots = (count, colour, speed, size, sway = 0, tall = 1) => over((X, V, p, W, H, k) => {
  X.fillStyle = colour;
  for (let i = 0; i < count; i++) {
    const y = ((rnd(i + 3) + p * speed * (.6 + rnd(i))) % 1 + 1) % 1;
    X.beginPath();
    X.ellipse(rnd(i) * W + Math.sin(p * 2 + i) * sway * k, y * H, size * k * (.4 + rnd(i + 7)), size * k * tall * (.4 + rnd(i + 7)), 0, 0, 7);
    X.fill();
  }
});
const tint = (colour, mode) => over((X, V, p, W, H) => {
  X.globalCompositeOperation = mode; X.fillStyle = colour; X.fillRect(0, 0, W, H);
});
const ghost = (dx, alpha, mode, filter) => over((X, V, p, W) => {
  const img = copy(V);
  X.globalAlpha = alpha; X.globalCompositeOperation = mode; X.filter = filter || 'none';
  X.drawImage(img, dx(p) * W, 0);
  X.drawImage(img, -dx(p) * W, 0);
});
const slices = amount => over((X, V, p, W, H) => {
  const img = copy(V), step = Math.floor(p * 12);
  for (let i = 0; i < 6; i++) {
    const y = rnd(i + step) * H, h = H * .06;
    X.drawImage(img, 0, y, W, h, (rnd(i * 3 + step) - .5) * W * amount, y, W, h);
  }
});
const pixels = size => over((X, V, p, W, H) => {
  const n = Math.max(8, size(p)), img = document.createElement('canvas');
  img.width = n; img.height = Math.max(1, n * H / W | 0);
  img.getContext('2d').drawImage(V, 0, 0, img.width, img.height);
  X.imageSmoothingEnabled = false; X.drawImage(img, 0, 0, W, H);
});

const MORE_EFFECTS = {
  Glow:ghost(() => 0, .6, 'screen', 'blur(6px) brightness(1.2)'),
  'RGB split':ghost(p => .025 + .01 * Math.sin(p * 9), .4, 'lighter'),
  'Double vision':ghost(p => .08 * Math.sin(p * 3), .35, 'source-over'),
  Glitch:slices(.3),
  Pixelate:pixels(() => 36),
  Snow:dots(60, '#fffd', .25, .8, 3),
  Rain:dots(70, '#cde8', 1.6, .2, 0, 12),
  Bokeh:dots(14, '#ffd27a55', .08, 6, 6),
  Sparkles:dots(30, '#fff', .05, .6, 8),
  Embers:dots(35, '#ff8a2bcc', -.3, .6, 5),
  Confetti:over((X, V, p, W, H, k) => {
    for (let i = 0; i < 40; i++) {
      X.fillStyle = `hsl(${i * 47} 90% 60%)`;
      X.fillRect(rnd(i) * W + Math.sin(p * 3 + i) * 3 * k, (rnd(i + 5) + p * .35) % 1 * H, 2 * k, 3 * k);
    }
  }),
  Scanlines:over((X, V, p, W, H, k) => { X.fillStyle = '#0006'; for (let y = 0; y < H; y += 3 * k) X.fillRect(0, y, W, k); }),
  VHS:over((X, V, p, W, H, k) => {
    X.fillStyle = '#fff2'; X.fillRect(0, p * .6 % 1 * H, W, 6 * k);
    X.fillStyle = '#0003'; for (let y = 0; y < H; y += 4 * k) X.fillRect(0, y, W, k);
  }),
  'Film grain':over((X, V, p, W, H, k) => {
    const step = Math.floor(p * 24);
    for (let i = 0; i < 300; i++) {
      X.fillStyle = i % 2 ? '#fff5' : '#0007';
      X.fillRect(rnd(i + step) * W, rnd(i * 2 + step) * H, k * .7, k * .7);
    }
  }),
  'Light leak':over((X, V, p, W, H) => {
    const x = (Math.sin(p * 1.5) + 1) / 2 * W, g2 = X.createRadialGradient(x, 0, 0, x, 0, W * .8);
    g2.addColorStop(0, '#ff7a18cc'); g2.addColorStop(1, '#ff004000');
    X.globalCompositeOperation = 'screen'; X.fillStyle = g2; X.fillRect(0, 0, W, H);
  }),
  Cinema:over((X, V, p, W, H) => { X.fillStyle = '#000'; X.fillRect(0, 0, W, H * .12); X.fillRect(0, H * .88, W, H * .12); }),
  'Neon wash':over((X, V, p, W, H) => {
    X.globalCompositeOperation = 'overlay'; X.fillStyle = `hsl(${p * 120} 100% 50%)`; X.fillRect(0, 0, W, H);
  }),
  'Disco':tint('#f0f8', 'color'),
  Strobe:p => ({filter:p * 8 % 2 < 1 ? 'brightness(1.8) ' : 'brightness(.6) '}),
  'Hue cycle':p => ({filter:`hue-rotate(${p * 180}deg) `}),
  Heartbeat:p => ({scale:1 + .15 * Math.max(0, Math.sin(p * 7)) ** 8}),
  Earthquake:p => ({dx:6 * Math.sin(p * 57), dy:5 * Math.cos(p * 71), scale:1.08}),
  Sway:p => ({rot:.08 * Math.sin(p * 2.5), scale:1.18}),
  Breathe:p => ({scale:1.1 + .08 * Math.sin(p * 2)}),
  'Focus pull':p => ({filter:`blur(${3 + 3 * Math.sin(p * 2.5)}px) `})
};

const shape = (X, V, pts) => () => {
  X.beginPath();
  pts.forEach(([x, y], i) => X[i ? 'lineTo' : 'moveTo'](x * V.width, y * V.height));
  X.clip();
};
const rects = (X, V, list) => () => {
  X.beginPath();
  for (const [x, y, w, h] of list) X.rect(x * V.width, y * V.height, w * V.width + 1, h * V.height + 1);
  X.clip();
};
const range = n => [...Array(n).keys()];
const star = r => range(10).map(i => {
  const a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r * .45 : r;
  return [.5 + d * Math.cos(a), .5 + d * Math.sin(a)];
});
const MORE_TRANSITIONS = {
  'Slide right':(q, r, X, V) => ({dx:-V.width * r * r}),
  'Slide down':(q, r, X, V) => ({dy:-V.height * r * r}),
  'Whip pan':(q, r, X, V) => ({dx:V.width * r ** 3, filter:`blur(${8 * r}px) `}),
  Roll:(q, r, X, V) => ({dx:-V.width * r, rot:-r * 6}),
  Flip:q => ({sx:Math.max(.01, q)}),
  'Flip up':q => ({sy:Math.max(.01, q)}),
  Stretch:(q, r) => ({sx:1 + 3 * r, alpha:q}),
  Squeeze:(q, r) => ({sy:1 + 3 * r, alpha:q}),
  'Zoom blur':(q, r) => ({scale:1 + 2 * r, filter:`blur(${10 * r}px) `}),
  Twist:(q, r) => ({rot:-r * 2, scale:1 + r, alpha:q}),
  'Dip to black':q => ({filter:`brightness(${q}) `}),
  Burn:(q, r) => ({filter:`sepia(${r}) brightness(${1 + 3 * r}) saturate(${1 + 3 * r}) `, alpha:q}),
  'Colour shift':(q, r) => ({filter:`hue-rotate(${r * 360}deg) `, alpha:q}),
  Glitch:(q, r, X, V) => ({...slices(r)(q, X, V), dx:V.width * .1 * r * Math.sin(q * 40)}),
  Pixel:(q, r, X, V) => pixels(() => 8 + 130 * q * q)(q, X, V),
  Shake:(q, r, X, V) => ({dx:V.width * .12 * r * Math.sin(q * 35), scale:1 + r * .2}),
  Diamond:(q, r, X, V) => ({clip:shape(X, V, [[.5, .5 - q], [.5 + q, .5], [.5, .5 + q], [.5 - q, .5]])}),
  Star:(q, r, X, V) => ({clip:shape(X, V, star(q * 1.7))}),
  Diagonal:(q, r, X, V) => ({clip:shape(X, V, [[0, 0], [q * 2, 0], [0, q * 2]])}),
  Clock:(q, r, X, V) => ({clip() {
    X.beginPath(); X.moveTo(V.width / 2, V.height / 2);
    X.arc(V.width / 2, V.height / 2, V.width + V.height, -Math.PI / 2, -Math.PI / 2 + q * Math.PI * 2);
    X.clip();
  }}),
  Doors:(q, r, X, V) => ({clip:rects(X, V, [[0, 0, q / 2, 1], [1 - q / 2, 0, q / 2, 1]])}),
  Split:(q, r, X, V) => ({clip:rects(X, V, [[0, .5 - q / 2, 1, q]])}),
  Blinds:(q, r, X, V) => ({clip:rects(X, V, range(7).map(i => [0, i / 7, 1, q / 7]))}),
  Bars:(q, r, X, V) => ({clip:rects(X, V, range(8).map(i => [i / 8, 0, 1 / 8, Math.min(1, q * (1 + rnd(i)))]))}),
  Checker:(q, r, X, V) => ({clip:rects(X, V, range(36).map(i => [i % 6 / 6, (i / 6 | 0) / 6, q * ((i + (i / 6 | 0)) % 2 ? 1 : 2) / 6, 1 / 6]))}),
  Tiles:(q, r, X, V) => ({clip:rects(X, V, range(64).filter(i => rnd(i) < q).map(i => [i % 8 / 8, (i / 8 | 0) / 8, 1 / 8, 1 / 8]))})
};

TRANSITIONS.push(...Object.keys(MORE_TRANSITIONS));

// Combine the clip's effect and transition. The last frame of the clip before stays underneath.
window.effectFor = (c, p) => {
  const q = Math.min(1, p / .6);
  const a = effect(c, p) || MORE_EFFECTS[c.effect]?.(p, g, cv) || {};
  const b = q < 1 && MORE_TRANSITIONS[c.trans] ? MORE_TRANSITIONS[c.trans](q, 1 - q, g, cv) : transition(c, p);
  return {
    filter:(a.filter || '') + (b.filter || ''),
    scale:(a.scale || 1) * (b.scale ?? 1),
    dx:(a.dx || 0) + (b.dx || 0), dy:(a.dy || 0) + (b.dy || 0), sx:b.sx, sy:b.sy, rot:(a.rot || 0) + (b.rot || 0),
    mirror:a.mirror, alpha:b.alpha, clip:b.clip,
    before() {
      if (!c.lane && c.trans && c.trans !== 'None' && p < .6 && Math.abs(snapEnd - c.start) < .05)
        g.drawImage(snap, 0, 0);
    },
    after() {
      a.after?.();
      b.after?.();
      if (!c.lane && len(c) - p < .15) {
        snap.width = cv.width; snap.height = cv.height;
        snap.getContext('2d').drawImage(cv, 0, 0);
        snapEnd = c.start + len(c);
      }
    }
  };
};

window.paintText = t => {
  const x = cv.width / 2, y = cv.height * t.y;
  g.save();
  g.font = `700 ${t.size}px ${t.font || 'system-ui'}`;
  if (t.box) {
    const w = g.measureText(t.text).width + t.size * .6;
    g.fillStyle = t.box;
    g.fillRect(x - w / 2, y - t.size * .7, w, t.size * 1.4);
  }
  g.shadowColor = t.glow || '#000';
  g.shadowBlur = t.box ? 0 : t.glow ? 35 : 12;
  if (t.stroke) {
    g.lineWidth = t.size / 9; g.lineJoin = 'round'; g.strokeStyle = t.stroke;
    g.strokeText(t.text, x, y);
    g.shadowBlur = 0;
  }
  g.fillStyle = t.color;
  g.fillText(t.text, x, y);
  g.restore();
};

const FONTS = ['Montserrat','Poppins','Anton','Bebas Neue','Gabarito','TikTok Sans','Inter','Roboto','Oswald','League Spartan','Rubik','Kanit','Archivo Black','Luckiest Guy','Bangers','Titan One','Fredoka','Bungee','Righteous','Russo One','Teko','Passion One','Permanent Marker','Playfair Display','Abril Fatface','Cinzel','Lobster','Pacifico','Dancing Script','Caveat','Orbitron','Press Start 2P','Creepster','Special Elite'];
const loaded = new Set();
let nextFont = 'system-ui';
const HEAVY = ['Montserrat','Poppins','Gabarito','TikTok Sans','Inter','Roboto','League Spartan','Rubik','Kanit','Playfair Display'];
const url = f => 'https://fonts.googleapis.com/css2?family=' + f.replaceAll(' ', '+') +
  (HEAVY.includes(f) ? ':wght@800' : '') + '&display=swap';
const link = href => new Promise((ok, fail) =>
  el('link', {rel:'stylesheet', href, onload:ok, onerror:fail}, document.head));

// Only the letters in each name are fetched for the list
FONTS.forEach(f => link(url(f) + '&text=' + encodeURIComponent(f)).catch(() => {}));

async function useFont(f) {
  try {
    if (!loaded.has(f)) {
      await link(url(f));
      await document.fonts.load(`700 40px "${f}"`);
      loaded.add(f);
    }
  } catch { return alert('Could not download ' + f + '. Check your connection.'); }
  const sel = find();
  nextFont = f;
  if (sel?.k === 't') edit(() => sel.c.font = f);
  else ui();
}

el('style', {textContent:`
.looks{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:12px 8px;margin-bottom:14px}
.look{padding:0;font-size:10px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.look div{position:relative;aspect-ratio:1;border-radius:10px;overflow:hidden;margin-bottom:4px;border:2px solid transparent;background:#26262b;display:grid;place-items:center}
.look.on{background:none}.look.on div{border-color:var(--ac)}
.look canvas{display:block;width:100%;height:100%}
.look:hover div{border-color:#fff8}
.fonts{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.fonts button{background:#26262b;font-size:15px;padding:9px 4px;white-space:nowrap;overflow:hidden}
.fonts small{font:10px system-ui;color:var(--m);margin-left:4px}`}, document.head);

const clip = () => {
  const f = find();
  if (f?.k === 'v') return f.c;
  const c = at('v') || P.v[0];
  if (c) sel = c.id;
  return c;
};
const tile = (grid, name, on, onclick) => {
  const b = el('button', {className:`look p-${name.toLowerCase().replaceAll(' ', '-')}` + (on ? ' on' : ''), onclick}, grid);
  const box = el('div', {}, b);
  b.append(name);
  return box;
};

function render() {
  const box = mob.matches ? document.querySelector('#panel #main') : $('side');
  if (!box || !['Effects','Filters','Text','Fades'].includes(tab)) return;
  const close = box.querySelector('.mo');
  box.replaceChildren(...(close ? [close] : []));
  const grid = el('div', {className:'looks'}, box);
  const f = find();

  if (tab === 'Text') {
    for (const [name, style] of Object.entries(STYLES)) {
      const art = el('b', {textContent:'Aa'}, tile(grid, name, false, () => edit(() => {
        const c = base({color:'#ffffff', ...style, text:name, font:nextFont, dur:3, start:T});
        P.t.push(c);
        sel = c.id;
      })));
      art.style.color = style.color || '#fff';
      if (style.box) art.style.background = style.box;
      if (style.glow) art.style.textShadow = '0 0 8px ' + style.glow;
      if (style.stroke) art.style.webkitTextStroke = '1px ' + style.stroke;
    }
    el('h2', {textContent:'Fonts'}, box);
    const list = el('div', {className:'fonts'}, box);
    for (const name of FONTS) {
      const b = el('button', {textContent:name, onclick:() => useFont(name),
        className:(f?.k === 't' ? f.c.font : nextFont) === name ? 'on' : ''}, list);
      b.style.fontFamily = `"${name}"`;
      el('small', {textContent:loaded.has(name) ? '✓' : '↓'}, b);
    }
    return;
  }

  const key = {Filters:'fx', Effects:'effect', Fades:'trans'}[tab];
  const current = f?.k === 'v' ? f.c[key] || 'None' : null;
  const names = {Filters:FILTERS, Effects:[...EFFECTS, ...Object.keys(MORE_EFFECTS)], Fades:TRANSITIONS}[tab];
  for (const [n, name] of names.entries()) {
    const frame = tile(grid, name, current === name, () => {
      const c = clip();
      if (c) edit(() => c[key] = name);
    });
    const art = el('canvas', {className:'art', width:140, height:140}, frame);
    art.demo = {key, name, n};
  }
  if (!P.v.length) el('p', {textContent:'Add a video or image to apply these.'}, box);
}

// Live previews: free sample photos (Unsplash, served by Lorem Picsum)
const pics = [1027, 1005, 1025, 1011, 64, 1074, 1062, 342, 1012, 338, 177, 91].map((id, n) => {
  const img = new Image();
  img.src = `https://picsum.photos/id/${id}/200`;
  img.colors = [`hsl(${n * 47} 60% 55%)`, `hsl(${n * 47 + 120} 50% 30%)`];
  return img;
});

// Draws one photo (or a colour card while it loads) with a clip's look applied
function shot(x, size, img, fx = {}, filter = '') {
  fx.before?.();
  x.save();
  fx.clip?.();
  x.translate(size / 2 + (fx.dx || 0), size / 2 + (fx.dy || 0));
  x.rotate(fx.rot || 0);
  const z = fx.scale ?? 1;
  x.scale(z * (fx.sx ?? 1) * (fx.mirror ? -1 : 1), z * (fx.sy ?? 1));
  x.globalAlpha = Math.max(0, Math.min(1, fx.alpha ?? 1));
  x.filter = (filter + ' ' + (fx.filter || '')).trim() || 'none';
  if (img.complete && img.naturalWidth) x.drawImage(img, -size / 2, -size / 2, size, size);
  else {
    const fill = x.createLinearGradient(0, -size / 2, 0, size / 2);
    img.colors.forEach((c, i) => fill.addColorStop(i, c));
    x.fillStyle = fill;
    x.fillRect(-size / 2, -size / 2, size, size);
    x.fillStyle = '#fff';
    x.beginPath(); x.arc(0, -size * .08, size * .18, 0, 7); x.fill();
  }
  x.restore();
  fx.after?.();
}

const timing = {};
function preview(art, time) {
  const {key, name, n} = art.demo, x = art.getContext('2d'), S = art.width;
  const a = pics[n % pics.length], b = pics[(n + 5) % pics.length];
  const look = timing[key + name] ||= {
    speed:.75 + Math.random() * .6, offset:Math.random() * 9, dir:Math.random() * 4 | 0
  };
  time = time * look.speed + look.offset;
  const t = time % 2.6;
  x.clearRect(0, 0, S, S);
  if (key === 'trans') {
    // hold the first picture, run the transition, then hold the result
    const p = Math.max(0, Math.min(.6, (t - .6) * .5));
    if (name === 'None') return shot(x, S, t < 1.3 ? a : b);
    const q = p / .6;
    const fx = q < 1 && MORE_TRANSITIONS[name] ? MORE_TRANSITIONS[name](q, 1 - q, x, art)
      : transition({trans:name, dur:.6, speed:1}, p, x, art);
    if (name === 'Fade out') { shot(x, S, b); shot(x, S, a, fx); }
    else { shot(x, S, a); shot(x, S, b, fx); }
    return;
  }
  // original first, then the look slides down over it
  shot(x, S, a);
  const down = Math.max(0, Math.min(1, (t - .7) / .8));
  if (!down || name === 'None') return;
  x.save();
  const d = S * down;
  x.beginPath();
  x.rect(...[[0, 0, S, d], [0, S - d, S, d], [0, 0, d, S], [S - d, 0, d, S]][look.dir]);
  x.clip();
  const fx = key === 'effect' ? effect({effect:name}, time % 2, x, art) || MORE_EFFECTS[name]?.(time, x, art) || {} : {};
  x.fillStyle = '#000'; x.fillRect(0, 0, S, S);
  shot(x, S, a, fx, key === 'fx' && FX[name] !== 'none' ? FX[name] : '');
  x.restore();
}

(function animate(now = 0) {
  for (const art of document.querySelectorAll('canvas.art'))
    {
      const r = art.offsetParent && art.getBoundingClientRect();
      if (r && r.bottom > 0 && r.top < innerHeight) preview(art, now / 1000);
    }
  requestAnimationFrame(animate);
})();

const baseUi = ui;
ui = function () {
  baseUi();
  render();
  // Keep a downloaded font visible in the Adjust list
  const f = find(), list = [...$('insp').querySelectorAll('select')].find(s => s.textContent.includes('Impact'));
  if (list && f?.c.font && ![...list.options].some(o => o.value === f.c.font)) {
    el('option', {textContent:f.c.font}, list);
    list.value = f.c.font;
  }
};
ui();
})();