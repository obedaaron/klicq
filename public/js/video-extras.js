(() => {
window.exportHeight = 1080;
el('style', {textContent:`
header #name{width:230px;padding:7px 14px 7px 34px;border:1px solid #2c2c31;border-radius:99px;font-weight:600;text-overflow:ellipsis;background:#1a1a1d url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23a3e635' stroke-width='2'%3E%3Cpath d='M4 20l4-1L19 8l-3-3L5 16z'/%3E%3C/svg%3E") 12px center/14px no-repeat}
header #name:hover{border-color:#55555e}header #name:focus{border-color:var(--ac);outline:0}
.sfx{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;margin-top:8px}
.sfx button{display:flex;align-items:center;gap:8px;background:#232327;border:1px solid #323238;border-radius:10px;padding:10px}
.sfx button:hover{border-color:var(--ac);background:#2c2c32}
.sfx svg{color:var(--ac);flex:none}
#insp input[type=range],#side input[type=range]{-webkit-appearance:none;appearance:none;height:16px;background:transparent;border:0;padding:0}
#insp input[type=range]::-webkit-slider-runnable-track,#side input[type=range]::-webkit-slider-runnable-track{height:2px;background:#4a4a52;border-radius:2px}
#insp input[type=range]::-webkit-slider-thumb,#side input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:12px;margin-top:-5px;border:0;border-radius:50%;background:var(--ac)}
#insp input[type=range]::-moz-range-track,#side input[type=range]::-moz-range-track{height:2px;background:#4a4a52}
#insp input[type=range]::-moz-range-thumb,#side input[type=range]::-moz-range-thumb{width:12px;height:12px;border:0;border-radius:50%;background:var(--ac)}
#rail{display:none!important}
#side:has(#rail){display:block}
#main .empty{padding:16px 10px}
#main h2{margin:18px 0 0}
#sheet{position:fixed;inset:0;z-index:50;background:#000c;display:grid;place-items:center;padding:16px}
#sheet>div{width:min(420px,100%);background:#1c1c20;border-radius:14px;padding:16px;display:grid;gap:10px}
#sheet textarea{height:160px;background:#101012;color:var(--t);border:1px solid #333;border-radius:8px;padding:10px;font:14px system-ui}
#sheet button{background:#2c2c32;padding:10px}
@media(max-width:800px){header button[aria-label="Search"],#res+#keys{display:none!important}}`}, document.head);

const remember = 'editor-project-name';
try { $('name').value = localStorage.getItem(remember) || $('name').value; } catch {}
$('name').addEventListener('input', () => { try { localStorage.setItem(remember, $('name').value); } catch {} });

const choose = (accept, done) => el('input', {type:'file', accept, onchange:e => e.target.files[0] && done(e.target.files[0])}).click();
const place = (k, props) => edit(() => { const c = base({placed:true, start:T, ...props}); P[k].push(c); sel = c.id; });

function wav(b) {
  const d = b.getChannelData(0), v = new DataView(new ArrayBuffer(44 + d.length * 2));
  const word = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  word(0, 'RIFF'); word(8, 'WAVEfmt '); word(36, 'data');
  [[4, 36 + d.length * 2], [16, 16], [24, b.sampleRate], [28, b.sampleRate * 2], [40, d.length * 2]].forEach(([a, n]) => v.setUint32(a, n, true));
  [[20, 1], [22, 1], [32, 2], [34, 16]].forEach(([a, n]) => v.setUint16(a, n, true));
  d.forEach((n, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, n)) * 32767, true));
  return v.buffer;
}
function addSound(buffer, name, extra) {
  const i = media.length;
  $('file').onchange({target:{files:[new File([wav(buffer)], name + '.wav', {type:'audio/wav'})], value:''}});
  place('a', {m:i, name, dur:buffer.duration, ...extra});
}

async function extract() {
  const f = find(), c = f?.k === 'v' ? f.c : at('v');
  if (!c || media[c.m].type !== 'video') return alert('Select a video clip first.');
  const ctx = new AudioContext();
  try {
    const data = await (await fetch(media[c.m].el.src)).arrayBuffer();
    const buffer = await ctx.decodeAudioData(data);
    c.vol = 0;
    addSound(buffer, 'Extracted audio', {start:c.start, in:c.in, dur:c.dur, speed:c.speed});
  } catch { alert('No sound could be read from this video.'); }
  ctx.close();
}

// Sounds are generated in the browser: [wave, from Hz, to Hz, seconds]
const SOUNDS = {Pop:['sine', 600, 150, .15], Click:['square', 1200, 900, .05], Ding:['sine', 1320, 1320, .9], Boom:['sine', 120, 35, 1], Riser:['sawtooth', 100, 1200, 1.5], Laser:['square', 1800, 120, .35], Beep:['square', 880, 880, .25], Drop:['triangle', 900, 60, .7]};
async function sound(name) {
  const [type, from, to, secs] = SOUNDS[name], ctx = new OfflineAudioContext(1, 44100 * secs, 44100);
  const o = ctx.createOscillator(), gain = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, 0);
  o.frequency.exponentialRampToValueAtTime(to, secs);
  gain.gain.setValueAtTime(.5, 0);
  gain.gain.exponentialRampToValueAtTime(.001, secs);
  o.connect(gain).connect(ctx.destination);
  o.start();
  addSound(await ctx.startRendering(), name);
}

