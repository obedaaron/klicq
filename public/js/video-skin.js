(() => {
Object.assign(I, {
  Stickers:'M12 3a9 9 0 109 9l-9-9M12 3v6a3 3 0 003 3h6',
  Transitions:'M4 6l8 6-8 6zM20 6l-8 6 8 6z',
  Filters:'M9 4a5 5 0 100 10A5 5 0 009 4M15 10a5 5 0 100 10 5 5 0 000-10',
  Pointer:'M6 3l12 10h-7l-5 6z',
  Mic:'M9 4h6v9H9zM6 11a6 6 0 0012 0M12 17v4',
  Magnet:'M6 4v8a6 6 0 0012 0V4M6 8h4M14 8h4',
  Link:'M10 8H7a4 4 0 000 8h3M14 8h3a4 4 0 010 8h-3M8 12h8',
  'Preview axis':'M3 6h18v12H3zM12 3v18'
});

const soon = (name, parent) => el('button', {innerHTML:svg(name), title:name + ' (coming soon)', ariaLabel:name, className:'soon'}, parent);

const head = document.querySelector('header');
head.prepend(
  el('span', {id:'logo', textContent:'Video editor'}),
  el('button', {id:'menu', textContent:'Menu ▾', title:'Coming soon'})
);
head.insertBefore(el('button', {id:'keys', textContent:'Shortcuts',
  onclick:() => alert('Space: play or pause\nS: split\nDelete: remove clip')}), $('exp'));

const tc = el('span', {id:'tc'});
$('trans').prepend(tc);
const placeRatio = () => mob.matches
  ? head.insertBefore($('ratio'), $('keys'))
  : $('trans').insertBefore($('ratio'), $('full'));
mob.addEventListener('change', placeRatio);
placeRatio();

const code = s => {
  const f = Math.floor(s * 30 + 1e-6);
  return [f / 108000, f / 1800 % 60, f / 30 % 60, f % 30]
    .map(n => String(Math.floor(n)).padStart(2, '0')).join(':');
};
(function tick() {
  tc.innerHTML = `<b>${code(T)}</b> / ${code(total())}`;
  requestAnimationFrame(tick);
})();

const zoomer = el('input', {id:'zoomer', type:'range', min:10, max:200, ariaLabel:'Timeline zoom',
  onchange:e => { pps = +e.target.value; ui(); }});

let query = '';

function skinNav() {
  const nav = $('nav'), b = {};
  [...nav.children].forEach(n => b[n.textContent] = n);
  b.Fades.innerHTML = svg('Transitions') + 'Transitions';
  for (const n of ['Stickers', 'Filters'])
    b[n] = el('button', {innerHTML:svg(n) + n, className:tab === n ? 'on' : '', onclick:() => open(n)});
  nav.append(b.Media, b.Audio, b.Text, b.Stickers, b.Effects, b.Fades, b.Filters);
}

function skinPanel() {
  const box = $('panel'), main = el('div', {id:'main'});
  main.append(...box.childNodes);
  box.append(main);

  if (tab === 'Stickers' || tab === 'Filters') {
    main.querySelectorAll('.grid, p').forEach(n => n.remove());
    el('div', {className:'empty', textContent:tab + ' are coming soon'}, main);
    return;
  }
  if (tab !== 'Media' && tab !== 'Audio') return;

  const rail = el('div', {id:'rail'});
  box.prepend(rail);
  el('button', {textContent:'Local', className:'on'}, rail);
  el('button', {textContent:'Import', onclick:() => $('file').click()}, rail);
  el('button', {textContent:'Library', title:'Coming soon', className:'soon'}, rail);

  const grid = main.querySelector('.grid');
  const list = media.map((m, i) => ({m, i})).filter(x => (x.m.type === 'audio') === (tab === 'Audio'));
  const filter = () => [...grid.children].forEach((t, n) =>
    t.hidden = !list[n].m.name.toLowerCase().includes(query.toLowerCase()));

  grid.before(el('input', {id:'search', type:'search', placeholder:'Search material', value:query,
    oninput:e => { query = e.target.value; filter(); }}));

  [...grid.children].forEach((tile, n) => {
    const {m, i} = list[n];
    if (P.v.concat(P.a).some(c => c.m === i))
      el('em', {className:'badge added', textContent:'Added'}, tile);
    if (m.type !== 'image')
      el('em', {className:'badge dur', textContent:fmt(m.dur).slice(0, 5)}, tile);
  });
  if (!list.length) el('div', {className:'empty', textContent:'Imported files show here'}, main);

  filter();
}

function skinTools() {
  if (mob.matches) return;
  const bar = $('tools'), zoomOut = bar.querySelector('.zoom'), zoomIn = bar.lastElementChild;
  bar.prepend(soon('Pointer'));
  ['Mic', 'Magnet', 'Link', 'Preview axis'].forEach((n, i) => {
    const b = soon(n, bar);
    if (!i) b.style.marginLeft = 'auto';
    bar.insertBefore(b, zoomOut);
  });
  zoomOut.classList.remove('zoom');
  zoomer.value = pps;
  bar.insertBefore(zoomer, zoomIn);
}

function skinClips() {
  document.querySelectorAll('.tr.v .c').forEach((d, i) =>
    d.firstChild.textContent += '   ' + code(len(P.v[i])));
}

const baseUi = ui;
const nav = $('nav');
let side = 'Audio';

function renderDesktop() {
  if (tab !== 'Media') side = tab;
  if (side === 'Adjust' && !find()) side = 'Audio';

  tab = 'Media';
  baseUi();
  skinPanel();
  const mediaNodes = [...$('panel').childNodes];
  mediaNodes.forEach(n => n.remove());

  tab = side;
  baseUi();
  skinNav();
  skinPanel();
  nav.querySelectorAll('button').forEach(b => { if (b.textContent === 'Media') b.remove(); });
  if (find())
    el('button', {innerHTML:svg('Adjust') + 'Adjust', className:side === 'Adjust' ? 'on' : '',
      onclick:() => open('Adjust')}, nav);

  const insp = $('insp'), content = el('div', {id:'side'});
  if (side === 'Adjust') content.append(...[...insp.children].filter(n => !n.matches('.mo, h2')));
  else content.append(...$('panel').childNodes);
  insp.replaceChildren(nav, content);
  $('panel').replaceChildren(...mediaNodes);
}

ui = function () {
  $('lib').prepend(nav);
  if (mob.matches) {
    if (tab === 'Adjust') tab = 'Media';
    baseUi();
    skinNav();
    skinPanel();
    $('insp').querySelector('h2').textContent = 'Adjust';
  } else renderDesktop();
  skinTools();
  skinClips();
};
$('name').addEventListener('change', () => ui());
ui();
})();

// Drag the playhead: grab the line, the ruler or an empty part of a track
$('tl').addEventListener('pointerdown', e => {
  if (mob.matches || e.button || !e.target.matches('#head, #ruler, #ruler span, .tr, #in')) return;
  const tl = $('tl'), box = tl.getBoundingClientRect();
  if (e.clientY > box.top + tl.clientHeight) return; // scrollbar
  e.preventDefault();
  stop();
  const seek = v => {
    if (v.clientX > box.right - 30) tl.scrollLeft += 15;
    if (v.clientX < box.left + off() + 20) tl.scrollLeft -= 15;
    const x = v.clientX - $('in').getBoundingClientRect().left - off();
    T = Math.max(0, Math.min(total(), x / pps));
  };
  const end = () => {
    removeEventListener('pointermove', seek);
    removeEventListener('pointerup', end);
    removeEventListener('pointercancel', end);
  };
  addEventListener('pointermove', seek);
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
  seek(e);
});