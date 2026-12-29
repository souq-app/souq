// Souq opening (the approved one): two map pins stand in their places, a line and a pulse join them, they turn into each
// other and that is the S; SOUQ comes under it, then both settle in the header while the app rises behind them.
// Plays once each time the app is opened (not on a refresh), a tap skips it, and it stays off for people who asked for less motion.
(() => {
  let seen = true; try { seen = !!sessionStorage.getItem('souq.opening'); sessionStorage.setItem('souq.opening', '1'); } catch (e) { }
  if (seen || (innerWidth >= 1024 && /^#(l|r|go)\//.test(location.hash)) || matchMedia('(prefers-reduced-motion: reduce)').matches) return; // on a computer an ad opened in its own tab shows at once
  let mode; try { mode = JSON.parse(localStorage.getItem('souq_state_v2'))?.settings?.theme; } catch (e) { }
  const dark = mode === 'dark' || (mode !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  const PI = Math.PI, LIME = '#d4f53c', BG = dark ? '#0a0a0b' : '#deded8', GO = 2.66, DUR = 3.94, Z = .9; let tone = LIME; // tone: by day the logo turns black on its way up, as it is in the header. GO: the still logo waits here until the app behind is ready
  const S = 'M-49.267 -153.712L100.145 -153.715A26 26 0 0 1 118.127 -108.937L49.820 -43.528A15 15 0 0 0 58.567 -17.780A86 86 0 0 1 49.267 153.712L-100.145 153.715A26 26 0 0 1 -118.127 108.937L-49.820 43.528A15 15 0 0 0 -58.567 17.780A86 86 0 0 1 -49.267 -153.712Z', SP = new Path2D(S), DP = new Path2D(S + 'M-21.331 -69.697A130.08 130.08 0 0 0 59.747 41.752A28 28 0 1 1 21.331 69.697A130.08 130.08 0 0 0 -59.747 -41.752A28 28 0 1 1 -21.331 -69.697Z');
  const DOT = 28, AX = 83.738, ANG = 0.94184, NR = 130.083, NH = 134.083, NX = 68.906, SW = 495;
  const cl = x => Math.min(1, Math.max(0, x)), seg = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, p) => a + (b - a) * p;
  const inOut = x => x < .5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2, inn = x => x ** 3;
  const spring = (t, f, d) => t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(f * t);
  const neck = p => { const q = new Path2D(), tip = NX * (1 - p); for (const e of [1, -1]) { const a = [], n = 40; for (let i = 0; i <= n; i++) { const x = mix(NX, tip, i / n), w = (NH - Math.sqrt(NR * NR - x * x)) * (p >= 1 ? 1 : Math.sqrt(1 - (i / n) ** 4)); a.push([x * e, w]) } a.forEach(([x, w], i) => q[i ? 'lineTo' : 'moveTo'](x, w)); a.reverse().forEach(([x, w]) => q.lineTo(x, -w)); q.closePath() } return q };
  const disc = (o, x, y, r) => { if (r > 0) { o.beginPath(); o.arc(x, y, r, 0, 7); o.fill() } };
  const tail = (o, f, n, r) => { o.strokeStyle = LIME; o.lineCap = 'round'; let a = f(0); if (!a) return; disc(o, a[0], a[1], r); for (let i = 1; i < n; i++) { const b = f(i); if (!b) break; o.lineWidth = 2 * r * (1 - i / n); o.beginPath(); o.moveTo(...a); o.lineTo(...b); o.stroke(); a = b } };
  const at = (o, x, y, s, r, f, sx = 1, sy = 1) => { o.save(); o.translate(x, y); o.scale(s * sx, s * sy); o.rotate(r); f(); o.restore() };
  const LET = [['M79 17C71 6 57 0 41 0C18 0 3 11 3 27C3 44 20 48 42 51C65 54 82 59 82 75C82 91 65 100 42 100C22 100 7 93 0 81', 41], ['M175 0A50 50 0 1 0 175 100A50 50 0 1 0 175 0', 175], ['M267 0V57A43 43 0 0 0 353 57V0', 310], ['M445 0A50 50 0 1 0 445 100A50 50 0 1 0 445 0M457 64L497 104', 445]].map(([d, x]) => [new Path2D(d), x]);
  const word = (o, x, y, s, f) => LET.forEach(([d, cx], i) => { const { dx = 0, dy = 0, k = 1, r = 0 } = f ? f(i) : {}; if (k <= .01) return; o.save(); o.translate(x + cx * s + dx, y + 50 * s + dy); o.scale(s * k, s * k); o.rotate(r); o.translate(-cx, -50); o.lineWidth = 24; o.lineCap = o.lineJoin = 'round'; o.strokeStyle = tone; o.stroke(d); o.restore() });
  const UNIT = new Path2D('M32.05 79.80A86 86 0 1 1 32.05 -79.80L170.69 -24.13A26 26 0 0 1 170.69 24.13Z'), unit = k => { const q = new Path2D(); q.addPath(UNIT, new DOMMatrix().scale(k)); return q }; // the logo's own pin: only its size ever changes
  const root = document.documentElement, cv = document.createElement('canvas'), c = cv.getContext('2d'), ink = document.createElement('canvas'), o = ink.getContext('2d');
  let W = 0, H = 0, CX = 0, CY = 0, to = null;
  // from the middle of the screen to the logo's own place in the header
  const fly = t => { const a = GO, g = inOut(seg(t, a + .16, a + .74)), dip = Math.sin(PI * seg(t, a, a + .3)) * 16, gx = inOut(seg(t, a, a + .42)), gy = inOut(seg(t, a + .26, a + .74)), s = mix(.5, to.s, g), x = mix(CX, to.x, g), y = mix(CY, to.y, g) + dip, ws = mix(.33, to.ws, g), fast = Math.sin(PI * seg(t, a + .2, a + .7)) * .16;
    return { x, y, s, sx: 1 - fast * .6, sy: 1 + fast, ws, wx: Math.min(W - 24 - SW * ws, x + mix(-SW * .165, s * 150 + to.wx - to.x - to.s * 150, gx)), wy: y + mix(122 * s / .5, to.wy - to.y, gy) }; };
  function draw(t) {
    const p = inOut(seg(t, GO + .2, GO + .78)); // the ground lifts like a curtain and the app is there
    if (p < 1) { const y = mix(H + 90, -90, p), b = 80 * Math.sin(PI * p); c.fillStyle = BG; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, y); c.quadraticCurveTo(CX, y - b * 2, 0, y); c.fill(); }
    let box = [CX - 185, CY - 345, 370, 545];
    const black = dark ? 0 : inOut(seg(t, GO + .12, GO + .72)); tone = 'rgb(' + [[212, 10], [245, 10], [60, 11]].map(([a, b]) => Math.round(mix(a, b, black))).join() + ')';
      if (t < 2.2) { const n = inOut(seg(t, .72, .98)) * (1 - inOut(seg(t, 1.38, 1.56))), b = seg(t, .94, 1.44), turn = inOut(seg(t, 1.4, 1.94)), fuse = inOut(seg(t, 1.88, 2.04)), open = inOut(seg(t, 1.94, 2.18)), K = mix(.56, 1, inOut(seg(t, 1.6, 1.98))), hole = DOT * K;
        const hx = Math.cos(ANG) * AX, hy = Math.sin(ANG) * AX, P = unit(K), got = 1 + .13 * Math.exp(-13 * Math.max(0, t - 1.38)) * Math.sin(24 * Math.max(0, t - 1.38));
        at(o, CX, CY, Z, 0, () => { o.fillStyle = o.strokeStyle = LIME; o.save(); if (fuse > 0) o.clip(SP);
          [[-1, 0, -21.88], [1, .24, 158.12]].forEach(([e, a, end]) => { const u = t - a; if (u <= 0) return; const fall = inn(seg(u, 0, .2)), v = Math.max(0, u - .2), sq = u < .2 ? -.1 : .2 * Math.exp(-11 * v) * Math.cos(25 * v), foot = 105; // drops in place, squashes on its tip, settles
            o.save(); o.translate(e * hx, e * hy + foot * (1 - turn) - 120 * (1 - fall)); o.globalAlpha = cl(u / .08); o.scale((1 + sq) * got, (1 - sq) * got); o.translate(0, -foot * (1 - turn)); o.rotate(mix(90, end, turn) * PI / 180); o.fill(P); if (fuse > 0) { o.lineJoin = 'round'; o.lineWidth = 60 * fuse; o.stroke(P) } o.globalCompositeOperation = 'source-over'; o.restore() });
          o.rotate(ANG); if (n > .01) o.fill(neck(n));
          if (b > 0 && b < 1) for (const e of [-1, 1]) tail(o, k => [e * AX * Math.cos(PI * cl(b - k * .014)), 0], 12, 19);
          o.restore();
          o.rotate(ANG); o.globalCompositeOperation = 'destination-out';
          [[-1, 0], [1, .24]].forEach(([e, a]) => { const u = t - a; if (u > .0) { const fall = inn(seg(u, 0, .2)), v = Math.max(0, u - .2), sq = u < .2 ? -.1 : .2 * Math.exp(-11 * v) * Math.cos(25 * v); o.save(); o.rotate(-ANG); o.translate(e * hx, e * hy - 120 * (1 - fall) + 105 * sq * (1 - turn)); disc(o, 0, 0, hole); o.restore() } });
          if (open > 0) o.fill(neck(open)); o.globalCompositeOperation = 'source-over' }) }

    else if (t < GO) at(o, CX, CY, mix(Z, .5, inOut(seg(t, 2.18, 2.48))), 0, () => { o.fillStyle = LIME; o.fill(DP, 'evenodd'); });
    if (t >= GO) {
      const f = fly(t), x0 = Math.min(f.x - 160 * f.s, f.wx - 12) - 20, y0 = Math.min(f.y - 185 * f.s, f.wy - 12) - 20;
      at(o, f.x, f.y, f.s, 0, () => { o.fillStyle = tone; o.fill(DP, 'evenodd'); }, f.sx, f.sy); word(o, f.wx, f.wy, f.ws);
      box = [x0, y0, Math.max(f.x + 160 * f.s, f.wx + 520 * f.ws) + 20 - x0, Math.max(f.y + 185 * f.s, f.wy + 125 * f.ws) + 40 - y0];
    } else if (t > 2.3) word(o, CX - SW * .165, CY + 122, .33, i => { const q = spring(t - 2.32 - i * .04, 15, 9); return { k: Math.max(0, q), dy: 34 * (1 - cl(q)) }; });
    // a soft shadow while the logo is lime by day; it goes as the logo turns black, and there is none by night
    const q = c.getTransform().a, z = q * mix(2.33, 1, inOut(seg(t, DUR - 1.15, DUR - .6))), x = Math.max(0, Math.floor(box[0] * q)), y = Math.max(0, Math.floor(box[1] * q)), w = Math.min(cv.width - x, Math.ceil(box[2] * q)), h = Math.min(cv.height - y, Math.ceil(box[3] * q)); if (w <= 0 || h <= 0) return;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    if (!dark && black < 1) for (const [dy, blur, al] of [[.8, 2.2, .75], [3, 8, .34]]) { c.shadowColor = 'rgba(92,112,0,' + al * (1 - black) + ')'; c.shadowOffsetY = dy * z; c.shadowBlur = blur * z; c.drawImage(ink, x, y, w, h, x, y, w, h); }
    c.shadowColor = 'transparent'; c.drawImage(ink, x, y, w, h, x, y, w, h); c.restore();
  }

  cv.id = 'opening'; cv.setAttribute('aria-hidden', 'true'); document.body.prepend(cv); root.classList.add('opening');
  let over = false, ready = false, risen = false, t = 0, last = 0;
  const end = fade => { if (over) return; over = true; root.classList.remove('opening'); if (!fade) return cv.remove(); cv.classList.add('out'); setTimeout(() => cv.remove(), 320); };
  // where the logo lives in the header right now; null when there is none, or something is open on top of it
  const target = () => {
    const el = [...document.querySelectorAll('.logo .souq-logo, .dk-logo .souq-logo')].find(e => e.getBoundingClientRect().width); if (!el || document.getElementById('onboard')) return null;
    const r = el.getBoundingClientRect(), k = r.width / 128; const top = document.elementsFromPoint(r.x + r.width / 2, r.y + r.height / 2).find(e => e !== cv); if (!top || !el.closest('.appbar, .dk-logo')?.contains(top)) return null;
    return { x: r.x + 15 * k, y: r.y + 17.5 * k, s: .1 * k, wx: r.x + 40 * k, wy: r.y + 8.9 * k, ws: .172 * k };
  };
  // the page comes up piece by piece behind the curtain, each with a small bounce
  const rise = () => [...document.querySelectorAll('#screen > *')].filter(e => !e.matches('.appbar, .ptr') && e.animate).map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.height && r.top < H).slice(0, 8).forEach(([e], i) => {
    const f = []; for (let k = 0; k <= 24; k++) { const u = k / 24 * .8, s = k === 24 ? 1 : spring(u, 11, 8); f.push({ transform: 'translateY(' + (150 * (1 - s)).toFixed(1) + 'px)', opacity: cl(u / .16) }); }
    e.animate(f, { duration: 800, delay: i * 55, fill: 'backwards' }); });
  const frame = ms => {
    if (over) return;
    t += Math.min(.034, last ? (ms - last) / 1000 : 0); last = ms; // a busy start slows it for a moment instead of skipping parts
    if (t >= GO && !to) { if (!ready) t = GO - .001; else if (!(to = target())) return end(true); }
    if (t >= DUR) return end(false);
    if (to) to = target() || to;
    if (!risen && t >= GO + .3) { risen = true; rise(); }
    W = innerWidth; H = innerHeight; CX = W / 2; CY = H * .455; const q = Math.min(2, devicePixelRatio || 1);
    for (const v of [cv, ink]) if (v.width !== Math.round(W * q) || v.height !== Math.round(H * q)) { v.width = Math.round(W * q); v.height = Math.round(H * q); }
    for (const x of [c, o]) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(q, 0, 0, q, 0, 0); }
    draw(t); requestAnimationFrame(frame);
  };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); end(true); });
  document.addEventListener('DOMContentLoaded', () => setTimeout(() => { ready = true; }, 350));
  setTimeout(() => end(true), 9000); // whatever happens, the app is never left covered
  frame(performance.now());
})();
