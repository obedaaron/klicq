(() => {
Object.assign(I, {
  Close:'M5 5l14 14M19 5L5 19',
  Search:'M10 4a6 6 0 100 12 6 6 0 000-12M15 15l5 5',
  Edit:'M6 4a3 3 0 100 6 3 3 0 000-6M6 14a3 3 0 100 6 3 3 0 000-6M8.5 9L20 18M8.5 15L20 6',
  Note:'M10 18V4l7 4M7 15a3 3 0 100 6 3 3 0 000-6',
  Overlay:'M4 4h16v16H4zM7 16l4-5 3 3 2-2 2 4',
  Captions:'M3 5h18v14H3zM7 11h10M7 15h6',
  Generate:'M3 6h6l2 2h8v4M3 6v13h9M17 14v6M14 17h6',
  Avatar:'M5 3h14v18H5zM12 7a3 3 0 100 6 3 3 0 000-6M8 18c1-4 7-4 8 0',
  Ratio:'M7 3v14h14M3 7h14v14',
  Extract:'M4 6h6l2 2h8v11H4zM12 11v5M10 14l2 2 2-2',
  Sparkle:'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z',
  Chevron:'M15 5l-7 7 7 7'
});

const toast = el('div', {id:'toast', className:'mob', hidden:true}, document.body);
let timer, menu = 'root';
const soon = name => () => {
  toast.textContent = name + ' is coming soon';
  toast.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => toast.hidden = true, 1600);
};
const btn = (icon, label, onclick, parent, cls = '') =>
  el('button', {innerHTML:svg(icon) + (label ? '<span>' + label + '</span>' : ''),
    ariaLabel:label || icon, onclick, className:cls}, parent);
const closeSheets = () => ['lib', 'insp'].forEach(id => $(id).classList.remove('open'));
const pick = type => { $('file').accept = type; $('file').click(); };
const selectClip = () => {
  if (find()) return true;
  const c = at('v') || P.v[0];
  if (!c) { open('Media'); return false; }
  sel = c.id;
  return true;
};

const head = document.querySelector('header');
const x = btn('Close', '', () => { closeSheets(); menu = 'root'; sel = null; ui(); }, null, 'mob');
const search = btn('Search', '', soon('Search'), null, 'mob');
head.prepend(x, search);
head.insertBefore(el('button', {id:'res', className:'mob', textContent:'1080p ▾', onclick:soon('Export quality')}), $('exp'));
btn('Overlay', '', soon('Preview overlay'), $('trans'), 'mob').id = 'mlink';

const mtime = el('div', {id:'mtime', className:'mob'}, document.body);
btn('Plus', '', () => open('Media'), document.body, 'mob').id = 'plus';
btn('Sparkle', '', soon('AI assistant'), document.body, 'mob').id = 'orb';
const mbar = el('div', {id:'mbar', className:'mob'}, document.body);

const short = s => fmt(s).slice(0, 5);
(function tick() {
  if (mob.matches) mtime.innerHTML = `<b>${short(T)}</b> / ${short(total())}`;
  requestAnimationFrame(tick);
})();

function placeHistory() {
  if (mob.matches) $('trans').append($('undo'), $('redo'));
  else {
    head.insertBefore($('undo'), $('res'));
    head.insertBefore($('redo'), $('res'));
  }
}

function go(next) { menu = next; closeSheets(); mbar.scrollLeft = 0; ui(); }

function renderBar() {
  const scroll = mbar.scrollLeft;
  mbar.innerHTML = '';
  const item = (icon, label, fn, badge) => {
    const b = btn(icon, label, fn, mbar);
    if (badge) el('em', {textContent:badge}, b);
  };
  const sheet = name => () => { if (selectClip()) open(name); };
  const adjust = () => {
    if (!selectClip()) return;
    ui(); $('lib').classList.remove('open'); $('insp').classList.toggle('open');
  };

  if (menu !== 'root') btn('Chevron', '', () => go('root'), mbar, 'backbtn');

  if (menu === 'root') {
    item('Edit', 'Edit', () => { if (selectClip()) go('edit'); });
    item('Note', 'Audio', () => go('audio'));
    item('Text', 'Text', () => open('Text'));
    item('Effects', 'Effects', sheet('Effects'));
    item('Overlay', 'Overlay', soon('Overlay'));
    item('Captions', 'Captions', soon('Captions'));
    item('Filters', 'Filters', () => open('Filters'));
    item('Adjust', 'Adjust', adjust);
    item('Stickers', 'Stickers', () => open('Stickers'));
    item('Generate', 'Generate media', soon('Generate media'), 'AI');
    item('Avatar', 'AI avatar', soon('AI avatar'), '◆');
    item('Ratio', 'Aspect ratio', () => go('ratio'));
    item('Transitions', 'Transitions', sheet('Fades'));
    item('Media', 'Media', () => open('Media'));
    item('Loop', loopOn ? 'Loop on' : 'Loop', () => { $('loop').click(); ui(); });
    item('Snapshot', 'Snapshot', () => $('snap').click());
  } else if (menu === 'edit') {
    for (const n of ['Split','Trim start','Trim end','Delete','Duplicate','Move left','Move right','Rotate','Flip'])
      item(n, n, () => { if (selectClip()) TOOLS[n](); });
    item('Ken Burns', 'Ken Burns', () => { if (selectClip()) act((l, i, c) => c.kb = !c.kb); });
    item('Adjust', 'Speed & volume', adjust);
  } else if (menu === 'audio') {
    item('Extract', 'Extract', soon('Extract audio'), 'Free');
    item('Note', 'Sounds', () => open('Audio'));
    item('Stickers', 'Sound FX', soon('Sound FX'));
    item('Mic', 'Record', soon('Record'));
    item('Audio', 'Audio generator', soon('Audio generator'), 'AI');
    item('Text', 'Text to audio', soon('Text to audio'), 'AI');
  } else {
    for (const o of $('ratio').options)
      item('Ratio', o.text, () => {
        $('ratio').value = o.value;
        $('ratio').dispatchEvent(new Event('change'));
      });
  }
  mbar.scrollLeft = scroll;
}

function renderTimeline() {
  const video = document.querySelector('.tr.v'), audio = document.querySelector('.tr.a');
  const left = off() - 176;
  const muted = P.v.length && P.v.every(c => c.vol === 0);
  const side = (n, icon, label, fn, cls) => {
    const b = btn(icon, label, fn, video, 'mob side ' + cls);
    b.style.left = left + n * 58 + 'px';
    return b;
  };
  side(0, muted ? 'Muted' : 'Sound', muted ? 'Unmute' : 'Mute clip',
    () => edit(() => P.v.forEach(c => c.vol = muted ? 1 : 0)), '');
  side(1, 'Edit', 'AI clipper', soon('AI clipper'), 'new');
  const cover = side(2, 'Overlay', 'Cover', soon('Cover'), 'cover');
  if (P.v.length) cover.style.backgroundImage = `url(${media[P.v[0].m].thumb})`;

  if (!P.a.length) {
    const b = btn('Plus', 'Add audio', () => { open('Audio'); pick('audio/*'); }, audio, 'mob');
    b.id = 'addaudio';
    b.style.left = off() + 'px';
  }
}

$('file').addEventListener('change', () =>
  setTimeout(() => $('file').accept = 'video/*,audio/*,image/*'));

const baseUi = ui;
ui = function () {
  baseUi();
  placeHistory();
  if (!mob.matches) return;
  renderBar();
  renderTimeline();
};
ui();
})();