(() => {
let magnet = true, link = true, axis = false, hover = null;
let recorder = null, starting = false;
window.snapGap = 8;
window.recordVoice = () => record();

el('style', {textContent:`
#tools button.on{color:var(--ac);background:#a3e63518;opacity:1}
#tools button.live{color:#ff5c5c;opacity:1}
#mic-bar{position:fixed;left:50%;top:56px;transform:translateX(-50%);z-index:44;display:flex;align-items:center;gap:12px;padding:8px 8px 8px 14px;background:#222226;border:1px solid #ff5c5c;border-radius:10px;white-space:nowrap}
#mic-bar[hidden]{display:none}
#mic-bar button{background:#ff5c5c;color:#000;font-weight:700;padding:6px 14px}
#axis{position:absolute;top:0;bottom:0;width:1px;background:var(--ac);z-index:4;pointer-events:none}`}, document.head);

const bar = el('div', {id:'mic-bar', hidden:true}, document.body);
const clock = el('span', {}, bar);
el('button', {textContent:'Stop', onclick:() => recorder?.stop()}, bar);

// Turn the recording into a WAV file so it seeks accurately
function wav(buffer) {
  const data = buffer.getChannelData(0), view = new DataView(new ArrayBuffer(44 + data.length * 2));
  const text = (at, s) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); view.setUint32(4, 36 + data.length * 2, true); text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, buffer.sampleRate, true); view.setUint32(28, buffer.sampleRate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  text(36, 'data'); view.setUint32(40, data.length * 2, true);
  data.forEach((v, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true));
  return view.buffer;
}

async function addVoice(blob, start) {
  const ctx = new AudioContext();
  try {
    const buffer = await ctx.decodeAudioData(await blob.arrayBuffer());
    const count = media.filter(m => m.name.startsWith('Voiceover')).length + 1;
    const file = new File([wav(buffer)], `Voiceover ${count}.wav`, {type:'audio/wav'});
    const i = media.length;
    $('file').onchange({target:{files:[file], value:''}});
    edit(() => {
      const c = base({m:i, name:file.name, dur:buffer.duration, start, placed:true});
      P.a.push(c);
      sel = c.id;
    });
  } catch { alert('That recording couldn’t be saved. Please try again.'); }
  ctx.close();
}

async function record() {
  if (recorder) return recorder.stop();
  if (starting) return;
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
    return alert('Recording needs a supported browser and an https or localhost address.');
  starting = true;
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true, noiseSuppression:true}}); }
  catch { starting = false; return alert('Allow microphone access for this site, then try again.'); }
  stop();
  const start = T >= total() ? total() : T, parts = [], wasMuted = muted, began = Date.now();
  recorder = new MediaRecorder(stream);
  recorder.ondataavailable = e => e.data.size && parts.push(e.data);
  const timer = setInterval(() => clock.textContent = '● Recording ' + fmt((Date.now() - began) / 1000), 100);
  recorder.onstop = () => {
    clearInterval(timer);
    stream.getTracks().forEach(t => t.stop());
    recorder = null; bar.hidden = true; muted = wasMuted;
    stop(); T = start;
    if (parts.length) addVoice(new Blob(parts, {type:parts[0].type}), start);
    ui();
  };
  clock.textContent = '● Recording 00:00.0';
  bar.hidden = false;
  recorder.start();
  starting = false;
  muted = true; // stops the video's sound leaking into the microphone
  if (start < total()) toggle();
  ui();
}

// Linkage: overlays, text, stickers and audio follow the main clip they sit on
let links = [];
const baseSave = save;
save = function () {
  baseSave();
  links = [];
  if (!link) return;
  const main = P.v.filter(c => !c.lane);
  for (const item of [...P.t, ...P.a, ...P.v.filter(c => c.lane)]) {
    const host = main.find(c => item.start >= c.start - .001 && item.start < c.start + len(c));
    if (host) links.push({item, host, from:host.start, offset:item.start - host.start, last:item.start});
  }
};
const baseLay = lay;
lay = function () {
  baseLay();
  let moved = false;
  for (const l of links) {
    // leave anything the user moved themselves
    if (l.item.start !== l.last) continue;
    const next = l.host.start === l.from ? l.last : Math.max(0, l.host.start + l.offset);
    if (next !== l.item.start) { l.item.start = l.last = next; moved = true; }
  }
  if (moved) baseLay();
};

// Preview axis: hover the timeline to preview without moving the playhead
const atHover = fn => () => {
  const real = T;
  if (hover !== null && !playing && !rec) T = hover;
  fn();
  T = real;
};
sync = atHover(sync);
draw = atHover(draw);
const clearAxis = () => { hover = null; $('axis')?.remove(); };
$('tl').addEventListener('pointermove', e => {
  if (!axis || mob.matches || playing || e.buttons || e.pointerType !== 'mouse') return clearAxis();
  const x = e.clientX - $('in').getBoundingClientRect().left - off();
  if (x < 0) return clearAxis();
  hover = Math.min(total(), x / pps);
  const line = $('axis') || el('div', {id:'axis'}, $('in'));
  line.style.left = off() + hover * pps + 'px';
});
$('tl').addEventListener('pointerleave', clearAxis);
$('tl').addEventListener('pointerdown', clearAxis);

function wire() {
  const set = (name, title, on, fn, cls = 'on') => {
    const b = $('tools').querySelector(`[aria-label="${name}"]`);
    if (!b) return;
    b.classList.remove('soon');
    b.classList.toggle(cls, on);
    b.title = title;
    b.onclick = fn;
  };
  set('Mic', recorder ? 'Stop recording' : 'Record voiceover', !!recorder, record, 'live');
  set('Magnet', 'Snapping: ' + (magnet ? 'on' : 'off'), magnet,
    () => { magnet = !magnet; window.snapGap = magnet ? 8 : 0; ui(); });
  set('Link', 'Linkage: ' + (link ? 'on' : 'off'), link, () => { link = !link; links = []; ui(); });
  set('Preview axis', 'Preview axis: ' + (axis ? 'on' : 'off'), axis, () => { axis = !axis; clearAxis(); ui(); });
}

const baseUi = ui;
ui = function () { baseUi(); wire(); };
ui();
})();