function overlay() {
  choose('video/*,image/*', file => {
    const i = media.length;
    $('file').onchange({target:{files:[file], value:''}});
    const m = media[i], start = T;
    const ready = () => place('v', {m:i, name:m.name, dur:m.dur, start, zoom:.4, lane:1});
    m.type === 'image' ? ready() : m.el.addEventListener('loadedmetadata', ready, {once:true});
  });
}

function sheet(title, build) {
  $('sheet')?.remove();
  const back = el('div', {id:'sheet'}, document.body), box = el('div', {}, back);
  el('b', {textContent:title}, box);
  build(box, () => back.remove());
  el('button', {textContent:'Close', onclick:() => back.remove()}, box);
}
const caption = (text, start, dur) => P.t.push(base({text, start, dur, size:56, y:.86, color:'#ffffff', box:'#000a', font:'system-ui'}));
const captions = () => sheet('Captions', (box, close) => {
  const area = el('textarea', {placeholder:'One caption per line. Each shows for 2.5 seconds from the playhead.'}, box);
  el('button', {textContent:'Add captions', className:'p', onclick:() => {
    const lines = area.value.split('\n').map(s => s.trim()).filter(Boolean);
    if (lines.length) edit(() => lines.forEach((s, i) => caption(s, T + i * 2.5, 2.5)));
    close();
  }}, box);
  el('button', {textContent:'Import .srt file', onclick:() => choose('.srt', async file => {
    const secs = s => s.trim().replace(',', '.').split(':').reduce((a, n) => a * 60 + +n, 0);
    const blocks = (await file.text()).replace(/\r/g, '').split(/\n\n+/);
    edit(() => blocks.forEach(block => {
      const lines = block.split('\n'), i = lines.findIndex(l => l.includes('-->'));
      if (i < 0) return;
      const [a, b] = lines[i].split('-->').map(secs);
      caption(lines.slice(i + 1).join(' '), a, b - a);
    }));
    close();
  })}, box);
});

const quality = () => sheet('Export quality', (box, close) => {
  for (const [label, h] of [['720p (smaller file)', 720], ['1080p (recommended)', 1080], ['4K (slow, needs a strong device)', 2160]])
    el('button', {textContent:label, className:window.exportHeight === h ? 'on' : '', onclick:() => { window.exportHeight = h; close(); ui(); }}, box);
});

function wire() {
  if ($('res')) { $('res').textContent = (window.exportHeight === 2160 ? '4K' : window.exportHeight + 'p') + ' ▾'; $('res').onclick = quality; }
  if (mob.matches) {
    const bar = $('mbar');
    const set = (name, fn) => { const b = bar.querySelector(`[aria-label="${name}"]`); if (b) b.onclick = fn; };
    for (const n of ['Generate media', 'AI avatar', 'Audio generator', 'Text to audio']) bar.querySelector(`[aria-label="${n}"]`)?.remove();
    bar.querySelectorAll('em').forEach(n => n.remove());
    set('Overlay', overlay); set('Captions', captions); set('Extract', extract);
    set('Sound FX', () => open('Audio')); set('Record', () => window.recordVoice?.());
  } else {
    const bar = $('tools'), before = bar.querySelector('[aria-label="Mic"]');
    bar.querySelector('[aria-label="Pointer"]')?.remove();
    for (const [name, icon, fn] of [['Add overlay', 'Plus', overlay], ['Captions', 'Text', captions], ['Extract audio', 'Audio', extract], ['Export quality', 'Adjust', quality]])
      bar.insertBefore(el('button', {innerHTML:svg(icon), title:name, ariaLabel:name, onclick:fn}), before);
  }
  const box = document.querySelector(mob.matches ? '#panel #main' : '#side #main');
  if (tab === 'Audio' && box && !box.querySelector('.sfx')) {
    el('h2', {textContent:'Sound effects'}, box);
    const grid = el('div', {className:'sfx'}, box);
    for (const n in SOUNDS) el('button', {innerHTML:svg('Audio') + n, onclick:() => sound(n)}, grid);
  }
}
// Live numbers beside each Adjust slider
const signed = n => (n > 0 ? '+' : '') + Math.round(n);
// -100 to +100, with 0 as the normal setting
const around = (v, mid, input) => signed((v - mid) / (v < mid ? mid - input.min : input.max - mid) * 100);
const READOUT = {
  Speed:v => v + '×',
  Volume:v => Math.round(v * 100),
  Size:(v, i) => Math.round(1 + (v - i.min) / (i.max - i.min) * 99),
  Zoom:(v, i) => around(v, 1, i),
  Brightness:(v, i) => around(v, 1, i),
  Contrast:(v, i) => around(v, 1, i),
  Saturation:(v, i) => around(v, 1, i),
  'Vertical position':(v, i) => around(v, .5, i),
  'Horizontal position':(v, i) => around(v, 0, i),
  Rotation:v => signed(v) + '°'
};
function numbers() {
  document.querySelectorAll('#insp input[type=range], #side input[type=range]').forEach(input => {
    const label = input.previousElementSibling, name = label?.firstChild?.textContent;
    const format = READOUT[name];
    if (!format) return;
    const out = label.querySelector('output') || el('output', {}, label);
    const show = () => out.textContent = format(+input.value, input);
    if (!input.dataset.num) { input.dataset.num = 1; input.addEventListener('input', show); }
    show();
  });
}
el('style', {textContent:`aside label output,#side label output{float:right;color:var(--t);font-weight:600;font-variant-numeric:tabular-nums}`}, document.head);

const baseUi = ui;
ui = function () { baseUi(); wire(); numbers(); };
ui();
})();