// Klicqq: hero fade + looping video reels (clips from mixkit.co)
(() => {
  const css = document.createElement('style');
  css.textContent = `
    .hero::after{content:"";position:absolute;left:0;right:0;bottom:0;height:220px;z-index:-1;pointer-events:none;
      background:linear-gradient(to bottom,#0e0f0d00,#0e0f0d66 40%,#0e0f0dcc 70%,#0e0f0d)}
    .reel{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .6s}
    .reel.on{opacity:1}`;
  document.head.append(css);

  const base = id => `https://assets.mixkit.co/videos/${id}/${id}`;

  function reel(box, ids) {
    box.style.background = `#171816 url(${base(ids[0])}-thumb-360-0.jpg) center/cover`;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;

    // Two stacked videos so one can fade into the next.
    const videos = [0, 1].map(() => {
      const v = document.createElement('video');
      v.className = 'reel';
      v.muted = true;
      v.playsInline = true;
      v.preload = 'auto';
      box.append(v);
      return v;
    });
    let clip = 0, layer = 0, visible = false;
    const play = v => v.play().catch(() => {});

    const show = () => {
      const v = videos[layer], old = videos[1 - layer];
      v.addEventListener('playing', () => {
        v.classList.add('on');
        old.classList.remove('on');
      }, { once: true });
      v.src = `${base(ids[clip])}-360.mp4`;
      if (visible) play(v);
    };
    const next = () => {
      clip = (clip + 1) % ids.length;
      layer = 1 - layer;
      show();
    };
    videos.forEach(v => {
      v.onended = () => { if (v === videos[layer]) next(); };
      v.onerror = () => { if (v === videos[layer]) setTimeout(next, 1000); };
    });

    show();
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      visible ? play(videos[layer]) : videos[layer].pause();
    }).observe(box);
  }

  // Hero: living room party, pool party, street dance
  reel(document.querySelector('.hero-bg'), [4640, 40105, 51303]);
  // Showcase: friends dancing, home party, friends toasting
  reel(document.querySelector('.stage .clip'), [46874, 4615, 48636]);
})();