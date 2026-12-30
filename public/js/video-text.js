(() => {
// The Text pane reads STYLES; define it if no other file does
if (typeof STYLES === 'undefined') window.STYLES = {
  Title:{size:120, y:.5},
  Subtitle:{size:70, y:.68},
  Caption:{size:48, y:.88, box:'#000a'},
  Outline:{size:110, y:.5, stroke:'#000000'},
  Neon:{size:100, y:.5, glow:'#ff2bd6'},
  Highlight:{size:80, y:.75, color:'#111111', box:'#ffe14a'}
};

const clamp = n => Math.max(0, Math.min(1, n));
const out = q => 1 - (1 - q) ** 3;
const move = (dx, dy, alpha = 1, scale = 1, rot = 0) => ({dx, dy, alpha, scale, rot});

// q runs 0 to 1 over the first 0.6s; p is seconds since the text appeared
const ANIMS = {
  None:null,
  Fade:q => move(0, 0, q),
  'Slide up':q => move(0, (1 - out(q)) * 200, q),
  'Slide down':q => move(0, (out(q) - 1) * 200, q),
  'Slide left':q => move((1 - out(q)) * cv.width * .5, 0, q),
  'Slide right':q => move((out(q) - 1) * cv.width * .5, 0, q),
  Pop:q => move(0, 0, clamp(q * 3), Math.max(.01, 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2)),
  Zoom:q => move(0, 0, q, 2 - out(q)),
  Spin:q => move(0, 0, q, Math.max(.01, out(q)), (1 - out(q)) * 6.28),
  Bounce:q => move(0, -Math.abs(Math.cos(q * 7.85)) * (1 - q) * 250, clamp(q * 4)),
  Typewriter:() => move(0, 0),
  Pulse:(q, p) => move(0, 0, 1, 1 + .07 * Math.sin(p * 6)),
  Float:(q, p) => move(0, 18 * Math.sin(p * 3)),
  Shake:(q, p) => move(9 * Math.sin(p * 45), 0),
  Swing:(q, p) => move(0, 0, 1, 1, .08 * Math.sin(p * 4))
};

const basePaint = window.paintText;
window.paintText = t => {
  const anim = ANIMS[t.anim];
  if (!anim) return basePaint(t);
  let p = T - t.start;
  // Show finished text while paused on its very first frame
  if (!playing && !rec && p < .01) p = .6;
  const a = anim(clamp(p / .6), p);
  const x = cv.width / 2, y = cv.height * t.y;
  const text = t.anim === 'Typewriter'
    ? t.text.slice(0, Math.ceil(t.text.length * clamp(p / Math.min(1.5, len(t) * .7))))
    : t.text;
  g.save();
  g.translate(x + a.dx, y + a.dy);
  g.rotate(a.rot);
  g.scale(a.scale, a.scale);
  g.translate(-x, -y);
  g.globalAlpha *= a.alpha;
  if (text) basePaint({...t, text});
  g.restore();
};

const circle = 'M12 3a9 9 0 100 18 9 9 0 000-18';
Object.assign(I, {
  Download:circle + 'M12 7.5v8.5M8.500 12.500L12 16l3.500-3.500',
  Done:circle + 'M8 12.500l3 3 5-6',
  Wait:'M12 3a9 9 0 11-9 9',
  Info:circle + 'M12 11v5M12 8h.01'
});

el('style', {textContent:`
.fx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:8px;margin-bottom:18px}
.fx-grid button,.font-grid button{background:#232327;border:1px solid #323238;border-radius:10px}
.fx-grid button:hover,.font-grid button:hover{background:#2c2c32;border-color:#55555e}
.fx-grid button.on,.font-grid button.on{border-color:var(--ac);background:#a3e63514;color:var(--ac)}
.fx-grid button{padding:10px 2px 7px;font-size:10px;overflow:hidden}
.fx-grid b{display:block;font-size:20px;margin-bottom:6px;animation:2s infinite}
.font-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}
.font-grid button{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:10px;min-height:46px;font-size:15px;min-width:0}
.font-grid span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.font-grid svg{flex:none;width:18px;height:18px;opacity:.7}
.font-grid .busy svg{animation:turn .8s linear infinite}
.hint,#main>p,#side>p{display:flex;align-items:center;gap:8px;margin:0 0 10px;padding:10px 12px;border-radius:10px;background:#232327;color:var(--m);line-height:1.4}
.hint svg{flex:none;color:var(--ac)}
.hint.bad{color:#ffb4a8}.hint.bad svg{color:#ff8a75}
@keyframes turn{to{transform:rotate(360deg)}}
@keyframes a-fade{0%{opacity:0}40%,100%{opacity:1}}
@keyframes a-up{0%{transform:translateY(14px);opacity:0}30%,100%{transform:none}}
@keyframes a-down{0%{transform:translateY(-14px);opacity:0}30%,100%{transform:none}}
@keyframes a-left{0%{transform:translateX(30px);opacity:0}30%,100%{transform:none}}
@keyframes a-right{0%{transform:translateX(-30px);opacity:0}30%,100%{transform:none}}
@keyframes a-pop{0%{transform:scale(0)}25%{transform:scale(1.3)}35%,100%{transform:none}}
@keyframes a-zoom{0%{transform:scale(2);opacity:0}30%,100%{transform:none}}
@keyframes a-spin{0%{transform:rotate(-360deg) scale(0)}35%,100%{transform:none}}
@keyframes a-bounce{0%{transform:translateY(-18px)}20%,40%{transform:none}30%{transform:translateY(-7px)}}
@keyframes a-type{0%{clip-path:inset(0 100% 0 0)}50%,100%{clip-path:inset(0)}}
@keyframes a-pulse{50%{transform:scale(1.2)}}
@keyframes a-float{50%{transform:translateY(-6px)}}
@keyframes a-shake{20%,40%{transform:translateX(-4px)}30%,50%{transform:translateX(4px)}}
@keyframes a-swing{25%{transform:rotate(12deg)}75%{transform:rotate(-12deg)}}
@media(prefers-reduced-motion:reduce){.fx-grid b{animation:none!important}}`}, document.head);

const KEYS = {Fade:'fade', 'Slide up':'up', 'Slide down':'down', 'Slide left':'left', 'Slide right':'right', Pop:'pop', Zoom:'zoom', Spin:'spin', Bounce:'bounce', Typewriter:'type', Pulse:'pulse', Float:'float', Shake:'shake', Swing:'swing'};

const ready = new Set(), busy = new Set();
let chosen, failed;

// Try Google Fonts first, then the same font from jsDelivr
async function fetchFont(f) {
  const plus = f.replaceAll(' ', '+'), slug = f.toLowerCase().replaceAll(' ', '-');
  const google = 'https://fonts.googleapis.com/css2?display=swap&family=' + plus;
  const backup = 'https://cdn.jsdelivr.net/npm/@fontsource/' + slug + '@5/';
  for (const href of [google + ':wght@800', google, backup + '800.css', backup + '400.css']) {
    const tag = el('link', {rel:'stylesheet'});
    const ok = await new Promise(done => {
      tag.onload = () => done(true);
      tag.onerror = () => done(false);
      tag.href = href;
      document.head.append(tag);
    });
    if (ok && (await document.fonts.load(`700 40px "${f}"`).catch(() => [])).length) return true;
    tag.remove();
  }
  return false;
}

async function pickFont(f) {
  const target = find()?.k === 't' ? find().c : null;
  failed = null;
  if (!ready.has(f)) {
    busy.add(f); ui();
    const ok = await fetchFont(f);
    busy.delete(f);
    if (!ok) { failed = f; return ui(); }
    ready.add(f);
  }
  chosen = f;
  if (target) edit(() => target.font = f);
  else ui();
}

const hint = (text, cls = '') => {
  const p = el('div', {className:'hint ' + cls, innerHTML:svg('Info')});
  el('span', {textContent:text}, p);
  return p;
};

function applyAnim(name) {
  let c = find()?.k === 't' ? find().c : at('t') || P.t[0];
  edit(() => {
    if (!c) { c = base({...STYLES.Title, text:'Title', color:'#ffffff', font:chosen || 'system-ui', dur:3, start:T}); P.t.push(c); }
    c.anim = name;
    sel = c.id;
  });
  T = c.start;
  if (!playing) toggle();
}

function renderText() {
  if (tab !== 'Text') return;
  const box = mob.matches ? document.querySelector('#panel #main') : $('side');
  const old = box?.querySelector('.fonts');
  if (!old) return;
  // New text uses the last font picked
  box.querySelectorAll('.look').forEach(b => b.addEventListener('click', () => {
    const f = find();
    if (chosen && f?.k === 't') { f.c.font = chosen; ui(); }
  }));
  const found = find();
  const c = found?.k === 't' ? found.c : at('t') || P.t[0];
  const title = box.querySelector('h2');
  const add = n => box.insertBefore(n, title);
  add(el('h2', {textContent:'Animation'}));
  if (!c) add(hint('No text yet? Tap an animation and a title is added for you.'));
  const anims = el('div', {className:'fx-grid'});
  for (const name of Object.keys(ANIMS)) {
    const b = el('button', {className:c && (c.anim || 'None') === name ? 'on' : '', onclick:() => applyAnim(name)}, anims);
    const art = el('b', {textContent:'Aa'}, b);
    if (KEYS[name]) art.style.animationName = 'a-' + KEYS[name];
    b.append(name);
  }
  add(anims);

  const fonts = el('div', {className:'font-grid'});
  for (const item of old.children) {
    const f = item.style.fontFamily.replaceAll('"', '');
    const state = busy.has(f) ? 'Wait' : ready.has(f) ? 'Done' : 'Download';
    const b = el('button', {title:state === 'Download' ? 'Download ' + f : f, disabled:busy.has(f),
      className:((c?.font || chosen) === f ? 'on' : '') + (busy.has(f) ? ' busy' : ''),
      onclick:() => pickFont(f)}, fonts);
    el('span', {textContent:f}, b).style.fontFamily = `"${f}"`;
    b.insertAdjacentHTML('beforeend', svg(state));
  }
  if (failed) box.insertBefore(hint(failed + ' didn’t download. Check your connection or ad blocker, then tap it again.', 'bad'), old);
  old.replaceWith(fonts);
}

const baseUi = ui;
ui = function () { baseUi(); renderText(); };
ui();
})();