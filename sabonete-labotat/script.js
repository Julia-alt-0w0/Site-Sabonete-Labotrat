(() => {
    const WORDS = ['Actine', 'Limpa', 'Pura', 'Fresh'];
    const BG = ['#5CCFC6', '#69B9EE', '#86D9C0', '#4DBFD9'];
    const IMG = 'img/sabonete-facial.png';
    // [x, y, largura, desfocada?]
    const PROPS = [[412,148,100,0],[960,176,140,0],[308,364,132,0],[316,544,164,0],[1266,458,90,0],[1076,580,148,0],[-20,560,290,1],[1272,40,200,1]];
    const FACTOR = { word: .40, shadow: .30, hero: .15, props: .55, corner: .75 };
    const COVER = [[0,0],[.031,.006],[.134,.012],[.206,.023],[.278,.047],[.34,.07],[.412,.105],[.485,.158],[.546,.246],[.583,.55],[.62,.825],[.69,.9],[.79,.94],[.85,.956],[.93,.975],[1,1]];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const slider = document.getElementById('slider');
    const stage = document.getElementById('stage');
    const tabsEl = document.getElementById('tabs');
    const ul = document.getElementById('ul');
    const ctx = document.createElement('canvas').getContext('2d');

    let u = 1, mobile = false, cur = 0, busy = false, last = 0;
    const rnd = (a, b) => a + Math.random() * (b - a);

    // ---- monta slides e abas
    const slides = WORDS.map((w, i) => {
        const el = document.createElement('section');
        el.className = 'slide' + (i === 0 ? ' on' : '');
        el.style.background = BG[i];
        el.style.zIndex = i === 0 ? 2 : 0;
        const frame = document.createElement('div'); frame.className = 'frame';
        const mk = (cls, html = '') => { const d = document.createElement('div'); d.className = 'layer ' + cls; d.innerHTML = html; frame.appendChild(d); return d; };
        const word = mk('wordL', `<div class="word">${w}</div>`);
        const shadow = mk('shadowL', '<div class="shadow"></div>');
        const hero = mk('hero', `<img src="${IMG}" alt="${i ? '' : 'Sabonete Facial Antiacne Labotrat'}" draggable="false">`);
        const prop = (p) => `<div class="prop" style="left:calc(${p[0]}*var(--u));top:calc(${p[1]}*var(--u));width:calc(${p[2]}*var(--u));height:calc(${p[2]}*var(--u))"><i style="--d:${rnd(3.2,5).toFixed(2)}s;--dl:-${rnd(0,4).toFixed(2)}s"></i></div>`;
        const props = mk('props', PROPS.filter(p => !p[3]).map(prop).join(''));
        const corner = mk('corner', PROPS.filter(p => p[3]).map(prop).join(''));
        el.appendChild(frame); stage.appendChild(el);

        const b = document.createElement('button');
        b.textContent = w;
        b.addEventListener('click', () => { touch(); go(i, i > cur ? 1 : -1); });
        tabsEl.appendChild(b);
        return { el, frame, wordEl: word.firstChild, layers: { word, shadow, hero, props, corner } };
    });
    const tabs = [...tabsEl.querySelectorAll('button')];

    // ---- escala e palavras
    function measure() {
        const w = slider.clientWidth, h = slider.clientHeight;
        mobile = w <= 820 || h > w;
        u = mobile ? Math.max(.1, Math.min(w / 640, (h - 200) / 620)) : Math.min(w / 1440, h / 900);
        slider.style.setProperty('--u', u + 'px');
        slider.style.setProperty('--fy', (mobile ? 8 : 0) + 'px');
        ctx.font = '700 100px Poppins';
        const vis = Math.min(1440, w / u);
        const limit = mobile ? vis * .92 : 1330, target = mobile ? limit : 1400;
        slides.forEach((s, i) => {
            const m = ctx.measureText(WORDS[i]);
            const ink100 = Math.abs(m.actualBoundingBoxLeft) + m.actualBoundingBoxRight;
            const n = WORDS[i].length - 1;
            let F = 445, ls = .005;
            if (ink100 * F / 100 + ls * F * n > limit) { ls = -.035; F = Math.min(445, target / (ink100 / 100 + ls * n)); }
            const top = 403.5 + .698 * F / 2 - .85 * F;
            Object.assign(s.wordEl.style, { fontSize: F * u + 'px', letterSpacing: ls + 'em', top: top * u + 'px' });
        });
        placeUnderline();
    }
    function placeUnderline() {
        const t = tabs[cur];
        ul.style.width = t.offsetWidth + 'px';
        ul.style.transform = `translateX(${t.offsetLeft}px)`;
    }

    // ---- transição
    const cover = (t) => {
        for (let i = 1; i < COVER.length; i++) if (t <= COVER[i][0]) {
            const [t0, c0] = COVER[i - 1], [t1, c1] = COVER[i];
            const x = (t - t0) / (t1 - t0);
            return c0 + (c1 - c0) * x * x * (3 - 2 * x);
        }
        return 1;
    };
    const place = (s, fn) => Object.entries(s.layers).forEach(([k, l]) => l.style.transform = fn(k) ? `translateX(${fn(k)}px)` : '');

    function go(to, dir) {
        if (busy || to === cur) return;
        tabs.forEach((b, i) => b.toggleAttribute('aria-current', i === to));
        const A = slides[cur], B = slides[to];
        const from = cur;
        if (reduced) {
            A.el.classList.remove('on'); B.el.classList.add('on'); B.el.style.zIndex = 2; A.el.style.zIndex = 0;
            cur = to; placeUnderline(); return;
        }
        busy = true; cur = to; placeUnderline();
        B.el.classList.add('on'); B.el.style.zIndex = 1; A.el.style.zIndex = 2;
        const FW = A.frame.offsetWidth, t0 = performance.now();
        const tick = (now) => {
            const t = (now - t0) / 970, c = t >= 1 ? 1 : cover(t);
            A.el.style.clipPath = dir > 0 ? `inset(0 ${c * 100}% 0 0)` : `inset(0 0 0 ${c * 100}%)`;
            place(A, () => -dir * c * .14 * FW);
            const x = Math.min(1, Math.max(0, (t - .5) / .42)), k = 1 - (1 - x) * (1 - x);
            place(B, (l) => dir * (1 - k) * FACTOR[l] * FW);
            if (t < 1) return requestAnimationFrame(tick);
            A.el.classList.remove('on'); A.el.style.clipPath = ''; A.el.style.zIndex = 0; place(A, () => 0);
            place(B, () => 0); B.el.style.zIndex = 2; busy = false;
        };
        requestAnimationFrame(tick);
    }
    const next = () => go((cur + 1) % slides.length, 1);
    const prev = () => go((cur - 1 + slides.length) % slides.length, -1);
    const touch = () => { last = Date.now(); };

    // ---- controles
    document.getElementById('next').addEventListener('click', () => { touch(); next(); });
    document.getElementById('prev').addEventListener('click', () => { touch(); prev(); });
    addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { touch(); next(); }
        if (e.key === 'ArrowLeft') { touch(); prev(); }
    });
    let sx = 0, sy = 0;
    stage.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
    stage.addEventListener('pointerup', (e) => {
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { touch(); dx < 0 ? next() : prev(); }
    });
    setInterval(() => { if (!document.hidden && Date.now() - last > 6000) next(); }, 2600);
    addEventListener('resize', measure);

    // ---- abertura
    tabs[0].setAttribute('aria-current', 'true');
    measure();
    document.fonts.ready.then(() => {
        measure();
        if (reduced) return;
        const ease = 'cubic-bezier(0.22, 0.8, 0.3, 1)', FW = slides[0].frame.offsetWidth;
        Object.entries(slides[0].layers).forEach(([k, l]) =>
            l.animate([{ transform: `translateX(${FACTOR[k] * FW}px)` }, { transform: 'translateX(0)' }], { duration: 900, easing: ease, fill: 'backwards' }));
        [...document.querySelectorAll('[data-rise]')].forEach((el) => {
            const order = { logo: 250, tabs: 330, account: 410, prev: 490, shop: 570, next: 650 };
            const key = Object.keys(order).find(k => el.classList.contains(k));
            el.animate([{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], { duration: 1000, delay: order[key], easing: ease, fill: 'backwards' });
        });
    });
})();