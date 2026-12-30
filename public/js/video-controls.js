(() => {
const DASHBOARD = '/public/dashboard.html'; // change this to your dashboard's address
let volume = 1, job = null;

el('style', {textContent:`
#ctl-menu{position:fixed;z-index:40;min-width:190px;padding:6px;background:#222226;border:1px solid #3a3a40;border-radius:10px;box-shadow:0 10px 30px #000a}
#ctl-menu[hidden],#ctl-export[hidden]{display:none}
#ctl-menu button{display:block;width:100%;text-align:left;padding:10px 12px;font-size:13px}
#ctl-menu button:hover{background:#303036}
#ctl-note{position:fixed;left:50%;top:60px;transform:translateX(-50%);z-index:50;background:#333;padding:8px 14px;border-radius:8px;white-space:nowrap}
#ctl-export{position:fixed;inset:0;z-index:45;background:#000d;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}
#ctl-export progress{width:min(300px,80vw);accent-color:var(--ac)}
#ctl-export button{border:1px solid #555;padding:8px 18px}
#volpop{position:fixed;z-index:40;width:34px;height:100px;background:#222226;border:1px solid #3a3a40;border-radius:10px;box-shadow:0 8px 24px #000a}
#volpop[hidden]{display:none}
#volpop #vol{position:absolute;left:50%;top:50%;width:76px;margin:0!important;transform:translate(-50%,-50%) rotate(-90deg)}
#trans{min-width:0}
#vol,#zoomer{-webkit-appearance:none!important;appearance:none!important;height:12px!important;min-height:0!important;margin:0 4px!important;padding:0!important;border:0!important;background:transparent!important;cursor:pointer}
#vol::-webkit-slider-runnable-track,#zoomer::-webkit-slider-runnable-track{height:2px!important;background:#55555e!important;border-radius:2px}
#vol::-webkit-slider-thumb,#zoomer::-webkit-slider-thumb{-webkit-appearance:none!important;width:8px!important;height:8px!important;margin-top:-3px!important;border:0!important;border-radius:50%;background:#fff!important}
#vol::-moz-range-track,#zoomer::-moz-range-track{height:2px!important;background:#55555e!important;border-radius:2px}
#vol::-moz-range-thumb,#zoomer::-moz-range-thumb{width:8px!important;height:8px!important;border:0!important;border-radius:50%;background:#fff!important}
#fs-close{display:none;position:absolute;top:12px;right:12px;z-index:2;background:#000a;padding:8px 12px}
#stage.full{position:fixed;inset:0;z-index:35;padding:0;background:#000}
#stage.full:before,#stage:fullscreen:before{display:none}
#stage.full #fs-close,#stage:fullscreen #fs-close{display:block}
@media(max-width:800px){header #menu{display:block!important;background:none;font-size:20px}#vol{display:none}}`}, document.head);

let noteTimer;
const note = el('div', {id:'ctl-note', hidden:true}, document.body);
const say = text => {
  note.textContent = text; note.hidden = false;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => note.hidden = true, 2200);
};

// Master volume and mute change what you hear, never the exported file.
// The very last frame stays visible instead of turning black.
const onLastFrame = fn => () => {
  const real = T, end = total();
  if (!playing && end && T >= end) T = end - .001;
  fn();
  T = real;
};
const baseSync = sync;
sync = onLastFrame(() => {
  const clips = [...P.v, ...P.a], saved = clips.map(c => c.vol), wasMuted = muted;
  if (job) muted = false;
  else clips.forEach(c => c.vol *= volume);
  baseSync();
  clips.forEach((c, i) => c.vol = saved[i]);
  muted = wasMuted;
});
draw = onLastFrame(draw);

const vol = el('input', {id:'vol', type:'range', min:0, max:1, step:.01, value:1, ariaLabel:'Preview volume', title:'Preview volume'});
const pop = el('div', {id:'volpop', hidden:true}, document.body);
pop.append(vol);
let popTimer;
const closePop = () => { pop.hidden = true; clearTimeout(popTimer); };
// Close after a short while, unless the pointer is still on the slider
const idle = () => {
  clearTimeout(popTimer);
  popTimer = setTimeout(() => pop.matches(':hover, :active') ? idle() : closePop(), 2500);
};
function openPop() {
  const r = $('mute').getBoundingClientRect();
  pop.style.left = r.left + r.width / 2 - 17 + 'px';
  pop.style.top = r.top - 106 + 'px';
  pop.hidden = false;
  idle();
}
const toggleMute = () => {
  if (!volume) { volume = vol.value = 1; muted = false; }
  else muted = !muted;
  soundIcon();
};
document.addEventListener('pointerdown', e => {
  if (!pop.contains(e.target) && !$('mute').contains(e.target)) closePop();
});
addEventListener('resize', closePop);
const soundIcon = () => {
  const off = muted || !volume;
  icon('mute', off ? 'Muted' : 'Sound');
  $('mute').title = $('mute').ariaLabel = off ? 'Unmute' : 'Mute';
};
vol.oninput = () => { volume = +vol.value; muted = false; soundIcon(); idle(); };
// First click shows the slider; clicking the icon again mutes or unmutes
$('mute').onclick = () => {
  if (pop.hidden) return openPop();
  toggleMute();
  idle();
};

// Jumping around the timeline
function seek(time) {
  T = Math.max(0, Math.min(total(), time));
  if (mob.matches) return;
  const tl = $('tl'), x = off() + T * pps;
  if (x < tl.scrollLeft + off() || x > tl.scrollLeft + tl.clientWidth - 40)
    tl.scrollLeft = Math.max(0, x - tl.clientWidth / 2);
}
const step = frames => { stop(); seek((Math.round(T * 30) + frames) / 30); };
$('start').onclick = () => seek(0);
$('end').onclick = () => seek(total());
$('back').onclick = () => step(-1);
$('fwd').onclick = () => step(1);

// Snapshot: a clean PNG of the current frame
$('snap').onclick = () => {
  if (!total()) return say('Add something to the timeline first');
  const keep = sel;
  sel = null; draw(); sel = keep;
  const stamp = fmt(T).replace(':', 'm').replace('.', 's');
  cv.toBlob(b => {
    if (!b) return say('Snapshot failed');
    save_(b, `${$('name').value || 'video'}-${stamp}.png`);
    say('Snapshot saved');
  }, 'image/png');
};
function save_(blob, filename) {
  const a = el('a', {href:URL.createObjectURL(blob), download:filename}, document.body);
  a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

// Fullscreen, with a fallback for iPhone
const stage = $('stage');
const fullscreen = () => {
  if (document.fullscreenElement) return document.exitFullscreen();
  if (stage.classList.contains('full')) return stage.classList.remove('full');
  const fallback = () => stage.classList.add('full');
  stage.requestFullscreen ? stage.requestFullscreen().catch(fallback) : fallback();
};
el('button', {id:'fs-close', textContent:'Exit fullscreen', onclick:fullscreen}, stage);
$('full').onclick = fullscreen;

// Export with progress and cancel
const panel = el('div', {id:'ctl-export', hidden:true}, document.body);
const label = el('b', {}, panel), bar = el('progress', {max:1, value:0}, panel);
el('span', {textContent:'Keep this tab open until it finishes.'}, panel);
el('button', {textContent:'Cancel', onclick:() => cancel()}, panel);

function finish() {
  panel.hidden = true;
  sel = job.sel; loopOn = job.loop; job = null;
  seek(0); ui();
}
function cancel() {
  if (!job) return;
  if (rec) rec.onstop = null;
  stop(); finish();
}

$('exp').onclick = async () => {
  if (job) return;
  if (!total()) return say('Add something to the timeline first');
  if (!window.MediaRecorder || !cv.captureStream) return say('This browser can’t export video');
  stop(); audio();
  const mine = job = {sel, loop:loopOn};
  sel = null; loopOn = false; T = 0;
  label.textContent = 'Preparing export'; bar.value = 0; panel.hidden = false;
  await document.fonts.ready;
  await new Promise(done => setTimeout(done, 700)); // let videos reach frame one
  if (job !== mine) return;
  try {
    const type = ['video/mp4;codecs=avc1,mp4a', 'video/webm;codecs=vp9,opus', 'video/webm']
      .find(t => MediaRecorder.isTypeSupported(t));
    const scale = (window.exportHeight || 1080) / 1080, output = scale === 1 ? cv : el('canvas', {width:cv.width * scale, height:cv.height * scale});
    if (output !== cv) (function copy() {
      if (job !== mine) return;
      output.getContext('2d').drawImage(cv, 0, 0, output.width, output.height);
      requestAnimationFrame(copy);
    })();
    const stream = output.captureStream(30);
    out.stream.getAudioTracks().forEach(t => stream.addTrack(t));
    const parts = [];
    rec = new MediaRecorder(stream, {mimeType:type, videoBitsPerSecond:8e6 * scale * scale});
    rec.ondataavailable = e => e.data.size && parts.push(e.data);
    rec.onstop = () => {
      const ext = type?.includes('mp4') ? 'mp4' : 'webm';
      if (parts.length) save_(new Blob(parts, {type}), `${$('name').value || 'video'}.${ext}`);
      say(parts.length ? 'Export saved' : 'Export failed');
      finish();
    };
    rec.start(1000);
    toggle();
  } catch { rec = null; finish(); say('Export failed in this browser'); }
};
(function progress() {
  if (job && rec) {
    bar.value = T / total();
    label.textContent = 'Exporting ' + Math.round(bar.value * 100) + '%';
  }
  requestAnimationFrame(progress);
})();
// Pause the recording if the tab is hidden, so the video doesn't freeze
document.addEventListener('visibilitychange', () => {
  if (!job || !rec) return;
  if (document.hidden) { rec.pause(); playing = false; }
  else { rec.resume(); playing = true; }
});

// Keyboard
onkeydown = e => {
  if (e.key === 'Escape') { menu.hidden = true; closePop(); stage.classList.remove('full'); cancel(); return; }
  if (job) return e.preventDefault();
  if (e.target.matches('select, input:not([type=range])')) return;
  if (e.target.type === 'range' && e.key.startsWith('Arrow')) return;
  const key = e.key.toLowerCase();
  let run;
  if (e.ctrlKey || e.metaKey) run = {z:() => $(e.shiftKey ? 'redo' : 'undo').click(), y:() => $('redo').click()}[key];
  else run = {' ':toggle, s:TOOLS.Split, delete:TOOLS.Delete, backspace:TOOLS.Delete,
    arrowleft:() => step(e.shiftKey ? -30 : -1), arrowright:() => step(e.shiftKey ? 30 : 1),
    home:() => seek(0), end:() => seek(total()), m:toggleMute, f:fullscreen}[key];
  if (run) { e.preventDefault(); run(); }
};

// Menu
if ($('keys')) $('keys').style.display = 'none';
const menu = el('div', {id:'ctl-menu', hidden:true}, document.body);
const item = (text, fn) => el('button', {textContent:text, onclick:() => { menu.hidden = true; fn(); }}, menu);
item('Dashboard', () => location.href = DASHBOARD);
item('New project', () => location.reload());
item('Import media', () => $('file').click());
item('Save snapshot', () => $('snap').click());
item('Export video', () => $('exp').click());

let btn = $('menu');
if (!btn) btn = el('button', {id:'menu'});
document.querySelector('header').prepend(btn);
if ($('logo')) $('logo').after(btn);
btn.title = btn.ariaLabel = 'Menu';
btn.textContent = mob.matches ? '☰' : 'Menu ▾';
mob.addEventListener('change', () => btn.textContent = mob.matches ? '☰' : 'Menu ▾');
btn.onclick = () => {
  const r = btn.getBoundingClientRect();
  menu.style.top = r.bottom + 6 + 'px';
  menu.style.left = Math.max(6, Math.min(r.left, innerWidth - 200)) + 'px';
  menu.hidden = !menu.hidden;
};
document.addEventListener('pointerdown', e => {
  if (!menu.contains(e.target) && e.target !== btn) menu.hidden = true;
});

// Warn before leaving, because projects aren't saved yet
addEventListener('beforeunload', e => {
  if (media.length || hist.length) { e.preventDefault(); e.returnValue = ''; }
});
})();