(() => {
const PACKS = {
  Smileys:'😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 😉 😊 😇 🥰 😍 🤩 😘 😋 😜 🤪 🤑 🤗 🤭 🤫 🤔 🤐 😏 😒 🙄 😬 😴 🤮 🥵 🥶 🥴 😵 🤯 🤠 🥳 😎 🤓 🧐 😮 😲 🥺 😢 😭 😱 😤 😡 🤬 😈 💀 💩 🤡 👻 👽 🤖',
  Hands:'👍 👎 👌 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ ✋ 🖐️ 👋 👏 🙌 👐 🤲 🤝 🙏 ✍️ 💪 👊 ✊ 🫶 🫵 👀 🧠',
  Love:'❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 💕 💞 💓 💗 💖 💘 💝 💟 💋 💌 💐 🌹 💍 🧸',
  Party:'🎉 🎊 🎈 🎂 🍰 🧁 🎁 🎀 🪅 🎆 🎇 🧨 ✨ 🎃 🎄 🎅 🌙 🕌 🐑 🏆 🥇 🥂 🪩 🎭',
  Animals:'🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐔 🐧 🐦 🦅 🦉 🐺 🐴 🦄 🐝 🦋 🐢 🐍 🐙 🐠 🐬 🐳 🦈 🐘 🦒 🐪',
  Food:'🍎 🍊 🍋 🍌 🍉 🍇 🍓 🍒 🥭 🍍 🥥 🥑 🌽 🌶️ 🍞 🧀 🍗 🍔 🍟 🍕 🌭 🌮 🍜 🍝 🍣 🍦 🍩 🍪 🍫 🍿 ☕ 🍵 🥤 🧃',
  Travel:'🚗 🚕 🚌 🏎️ 🚓 🚑 🚒 🚜 🏍️ 🚲 ✈️ 🚀 🛸 🚁 ⛵ 🚢 🚆 🗺️ 🧭 🏝️ 🏖️ ⛰️ 🏕️ 🏠 🏙️ 🌉 🗽 🗼 🌍 📍',
  Nature:'☀️ 🌤️ ⛅ 🌧️ ⛈️ 🌩️ ❄️ ☃️ 🌪️ 🌈 ⭐ 🌟 💫 ☄️ 🔥 💧 🌊 🌸 🌺 🌻 🌷 🌵 🌴 🌳 🍀 🍁 🍂 🍄',
  Sports:'⚽ 🏀 🏈 ⚾ 🎾 🏐 🏓 🏸 🥊 🥋 ⛳ 🏹 🎣 🛹 🏄 🏊 🚴 🏋️ 🤸 🏃 💃 🕺 🎯 🎳 🎮 🕹️ 🎲 ♟️',
  Objects:'📱 💻 ⌨️ 📷 📸 🎥 🎬 📺 🎙️ 🎧 🎤 🎸 🎹 🥁 🎺 🔔 📣 📢 💡 🔦 💰 💵 💳 💎 👑 🕶️ 👟 👗 🎓 📚 ✏️ 📌 📎 🔒 🔑 ⏰',
  Symbols:'✅ ❌ ❗ ❓ ‼️ ⁉️ 💯 ⚠️ 🚫 🔴 🟢 🔵 🟡 ▶️ ⏸️ ⏩ 🔁 ➡️ ⬅️ ⬆️ ⬇️ ↗️ ↩️ 🆕 🆓 🆒 🔝 🔜 💬 💭 🗯️ 💤 💢 💥 💦 💨 🎵 🎶 ➕ ♾️'
};
const WORDS = [['WOW','#ffe14a'],['OMG','#ff5ca8'],['LOL','#7ee8fa'],['NEW','#a3e635'],['SALE','#ff4d4d'],['HOT','#ff8a00'],['FREE','#a3e635'],['YES!','#4ade80'],['NOPE','#f87171'],['SUBSCRIBE','#ff2d2d'],['LIKE','#60a5fa'],['FOLLOW ME','#c084fc'],['LINK IN BIO','#f9fafb'],['WAIT FOR IT','#ffe14a'],['THE END','#f9fafb'],['BEFORE','#f9fafb'],['AFTER','#a3e635'],['SWIPE UP ⬆','#7ee8fa']];
let pack = 'Smileys';

const basePaint = window.paintText;
window.paintText = t => {
  const x = cv.width / 2 + (t.x || 0), y = cv.height * t.y;
  g.save();
  g.translate(x, y);
  g.rotate((t.rot || 0) * Math.PI / 180);
  g.translate(-cv.width / 2, -y);
  basePaint(t);
  g.restore();
  if (t.sticker && t.id === sel && !playing && !rec) {
    const [w, h] = size(t);
    g.save();
    g.setLineDash([14, 10]); g.lineWidth = 4; g.strokeStyle = '#fff';
    g.strokeRect(x - w / 2, y - h / 2, w, h);
    g.restore();
  }
};

function size(t) {
  g.save();
  g.font = `700 ${t.size}px ${t.font || 'system-ui'}`;
  const w = g.measureText(t.text).width + t.size * .4;
  g.restore();
  return [w, t.size * 1.4];
}

// Drag stickers and text straight on the preview
const basePreview = cv.onpointerdown;
cv.onpointerdown = e => {
  const r = cv.getBoundingClientRect(), k = Math.max(cv.width / r.width, cv.height / r.height);
  const px = (e.clientX - r.left - r.width / 2) * k, py = (e.clientY - r.top - r.height / 2) * k + cv.height / 2;
  const hit = !TF.t.hide && !TF.t.lock && [...P.t].reverse().find(t => {
    if (T < t.start || T >= t.start + len(t)) return false;
    const [w, h] = size(t);
    return Math.abs(px - (t.x || 0)) < w / 2 && Math.abs(py - cv.height * t.y) < h / 2;
  });
  if (!hit) return basePreview(e);
  const before = JSON.stringify(P), x = e.clientX, y = e.clientY, ox = hit.x || 0, oy = hit.y;
  let moved = false;
  sel = hit.id;
  cv.setPointerCapture(e.pointerId);
  cv.onpointermove = v => {
    if (!moved) { hist.push(before); fut = []; moved = true; }
    hit.x = ox + (v.clientX - x) * k;
    hit.y = oy + (v.clientY - y) * k / cv.height;
  };
  cv.onpointerup = cv.onpointercancel = () => { cv.onpointermove = null; ui(); };
  ui();
};

function addSticker(text, extra) {
  edit(() => {
    const c = base({text, sticker:true, size:240, x:0, y:.5, rot:0, color:'#ffffff', font:'system-ui', dur:3, start:T, ...extra});
    P.t.push(c);
    sel = c.id;
  });
  $('lib').classList.remove('open');
}

el('style', {textContent:`
.packs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin-bottom:10px}
.packs button{flex:none;background:#232327;border-radius:20px;padding:5px 12px}
.packs button.on{background:var(--ac);color:#111}
.stickers{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:6px}
.stickers button{aspect-ratio:1;font-size:28px;padding:0;background:#232327;border-radius:10px}
.stickers button:hover{background:#303036;transform:scale(1.08)}
.stickers.words{grid-template-columns:repeat(auto-fill,minmax(110px,1fr))}
.stickers.words button{aspect-ratio:auto;font:800 13px system-ui;padding:12px 4px;color:#111}`}, document.head);

function renderStickers() {
  const box = mob.matches ? document.querySelector('#panel #main') : $('side');
  if (tab !== 'Stickers' || !box) return;
  box.querySelectorAll('.empty, .packs, .stickers').forEach(n => n.remove());
  const chips = el('div', {className:'packs'}, box);
  for (const name of [...Object.keys(PACKS), 'Words'])
    el('button', {textContent:name, className:name === pack ? 'on' : '', onclick:() => {
      const scroll = chips.scrollLeft;
      pack = name;
      ui();
      const next = document.querySelector('.packs');
      if (next) next.scrollLeft = scroll;
    }}, chips);
  const grid = el('div', {className:'stickers' + (pack === 'Words' ? ' words' : '')}, box);
  if (pack === 'Words')
    for (const [word, colour] of WORDS) {
      const b = el('button', {textContent:word, onclick:() => addSticker(word, {size:110, color:'#111111', box:colour})}, grid);
      b.style.background = colour;
    }
  else
    for (const s of PACKS[pack].split(' '))
      el('button', {textContent:s, onclick:() => addSticker(s)}, grid);
}

function extraControls() {
  const f = find();
  const box = mob.matches ? $('insp') : tab === 'Adjust' ? $('side') : null;
  if (f?.k !== 't' || !box) return;
  f.c.x ||= 0;
  f.c.rot ||= 0;
  if (f.c.sticker)
    box.querySelectorAll('label').forEach(l => { if (l.textContent === 'Size') { l.nextSibling.max = 700; l.nextSibling.value = f.c.size; } });
  field(box, 'Horizontal position', f.c, 'x', {type:'range', min:-cv.width / 2, max:cv.width / 2, step:5});
  field(box, 'Rotation', f.c, 'rot', {type:'range', min:-180, max:180, step:1});
}

const baseUi = ui;
ui = function () { baseUi(); renderStickers(); extraControls(); };
ui();
})();