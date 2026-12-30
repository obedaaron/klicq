(() => {
const art = body => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const solid = d => `<path d="${d}" style="fill:currentColor;stroke:none"/>`;
const ICONS = {
  Media:art('<path d="M4 3h13v4M4 3v13h3"/><rect x="7" y="7" width="14" height="14" rx="2" style="fill:currentColor"/><path d="M9 18l3.500-4 2.500 2.500 1.500-1.500 3 3z" style="fill:#222226;stroke:none"/>'),
  Audio:art(solid('M10 3l9 3v4l-7-2.300V17.500a3.500 3.500 0 11-2-3.160z')),
  Effects:art('<text x="12" y="18" text-anchor="middle" style="fill:currentColor;stroke:none;font:italic 800 18px system-ui">fx</text>'),
  Text:art(solid('M4 4h16v4h-6v12h-4V8H4z')),
  Stickers:art(solid('M3 3h11v5.200A7 7 0 008.200 14H3zM15 9a6 6 0 110 12 6 6 0 010-12z'))
};
const NAMES = {Media:'Materials', Audio:'Music', Effects:'Fx', Text:'Text', Stickers:'Stickers'};
let grid = false;

el('style', {textContent:`
@media(max-width:800px){
body{grid-template:"head" 52px "stage" minmax(0,1fr) "trans" 46px "tl" 232px "bar" 86px/minmax(0,1fr)}
/* control row: undo, redo, full | play | ratio, grid, add */
body #trans{gap:12px;padding:0 12px}
body #trans #undo{order:1}body #trans #redo{order:2}body #trans #full{order:3;margin:0}
body #trans #m-ratio{order:4;margin-left:auto}body #trans #m-grid{order:5}body #trans #m-add{order:6}
body #trans #mlink,body #mtime,body #plus,body #orb,#in .side{display:none!important}
#trans button{padding:4px}
#full b{display:block;border:1.500px solid currentColor;border-radius:5px;font-size:10px;line-height:15px;padding:0 4px}
#m-grid.on{color:var(--ac)}
/* timeline: ruler, time, layers above the video, audio below */
#in #ruler{height:22px;margin-bottom:22px}
#ruler span{visibility:hidden}
#head-time{top:24px}
#head:before{display:none}
#head{width:2px}
#in .tr{margin:0 0 6px}
#in .tr.o{order:1;height:38px}#in .tr.t{order:2;height:38px}#in .tr.fx{order:3;height:38px}
#in .tr.v:not(.o){order:4;height:40px}#in .tr.a{order:5;height:40px}#in .tr.o.under{order:6}
#in .tr.t .c,#in .tr.fx .c,#in .tr.o .c{line-height:30px;font-size:12px}
#in .tr.a .c{line-height:30px}
/* toolbar cards */
#mbar{gap:8px;padding:0 10px}
body #mbar button{width:60px;height:66px;background:#222226;border-radius:12px;font-weight:500;font-size:10px;color:var(--t)}
body #mbar .backbtn{width:36px;background:#303036}
#lib,#insp{bottom:86px}
}`}, document.head);

const make = (id, label, html, onclick) => el('button', {id, className:'mob', innerHTML:html, title:label, ariaLabel:label, onclick}, $('trans'));
make('m-ratio', 'Change aspect ratio', art('<path d="M7 3v14h14M3 7h14v14"/>'), () => {
  const s = $('ratio');
  s.selectedIndex = (s.selectedIndex + 1) % s.options.length;
  s.dispatchEvent(new Event('change'));
});
make('m-grid', 'Guide grid', art('<path d="M4 4h16v16H4zM9.300 4v16M14.700 4v16M4 9.300h16M4 14.700h16"/>'), () => {
  grid = !grid;
  $('m-grid').classList.toggle('on', grid);
});
make('m-add', 'Add media', art('<path d="M4 4h16v16H4zM12 8v8M8 12h8"/>'), () => { open('Media'); $('file').click(); });

// Guides are only for editing: never in exports or snapshots
let shooting = false;
const baseDraw = draw;
draw = function () {
  baseDraw();
  if (!grid || rec || shooting || !mob.matches) return;
  g.save();
  g.strokeStyle = '#fff9'; g.lineWidth = 3; g.beginPath();
  for (const n of [1, 2]) {
    g.moveTo(cv.width * n / 3, 0); g.lineTo(cv.width * n / 3, cv.height);
    g.moveTo(0, cv.height * n / 3); g.lineTo(cv.width, cv.height * n / 3);
  }
  g.stroke();
  g.restore();
};
const baseSnap = $('snap').onclick;
$('snap').onclick = e => { shooting = true; baseSnap.call($('snap'), e); shooting = false; };

const fullIcon = $('full').innerHTML;
function arrange() {
  $('full').innerHTML = mob.matches ? '<b>Full</b>' : fullIcon;
  const bar = $('mbar');
  if (!mob.matches || !bar || bar.querySelector('.backbtn')) return;
  const scroll = bar.scrollLeft;
  const first = Object.keys(NAMES).map(n => bar.querySelector(`[aria-label="${n}"]`)).filter(Boolean);
  for (const b of first) b.innerHTML = ICONS[b.ariaLabel] + '<span>' + NAMES[b.ariaLabel] + '</span>';
  bar.prepend(...first);
  bar.scrollLeft = scroll;
}

// Phones: track icons on the left, playhead fixed in the middle
el('style', {textContent:`
@media(max-width:800px){
body #in .th{display:grid;grid-template-columns:repeat(3,26px);grid-template-rows:26px;justify-content:center;align-content:center;flex:none}
body #in .th button{grid-row:1;width:26px;height:26px;padding:0}
#in .th [title^="lock"]{grid-column:1}#in .th [title^="mute"]{grid-column:2}#in .th [title^="hide"]{grid-column:3}
#tl{overscroll-behavior:none}
}`}, document.head);

const baseUi = ui;
ui = function () {
  baseUi();
  arrange();
  // leave enough room to scroll the end of the video up to the playhead
  if (mob.matches) $('in').style.width = $('tl').clientWidth + total() * pps + 'px';
};
ui();
})();