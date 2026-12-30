(() => {
const icon = path => `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'><path d='${path}'/></svg>`)}")`;

el('style', {textContent:`
/* 1. Rounded colour clips */
#in .tr{background:transparent}
#in .tr .c{border:2px solid transparent;border-radius:10px;color:#fff;font-weight:700;font-style:italic;text-shadow:none}
#in .tr .c.on{border-color:#fff}
#in .tr .c.t{background-color:#7c5cf0;line-height:22px}
#in .tr .c.sticker{background-color:#e8579f}
#in .tr .c.fx{background-color:#f07b3f;line-height:22px}
#in .tr.o .c.v{background-color:#2bb8ad}
#in .tr .c.a{background-color:#a99cff;background-blend-mode:multiply;color:#1d1452}
#in .tr.v:not(.o) .c.v{background-color:#26262b;background-size:auto 100%;border-radius:6px;text-shadow:0 0 4px #000}
#in .c.t::before,#in .c.a::before,#in .tr.o .c.v::before,#in .c.fx::before{content:"";display:inline-block;width:13px;height:13px;margin-right:6px;vertical-align:-2px;background:currentColor;-webkit-mask:var(--icon) center/contain no-repeat;mask:var(--icon) center/contain no-repeat}
#in .c.t{--icon:${icon('M5 5h14M12 5v14')}}
#in .c.sticker{--icon:${icon('M12 3a9 9 0 109 9l-9-9v6a3 3 0 003 3h6')}}
#in .c.a{--icon:${icon('M9 18V5l10-2v13M6 15a3 3 0 100 6 3 3 0 000-6M16 13a3 3 0 100 6 3 3 0 000-6')}}
#in .tr.o .c.v{--icon:${icon('M4 4h16v16H4zM10 9l5 3-5 3z')}}
#in .c.fx{--icon:${icon('M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z')}}

/* 2. Tick ruler and time on the playhead */
#in #ruler{background:repeating-linear-gradient(90deg,#55555e 0 1px,transparent 1px 8px) left bottom/100% 6px no-repeat,var(--panel)}
#ruler span{border:0}
#head-time{position:absolute;top:26px;left:50%;transform:translateX(-50%);background:var(--panel);color:#fff;font:700 10px system-ui;font-variant-numeric:tabular-nums;padding:2px 6px;border-radius:6px;white-space:nowrap;pointer-events:none}`}, document.head);

function theme() {
  document.querySelectorAll('.tr.t .c').forEach((d, i) => d.classList.toggle('sticker', !!P.t[i]?.sticker));
  if ($('head') && !$('head-time')) el('span', {id:'head-time', textContent:fmt(T)}, $('head'));
}

(function tick() {
  const label = $('head-time');
  if (label && label.textContent !== fmt(T)) label.textContent = fmt(T);
  requestAnimationFrame(tick);
})();

const baseUi = ui;
ui = function () { baseUi(); theme(); };
ui();
})();