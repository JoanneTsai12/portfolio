{
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* page fade in */
  requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add('ready')));
  addEventListener('pageshow', e => { if (e.persisted) { body.classList.remove('leaving'); body.classList.add('ready'); } });

  /* page fade out on internal links to other pages */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || reduce || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
    const href = a.getAttribute('href');
    if (!/^[\w-]+\.html(#[\w-]*)?$/.test(href)) return;
    const [file] = href.split('#');
    const here = location.pathname.split('/').pop() || 'index.html';
    if (file === here) return;
    e.preventDefault();
    body.classList.add('leaving');
    setTimeout(() => { location.href = href; }, 380);
  });

  /* nav shadow */
  const top = document.querySelector('.top');
  const onScroll = () => top && top.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* hero cursor trail: soft light smears that drift and fade on the milk-tea background */
  const tb = document.querySelector('.banner'), cv = tb && tb.querySelector('.trail');
  if (cv && !reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const ctx = cv.getContext('2d'), ps = [];
    let w = 0, h = 0, dpr = 1, last = null, raf = 0;
    const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); w = tb.clientWidth; h = tb.clientHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener('resize', size);
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.x += p.vx; p.y += p.vy; p.vx *= .94; p.vy *= .94; p.r += (p.R - p.r) * .06; p.a *= .962;
        if (p.a < .01) { ps.splice(i, 1); continue; }
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, `rgba(255,255,255,${Math.min(p.a, 1)})`); g.addColorStop(.5, `rgba(255,252,246,${p.a * .55})`); g.addColorStop(1, 'rgba(255,252,246,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
      raf = ps.length ? requestAnimationFrame(tick) : 0;
    };
    tb.addEventListener('pointermove', e => {
      const r = tb.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (last) {
        const dx = x - last.x, dy = y - last.y, d = Math.hypot(dx, dy), n = Math.min(Math.ceil(d / 14), 12);
        for (let k = 1; k <= n; k++) {
          const t = k / n;
          ps.push({ x: last.x + dx * t, y: last.y + dy * t, vx: dx * .04 + (Math.random() - .5) * .6, vy: dy * .04 + (Math.random() - .5) * .6, r: 14, R: 54 + Math.random() * 40 + Math.min(d, 80) * .35, a: .9 });
        }
        if (ps.length > 260) ps.splice(0, ps.length - 260);
      }
      last = { x, y };
      if (!raf) raf = requestAnimationFrame(tick);
    });
    tb.addEventListener('pointerleave', () => { last = null; });
  }


  /* reveal on scroll */
  const revealer = new IntersectionObserver(es => {
    es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); revealer.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  document.querySelectorAll('[data-r]').forEach((el, i) => {
    const d = el.dataset.r; if (d) el.style.transitionDelay = d + 'ms';
    revealer.observe(el);
  });

  /* filters: <div class="filters" data-target="#id"> with buttons data-f */
  document.querySelectorAll('.filters[data-target]').forEach(group => {
    const box = document.querySelector(group.dataset.target);
    const btns = [...group.querySelectorAll('button')];
    const apply = f => {
      btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
      box.querySelectorAll('[data-cat]').forEach(el => {
        const show = f === 'all' || el.dataset.cat.split(' ').includes(f);
        el.classList.toggle('hide', !show);
        if (show) { el.classList.remove('in'); requestAnimationFrame(() => el.classList.add('in')); }
      });
    };
    btns.forEach(b => b.addEventListener('click', () => apply(b.dataset.f)));
  });

  /* project index hover thumb follows cursor */
  document.querySelectorAll('.pindex a').forEach(a => {
    const t = a.querySelector('.thumb');
    if (t) a.addEventListener('mousemove', e => { t.style.left = e.clientX + 'px'; t.style.top = e.clientY + 'px'; });
  });

  /* journey map: <div class="journey" data-j='{"stages":[],"action":[[]],"opp":[[]],"emo":[[x,y,"label",low]]}'> */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  document.querySelectorAll('.journey[data-j]').forEach(box => {
    const d = JSON.parse(box.dataset.j), n = d.stages.length, lb = d.labels || ['Steps', 'Action', 'Emotion', 'Opportunities'];
    box.style.setProperty('--n', n);
    const list = arr => '<ul>' + arr.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>';
    const fy = y => .14 + (1 - y) * .72;
    const pts = d.emo.map(([x, y]) => [x / n * 1000, fy(y) * 220]);
    let path = 'M' + pts[0].join(',');
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      path += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
    }
    const area = path + ` L${pts[pts.length - 1][0]},220 L${pts[0][0]},220 Z`;
    const grid = d.stages.slice(1).map((_, i) => `<i class="grid" style="left:${(i + 1) / n * 100}%"></i>`).join('');
    const dots = d.emo.map(([x, y, t, low]) => `<i class="dot" style="left:${x / n * 100}%;top:${fy(y) * 100}%"></i><span class="tip${low ? ' low' : ''}" style="left:${x / n * 100}%;top:${fy(y) * 100}%">${esc(t)}</span>`).join('');
    box.innerHTML =
      `<div class="jrow st"><div>${lb[0]}</div>${d.stages.map(s => '<div>' + esc(s) + '</div>').join('')}</div>` +
      `<div class="jrow"><div>${lb[1]}</div>${d.action.map(a => '<div>' + list(a) + '</div>').join('')}</div>` +
      `<div class="jrow emo"><div>${lb[2]}</div><div class="curve">${grid}<svg viewBox="0 0 1000 220" preserveAspectRatio="none" aria-hidden="true"><path class="area" d="${area}"/><path class="line" d="${path}" fill="none" vector-effect="non-scaling-stroke"/></svg>${dots}</div></div>` +
      `<div class="jrow"><div>${lb[3]}</div>${d.opp.map(a => '<div>' + list(a) + '</div>').join('')}</div>`;
  });

  /* lightbox for [data-lb] (img inside, data-title, data-sub) */
  const items = [...document.querySelectorAll('[data-lb]')];
  if (items.length) {
    const lb = document.createElement('div');
    lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Image viewer');
    lb.innerHTML = '<div class="bar"><span class="count"></span><button class="btn close" aria-label="Close">✕</button></div>' +
      '<div class="stagebox"><img alt=""></div>' +
      '<div class="foot"><div><b></b><small></small></div><div class="nav"><button class="btn prev" aria-label="Previous">←</button><button class="btn nextb" aria-label="Next">→</button></div></div>';
    body.appendChild(lb);
    const img = lb.querySelector('img'), cnt = lb.querySelector('.count'), tt = lb.querySelector('.foot b'), st = lb.querySelector('.foot small');
    let list = [], idx = 0, last = null;
    const visible = () => items.filter(el => !el.closest('.hide') && el.dataset.lb === (list[0] && list[0].dataset.lb));
    const show = i => {
      idx = (i + list.length) % list.length;
      const el = list[idx], src = el.querySelector('img');
      img.classList.remove('ready');
      img.onload = () => img.classList.add('ready');
      img.src = src.currentSrc || src.src; img.alt = src.alt;
      tt.textContent = el.dataset.title || src.alt || '';
      st.textContent = el.dataset.sub || '';
      cnt.textContent = (idx + 1) + ' / ' + list.length;
      if (img.complete) img.classList.add('ready');
    };
    const open = el => {
      last = el; list = [el]; list = visible(); show(list.indexOf(el));
      lb.classList.add('open'); body.style.overflow = 'hidden'; lb.querySelector('.close').focus();
    };
    const close = () => { lb.classList.remove('open'); body.style.overflow = ''; if (last) last.focus(); };
    items.forEach(el => {
      el.setAttribute('tabindex', el.tabIndex >= 0 ? el.tabIndex : 0);
      el.setAttribute('role', el.getAttribute('role') || 'button');
      el.addEventListener('click', () => open(el));
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(el); } });
    });
    lb.querySelector('.close').onclick = close;
    lb.querySelector('.prev').onclick = () => show(idx - 1);
    lb.querySelector('.nextb').onclick = () => show(idx + 1);
    lb.addEventListener('click', e => { if (e.target.classList.contains('stagebox')) close(); });
    addEventListener('keydown', e => {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
  }

  /* footer year */
  document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());
}
