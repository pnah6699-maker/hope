{
  const tex = String.raw;
  const num = (n, d = 2) => (n < 0 ? '−' : '') + Math.abs(n).toFixed(d);
  const dotAt = (ctx, x, y, r, fill, ring) => {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fillStyle = fill; ctx.fill();
    if (ring) { ctx.strokeStyle = ring; ctx.lineWidth = 2; ctx.stroke(); }
  };
  // Axes with a light grid. Returns the functions that turn numbers into places in the picture.
  function plane(ctx, c, box, [x0, x1], [y0, y1], stepX = 1, stepY = 1) {
    const X = x => box.x + ((x - x0) / (x1 - x0)) * box.w, Y = y => box.y + box.h - ((y - y0) / (y1 - y0)) * box.h;
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    for (let x = Math.ceil(x0 / stepX) * stepX; x <= x1 + 1e-9; x += stepX) { ctx.moveTo(X(x), box.y); ctx.lineTo(X(x), box.y + box.h); }
    for (let y = Math.ceil(y0 / stepY) * stepY; y <= y1 + 1e-9; y += stepY) { ctx.moveTo(box.x, Y(y)); ctx.lineTo(box.x + box.w, Y(y)); }
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = c.ink;
    if (y0 <= 0 && y1 >= 0) ctx.fillRect(box.x, Y(0) - 1, box.w, 2);
    if (x0 <= 0 && x1 >= 0) ctx.fillRect(X(0) - 1, box.y, 2, box.h);
    return { X, Y, curve(f, colour, width, from = x0, to = x1) {
      ctx.save();
      ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
      ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineJoin = 'round';
      ctx.beginPath();
      let on = false;
      for (let i = 0; i <= 200; i++) {
        const x = from + ((to - from) * i) / 200, y = f(x);
        if (!Number.isFinite(y) || Math.abs(y) > 60) { on = false; continue; }
        if (on) ctx.lineTo(X(x), Y(y)); else ctx.moveTo(X(x), Y(y));
        on = true;
      }
      ctx.stroke(); ctx.restore();
    } };
  }
  const font = (ctx, w, small, large, style = '') => { ctx.font = style + ctx.font.replace(/\d+px/, (w < 500 ? small : large) + 'px'); ctx.textBaseline = 'middle'; };

  // ---------- A car: distance and speed (2-D) ----------
  const far = x => 1.1 * x + 0.85 * Math.sin(1.25 * x - 0.4) + 0.331, fast = x => 1.1 + 1.0625 * Math.cos(1.25 * x - 0.4);
  const drive = {
    caption: 'A car on a road. Above: how far it has come. The steepness of that curve is its speed, which the dial shows.',
    smooth: true,
    grab: [0.07, 0.68],
    controls: [{ id: 'x', label: 'Time', min: 0, max: 6, step: 0.05, value: 1.2, unit: 'min' }],
    draw(ctx, w, h, v, t, c, target) {
      const box = { x: w * 0.07, y: h * 0.06, w: w * 0.61, h: h * 0.66 }, p = plane(ctx, c, box, [0, 6], [0, 8], 1, 1);
      p.curve(far, c.line, 5); p.curve(far, c.second, 5, 0, Math.max(0.01, v.x));
      const m = fast(v.x), y = far(v.x);
      ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
      ctx.strokeStyle = c.accent; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(p.X(v.x - 1), p.Y(y - m)); ctx.lineTo(p.X(v.x + 1), p.Y(y + m)); ctx.stroke(); ctx.restore();
      dotAt(ctx, p.X(v.x), p.Y(y), 7, c.accent, c.bg);
      font(ctx, w, 12, 15); ctx.fillStyle = c.ink; ctx.textAlign = 'left'; ctx.fillText('distance (km)', box.x + 8, box.y + 10);
      // the dial
      const gx = w * 0.84, gy = h * 0.36, r = Math.min(w * 0.12, h * 0.22), turn = q => Math.PI * (0.8 + 1.4 * (q / 2.5));
      ctx.strokeStyle = c.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(gx, gy, r, turn(0), turn(2.5)); ctx.stroke();
      ctx.textAlign = 'center';
      for (let q = 0; q <= 2.5; q += 0.5) { const a = turn(q); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx + Math.cos(a) * r * 0.86, gy + Math.sin(a) * r * 0.86); ctx.lineTo(gx + Math.cos(a) * r, gy + Math.sin(a) * r); ctx.stroke(); if (q % 1 === 0) ctx.fillText(q * 60, gx + Math.cos(a) * (r + 15), gy + Math.sin(a) * (r + 13)); }
      const a = turn(Math.max(0, m)); arrow(ctx, gx, gy, gx + Math.cos(a) * r * 0.78, gy + Math.sin(a) * r * 0.78, c.accent, 4); dotAt(ctx, gx, gy, 5, c.ink);
      ctx.fillStyle = c.ink; ctx.fillText('km/h', gx, gy + r * 0.6);
      // the road
      const ry = h * 0.87, cx = w * 0.05 + (y / 8) * w * 0.86;
      ctx.fillStyle = c.soft; ctx.fillRect(0, ry, w, h * 0.13);
      ctx.fillStyle = '#f7c600'; for (let i = 0; i < 12; i++) ctx.fillRect((i / 12) * w + 6, ry + h * 0.06, w / 24, 3);
      ctx.fillStyle = c.accent; ctx.beginPath(); ctx.roundRect(cx - 21, ry - 15, 42, 13, 4); ctx.roundRect(cx - 12, ry - 26, 24, 14, 5); ctx.fill();
      dotAt(ctx, cx - 12, ry - 2, 6, '#1b1a17', '#fff'); dotAt(ctx, cx + 12, ry - 2, 6, '#1b1a17', '#fff');
      return `Distance ${far(target.x).toFixed(1)} km, speed ${Math.max(0, fast(target.x) * 60).toFixed(0)} km/h`;
    },
  };

  // ---------- The definition, driven by the steps (2-D) ----------
  const f0 = x => 0.55 + 0.5 * x + 0.9 * Math.sin(1.1 * x);
  const limit = {
    caption: 'The red line goes through both points. As h shrinks, it turns into the line that just touches the curve.',
    smooth: true,
    draw(ctx, w, h, v, t, c, target) {
      const box = { x: w * 0.05, y: h * 0.05, w: w * 0.9, h: h * 0.88 }, p = plane(ctx, c, box, [0, 5], [0, 3.1], 1, 1);
      p.curve(f0, c.second, 5);
      const x = 0.75, d = v.h, y = f0(x), y2 = f0(x + d), m = (y2 - y) / d;
      ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
      ctx.strokeStyle = c.accent; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(p.X(x - 2), p.Y(y - 2 * m)); ctx.lineTo(p.X(x + d + 2), p.Y(y + (d + 2) * m)); ctx.stroke(); ctx.restore();
      font(ctx, w, 13, 18, 'italic ');
      if (d > 0.25) {
        ctx.setLineDash([6, 5]); ctx.strokeStyle = c.ink; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p.X(x), p.Y(y)); ctx.lineTo(p.X(x + d), p.Y(y)); ctx.lineTo(p.X(x + d), p.Y(y2)); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = c.ink; ctx.textAlign = 'center'; ctx.fillText('h', p.X(x + d / 2), p.Y(y) + 15);
        ctx.textAlign = 'left'; ctx.fillText('f(x+h) − f(x)', p.X(x + d) + 9, p.Y((y + y2) / 2));
      }
      dotAt(ctx, p.X(x), p.Y(y), 8, c.accent, c.bg); dotAt(ctx, p.X(x + d), p.Y(y2), 8, c.accent, c.bg);
      return `h = ${target.h.toFixed(2)}, slope of the red line = ${m.toFixed(3)}`;
    },
  };

  // ---------- (x + h)³ taken apart (3-D) ----------
  const cubed = {
    caption: 'The blue cube has the side x. The rest is what you add when every side grows by h.',
    smooth: true,
    turn: { yaw: 0.6, pitch: 0.42 },
    draw(ctx, w, h, v, t, c, target, view) {
      const s = space(ctx, view, w / 2, h * 0.5, h * 0.34), x = 1, d = 0.3 * v.size, gap = 0.34 * v.apart, o = -0.62;
      const box = (a, b, colour, move) => { const q = a.map((n, i) => n + o + move[i] * gap), r = b.map((n, i) => n + o + move[i] * gap); s.box(q, r, colour, { edge: '#1b1a17', width: 1 }); };
      box([0, 0, 0], [x, x, x], '#2f93a3', [0, 0, 0]);
      if (v.size > 0.02) {
        box([x, 0, 0], [x + d, x, x], '#f7c600', [1, 0, 0]); box([0, -d, 0], [x, 0, x], '#f7c600', [0, -1, 0]); box([0, 0, x], [x, x, x + d], '#f7c600', [0, 0, 1]);
        box([x, -d, 0], [x + d, 0, x], '#e08a3c', [1, -1, 0]); box([x, 0, x], [x + d, x, x + d], '#e08a3c', [1, 0, 1]); box([0, -d, x], [x, 0, x + d], '#e08a3c', [0, -1, 1]);
        box([x, -d, x], [x + d, 0, x + d], '#c8202f', [1, -1, 1]);
      }
      s.render(c.bg);
    },
  };

  // ---------- Product rule (2-D) ----------
  const product = {
    caption: 'A rectangle with the sides u and v. Its area is the product u · v.',
    smooth: true,
    draw(ctx, w, h, v, t, c) {
      const U = h * 0.72, V = h * 0.5, du = U * 0.3 * v.du, dv = V * 0.34 * v.dv, left = w / 2 - (U + du) / 2, base = h * 0.9;
      font(ctx, w, 15, 19, 'italic '); ctx.textAlign = 'center';
      const part = (x, y, a, b, colour, words) => { if (a < 1 || b < 1) return; ctx.fillStyle = colour; ctx.fillRect(x, y, a, b); ctx.strokeStyle = '#1b1a17'; ctx.lineWidth = 2; ctx.strokeRect(x, y, a, b); if (a > 34 && b > 18) { ctx.fillStyle = '#1b1a17'; ctx.fillText(words, x + a / 2, y + b / 2); } };
      part(left, base - V, U, V, '#7fbcc7', 'u v');
      part(left + U, base - V, du, V, '#f7c600', 'v du'); part(left, base - V - dv, U, dv, '#e9b04a', 'u dv'); part(left + U, base - V - dv, du, dv, '#c8202f', '');
      ctx.fillStyle = c.ink; ctx.fillText('u', left + U / 2, base + 13); ctx.fillText('v', left - 15, base - V / 2);
    },
  };

  // ---------- Chain rule: three number lines (2-D) ----------
  const chain = {
    caption: 'Three rulers. Move x a little. First u = x² stretches the step, and then y = 3u stretches it again. The coloured pieces are the steps.',
    smooth: true,
    grab: [0.08, 0.94],
    controls: [{ id: 'x', label: 'x', min: 0.5, max: 2, step: 0.05, value: 1.2, unit: '' }],
    draw(ctx, w, h, v, t, c, target) {
      const dx = 0.1, u = v.x ** 2, rows = [['x', v.x, dx, 2.3, c.second], ['u = x²', u, 2 * v.x * dx, 5, '#e08a3c'], ['y = 3u', 3 * u, 6 * v.x * dx, 15, c.accent]];
      font(ctx, w, 13, 17);
      const put = (row, q) => w * 0.08 + (q / rows[row][3]) * w * 0.86, Y = row => h * (0.24 + row * 0.29);
      for (const row of [0, 1]) {
        ctx.fillStyle = rows[row + 1][4]; ctx.globalAlpha = 0.18;
        ctx.beginPath(); ctx.moveTo(put(row, rows[row][1]), Y(row)); ctx.lineTo(put(row, rows[row][1] + rows[row][2]), Y(row)); ctx.lineTo(put(row + 1, rows[row + 1][1] + rows[row + 1][2]), Y(row + 1)); ctx.lineTo(put(row + 1, rows[row + 1][1]), Y(row + 1)); ctx.fill(); ctx.globalAlpha = 1;
      }
      rows.forEach(([name, at, size, most, colour], i) => {
        ctx.fillStyle = c.ink; ctx.fillRect(put(i, 0), Y(i) - 1, w * 0.86, 2);
        ctx.textAlign = 'left'; ctx.fillText(name, put(i, 0), Y(i) - 19);
        ctx.strokeStyle = colour; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(put(i, at), Y(i)); ctx.lineTo(put(i, at + size), Y(i)); ctx.stroke();
        dotAt(ctx, put(i, at), Y(i), 7, colour, c.bg);
        ctx.fillStyle = c.ink; ctx.textAlign = 'center'; ctx.fillText(at.toFixed(2), put(i, at), Y(i) + 21);
      });
      return `du/dx = 2x = ${(2 * target.x).toFixed(1)}, dy/du = 3, so dy/dx = 3 × ${(2 * target.x).toFixed(1)} = ${(6 * target.x).toFixed(1)}`;
    },
  };

  // ---------- Any function and its derivative (2-D) ----------
  const functions = [
    { label: 'x²', f: x => x * x, d: x => 2 * x, name: '2x' }, { label: 'x³', f: x => x ** 3, d: x => 3 * x * x, name: '3x²' },
    { label: '√x', f: x => (x < 0 ? NaN : Math.sqrt(x)), d: x => (x <= 0 ? NaN : 0.5 / Math.sqrt(x)), name: '1/(2√x)' }, { label: '1/x', f: x => 1 / x, d: x => -1 / x ** 2, name: '−1/x²' },
    { label: 'eˣ', f: Math.exp, d: Math.exp, name: 'eˣ' }, { label: 'ln x', f: x => (x <= 0 ? NaN : Math.log(x)), d: x => (x <= 0 ? NaN : 1 / x), name: '1/x' },
    { label: 'sin x', f: Math.sin, d: Math.cos, name: 'cos x' }, { label: 'cos x', f: Math.cos, d: x => -Math.sin(x), name: '−sin x' },
  ];
  const graph = {
    caption: 'Blue: the function. Red: its derivative. The height of the red curve is the slope of the blue one.',
    grab: [0.05, 0.95],
    controls: [
      { id: 'x', label: 'x', min: -3, max: 3, step: 0.05, value: 1, unit: '' },
      { id: 'k', label: 'Function', value: 0, options: functions.map((q, i) => ({ value: i, label: q.label })) },
    ],
    draw(ctx, w, h, v, t, c) {
      const q = functions[v.k], box = { x: w * 0.05, y: h * 0.04, w: w * 0.9, h: h * 0.92 }, p = plane(ctx, c, box, [-3, 3], [-3, 3.4]);
      p.curve(q.d, c.accent, 3); p.curve(q.f, c.second, 5);
      const y = q.f(v.x), m = q.d(v.x);
      if (!Number.isFinite(y) || !Number.isFinite(m)) return `${q.label} has no slope at x = ${num(v.x)}`;
      ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
      ctx.strokeStyle = c.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.X(v.x - 0.8), p.Y(y - 0.8 * m)); ctx.lineTo(p.X(v.x + 0.8), p.Y(y + 0.8 * m)); ctx.stroke();
      ctx.setLineDash([4, 5]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.X(v.x), p.Y(y)); ctx.lineTo(p.X(v.x), p.Y(m)); ctx.stroke(); ctx.setLineDash([]);
      dotAt(ctx, p.X(v.x), p.Y(y), 7, c.second, c.bg); dotAt(ctx, p.X(v.x), p.Y(m), 7, c.accent, c.bg); ctx.restore();
      return `f(x) = ${q.label}, f′(x) = ${q.name}. At x = ${num(v.x)} the slope is ${num(m)}`;
    },
  };

  // ---------- Partial derivatives: walking across a landscape (3-D) ----------
  const land = (x, y) => 0.55 * Math.exp(-((x - 0.25) ** 2) * 1.6 - (y + 0.15) ** 2 * 2.2) + 0.32 * Math.exp(-((x + 0.75) ** 2) * 5 - (y - 0.4) ** 2 * 4);
  const slices = {
    caption: 'The red path is where you walk if only one of the two directions changes. The black line shows how steep it is.',
    smooth: true,
    turn: { yaw: 0.5, pitch: 0.55 },
    controls: [
      { id: 'way', label: 'Direction', value: 0, options: [{ value: 0, label: '∂z/∂x: walk along x' }, { value: 1, label: '∂z/∂y: walk along y' }] },
      { id: 'x', label: 'Place, x', min: -1, max: 1, step: 0.1, value: -0.3, unit: '' }, { id: 'y', label: 'Place, y', min: -0.7, max: 0.7, step: 0.1, value: -0.2, unit: '' },
    ],
    draw(ctx, w, h, v, t, c, target, view) {
      const s = space(ctx, view, w / 2, h * 0.58, Math.min(h * 0.55, w * 0.35)), nx = 26, ny = 18, alongX = target.way === 0;
      const at = (i, j) => { const x = -1.2 + (2.4 * i) / nx, y = -0.85 + (1.7 * j) / ny; return [x, y, land(x, y)]; };
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], level = q.reduce((a, p) => a + p[2], 0) / 4;
        const f = alongX ? (v.y - q[0][1]) / (1.7 / ny) : (v.x - q[0][0]) / (2.4 / nx), between = (a, b) => a.map((n, m) => n + (b[m] - n) * f);
        const mark = f >= 0 && f < 1 ? { colour: c.accent, width: 4, points: alongX ? [between(q[0], q[3]), between(q[1], q[2])] : [between(q[0], q[1]), between(q[3], q[2])] } : null;
        s.face(q, `hsl(${200 - 130 * level} 48% ${Math.round(40 + 45 * level)}%)`, { edge: 'rgba(0,0,0,.18)', width: 0.7, mark });
      }
      const e = 1e-3, slopeOf = (x, y) => (alongX ? land(x + e, y) - land(x - e, y) : land(x, y + e) - land(x, y - e)) / (2 * e);
      const m = slopeOf(v.x, v.y), z = land(v.x, v.y), d = 0.42, end = k => (alongX ? [v.x + k * d, v.y, z + k * d * m + 0.01] : [v.x, v.y + k * d, z + k * d * m + 0.01]);
      font(ctx, w, 15, 19, 'italic '); s.text('x', [1.32, -0.85, 0], c.ink); s.text('y', [-1.2, 0.98, 0], c.ink); s.keep([0, 0, 0.75]);
      s.render(c.bg, { surface: true });
      const [p, q, here] = [end(-1), end(1), [v.x, v.y, z]].map(s.at);
      ctx.strokeStyle = '#1b1a17'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); dotAt(ctx, here.x, here.y, 7, '#f7c600', '#1b1a17');
      const now = slopeOf(target.x, target.y);
      return `${alongX ? '∂z/∂x' : '∂z/∂y'} = ${num(now)}`;
    },
  };

  // ---------- Second derivative: a function, its slope, and the slope of the slope (2-D) ----------
  const g = x => 0.16 * x ** 3 - 0.9 * x, g1 = x => 0.48 * x * x - 0.9, g2 = x => 0.96 * x;
  const three = {
    caption: 'f, f′ and f″ below each other. The white dot is the average of the two neighbours. Compare it with the point itself.',
    smooth: true,
    grab: [0.06, 0.96],
    controls: [{ id: 'x', label: 'x', min: -2.6, max: 2.6, step: 0.05, value: 1.4, unit: '' }],
    draw(ctx, w, h, v, t, c, target) {
      font(ctx, w, 13, 17, 'italic ');
      const rows = [[g, 'f', c.second, 0.03, 0.4, 1.7], [g1, 'f′', c.accent, 0.47, 0.22, 2.6], [g2, 'f″', oilColour, 0.74, 0.22, 2.7]];
      rows.forEach(([q, name, colour, top, tall, range], i) => {
        const p = plane(ctx, c, { x: w * 0.06, y: h * top, w: w * 0.9, h: h * tall }, [-2.6, 2.6], [-range, range], 1, 1);
        p.curve(q, colour, i ? 3.5 : 5);
        ctx.fillStyle = colour; ctx.textAlign = 'left'; ctx.fillText(name, w * 0.015, h * (top + tall / 2));
        if (!i) {
          const d = 0.6, a = q(v.x - d), b = q(v.x + d), inside = Math.abs(v.x) <= 2.6 - d;
          if (inside) {
            ctx.strokeStyle = c.ink; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(p.X(v.x - d), p.Y(a)); ctx.lineTo(p.X(v.x + d), p.Y(b)); ctx.stroke(); ctx.setLineDash([]);
            dotAt(ctx, p.X(v.x - d), p.Y(a), 5, colour, c.bg); dotAt(ctx, p.X(v.x + d), p.Y(b), 5, colour, c.bg); dotAt(ctx, p.X(v.x), p.Y((a + b) / 2), 6, '#fff', '#1b1a17');
          }
        }
        dotAt(ctx, p.X(v.x), p.Y(q(v.x)), 7, colour, c.bg);
        ctx.strokeStyle = c.ink; ctx.globalAlpha = 0.35; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.X(v.x), h * 0.03); ctx.lineTo(p.X(v.x), h * 0.96); ctx.stroke(); ctx.globalAlpha = 1;
      });
      const b = g2(target.x);
      return `f″ = ${num(b)}: ${Math.abs(b) < 0.06 ? 'not bent here' : b > 0 ? 'bent like a bowl, the neighbours are higher' : 'bent like a hill, the neighbours are lower'}`;
    },
  };

  // ---------- Numerical derivatives and their errors (2-D) ----------
  const ways = [
    { label: 'Forward', at: (f, x, h) => (f(x + h) - f(x)) / h }, { label: 'Backward', at: (f, x, h) => (f(x) - f(x - h)) / h }, { label: 'Central', at: (f, x, h) => (f(x + h) - f(x - h)) / (2 * h) },
  ];
  const numeric = {
    caption: 'The slope of sin x at x = 1, found with only two measured points. Grey: the true tangent. Red: the line through the two points.',
    controls: [
      { id: 'h', label: 'Step h', min: 0.05, max: 1, step: 0.05, value: 0.8, unit: '' },
      { id: 'way', label: 'Method', value: 0, options: ways.map((q, i) => ({ value: i, label: q.label })) },
    ],
    draw(ctx, w, h, v, t, c) {
      const p = plane(ctx, c, { x: w * 0.05, y: h * 0.05, w: w * 0.9, h: h * 0.9 }, [-0.4, 2.8], [-0.2, 1.6], 0.5, 0.5), x = 1, y = Math.sin(x), m = Math.cos(x), way = ways[v.way], got = way.at(Math.sin, x, v.h);
      p.curve(q => y + m * (q - x), c.line, 6); p.curve(Math.sin, c.second, 5);
      const ends = v.way === 0 ? [x, x + v.h] : v.way === 1 ? [x - v.h, x] : [x - v.h, x + v.h], start = Math.sin(ends[0]);
      p.curve(q => start + got * (q - ends[0]), c.accent, 3);
      for (const q of ends) dotAt(ctx, p.X(q), p.Y(Math.sin(q)), 7, c.accent, c.bg);
      dotAt(ctx, p.X(x), p.Y(y), 5, c.second, c.bg);
      return `${way.label}: ${got.toFixed(4)}. True slope: ${m.toFixed(4)}. Error: ${Math.abs(got - m).toFixed(4)}`;
    },
  };

  // ---------- The strict definition: a target band and a window (2-D) ----------
  const strict = {
    caption: 'The curve is the slope of the line through two points, for every step h, for f(x) = x² at x = 1. Someone chooses how close to 2 it must stay (yellow). We must answer with a window around h = 0 (red) in which it does.',
    smooth: true,
    controls: [{ id: 'e', label: 'Allowed error ε', min: 0.1, max: 1, step: 0.05, value: 0.6, unit: '' }],
    draw(ctx, w, h, v, t, c, target) {
      const box = { x: w * 0.07, y: h * 0.05, w: w * 0.88, h: h * 0.88 }, p = plane(ctx, c, box, [-1.5, 1.5], [0.4, 3.6], 0.5, 0.5), slope = q => 2 + q, e = v.e;
      ctx.fillStyle = '#f7c600'; ctx.globalAlpha = 0.35; ctx.fillRect(box.x, p.Y(2 + e), box.w, p.Y(2 - e) - p.Y(2 + e));
      ctx.fillStyle = c.accent; ctx.globalAlpha = 0.22; ctx.fillRect(p.X(-e), box.y, p.X(e) - p.X(-e), box.h); ctx.globalAlpha = 1;
      p.curve(slope, c.second, 5, -1.5, -0.02); p.curve(slope, c.second, 5, 0.02, 1.5);
      dotAt(ctx, p.X(0), p.Y(2), 7, c.bg, c.second); // no value at h = 0 itself
      font(ctx, w, 13, 17, 'italic '); ctx.fillStyle = c.ink; ctx.textAlign = 'left';
      ctx.fillText('L + ε', box.x + 6, p.Y(2 + e) - 12); ctx.fillText('L − ε', box.x + 6, p.Y(2 - e) + 13);
      ctx.textAlign = 'center'; ctx.fillText('−δ', p.X(-e), box.y + 12); ctx.fillText('δ', p.X(e), box.y + 12); ctx.fillText('h', box.x + box.w - 8, box.y + box.h - 10);
      return `For ε = ${target.e.toFixed(2)} the window δ = ${target.e.toFixed(2)} works. However small ε is, there is always a δ.`;
    },
  };

  // ---------- A corner has no slope (2-D) ----------
  const corner = {
    caption: 'Left: a smooth curve. Right: a corner. Zoom in on both.',
    smooth: true,
    controls: [{ id: 'zoom', label: 'Zoom', min: 0, max: 5, step: 0.25, value: 0, unit: '' }],
    draw(ctx, w, h, v, t, c, target) {
      const k = 2 ** -v.zoom, names = ['x²', '|x|'];
      [x => x * x, Math.abs].forEach((f, i) => {
        const at = i ? 0 : 0.8, box = { x: w * (0.03 + i * 0.49), y: h * 0.12, w: w * 0.45, h: h * 0.83 }, y = f(at), r = 1.2 * k, tall = (r * box.h) / box.w;
        ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
        ctx.fillStyle = c.field; ctx.fillRect(box.x, box.y, box.w, box.h);
        const X = x => box.x + ((x - at + r) / (2 * r)) * box.w, Y = q => box.y + box.h / 2 - ((q - y) / (2 * tall)) * box.h;
        ctx.strokeStyle = i ? c.accent : c.second; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.beginPath();
        for (let j = 0; j <= 120; j++) { const x = at - r + (2 * r * j) / 120; ctx.lineTo(X(x), Y(f(x))); } ctx.stroke();
        dotAt(ctx, X(at), Y(y), 7, c.ink, c.bg); ctx.restore();
        font(ctx, w, 14, 18); ctx.fillStyle = c.ink; ctx.textAlign = 'center'; ctx.fillText(names[i], box.x + box.w / 2, h * 0.06);
      });
      return `Zoom × ${(2 ** target.zoom).toFixed(0)}: ${target.zoom > 3 ? 'the smooth curve looks like a straight line, but the corner stays a corner' : 'keep zooming in'}`;
    },
  };

  addLesson({
    id: 'derivative',
    group: 'Maths',
    title: 'Derivative',
    blocks: [
      { heading: 'The idea' },
      { text: 'You drive for an hour and cover 60 km. Your average speed was 60 km/h. But that does not mean you drove at 60 all the time. At a red light it was 0, and on the open road perhaps 90. The number on the dashboard is different: it tells you how fast the distance is growing <strong>at this very moment</strong>. That number is a derivative.' },
      { text: 'On a graph you can see it as steepness. Where the curve climbs steeply, the distance grows quickly. Where it is flat, the car stands still. Drag along the curve and watch the dial.' },
      { figure: drive },

      { heading: 'Definition' },
      { text: 'Steepness between two points is easy: how much you go up, divided by how much you go forward. The trouble is that a curve bends in between. So we let the second point come closer and closer.' },
      { build: {
        figure: limit,
        steps: [
          { maths: tex`\frac{f(x+h) - f(x)}{h}`, why: 'Take a point at $x$ and another one a step $h$ further. On top is how much the curve went up. At the bottom is how far we went. This is the average slope between the two.', set: { h: 2.6 } },
          { maths: tex`h \rightarrow 0`, why: 'Make the step smaller. The red line begins to hug the curve, and the number for the slope changes less and less.', set: { h: 0.9 } },
          { maths: tex`f'(x) = \lim_{h\to 0}\frac{f(x+h) - f(x)}{h}`, why: 'The number that it settles on is the derivative. “lim” is short for limit: the value we get as close to as we like, without ever putting $h = 0$, because we cannot divide by zero.', set: { h: 0.02 } },
        ],
      } },
      { equation: tex`f'(x) \;=\; \frac{df}{dx} \;=\; \frac{dy}{dx}`, note: 'Three ways to write the same thing. The $d$ stands for a very small change.' },

      { heading: 'Using the definition' },
      { text: 'Every rule you will ever use comes from that one line. Let us really do it once. Take $f(x) = x^2$.' },
      { steps: [
        { maths: tex`\frac{(x+h)^2 - x^2}{h}`, why: 'Put the function into the definition.' },
        { maths: tex`= \frac{x^2 + 2xh + h^2 - x^2}{h}`, why: 'Multiply out the bracket. The two $x^2$ cancel.' },
        { maths: tex`= \frac{2xh + h^2}{h} = 2x + h`, why: 'Now every part has an $h$, so we may divide by it.' },
        { maths: tex`\lim_{h\to0}(2x + h) = 2x`, why: 'Let $h$ go to zero. So $(x^2)\' = 2x$.' },
      ] },
      { text: 'For $x^3$ the same thing can be seen in space. Make a cube a little bigger and look at what you had to add.' },
      { build: {
        figure: cubed,
        steps: [
          { maths: tex`x^3`, why: 'A cube with the side $x$.', set: { size: 0, apart: 0 } },
          { maths: tex`(x+h)^3`, why: 'Every side grows by $h$.', set: { size: 1, apart: 0 } },
          { maths: tex`x^3 + 3x^2h + 3xh^2 + h^3`, why: 'Take it apart: three yellow plates of size $x \\times x \\times h$, three orange bars of $x \\times h \\times h$, and one tiny red cube.', set: { size: 1, apart: 1 } },
          { maths: tex`\frac{(x+h)^3 - x^3}{h} = 3x^2 + 3xh + h^2`, why: 'Take away the old cube and divide by $h$.', set: { size: 1, apart: 1 } },
          { maths: tex`(x^3)' = 3x^2`, why: 'When $h$ goes to zero, the bars and the red cube vanish much faster than the plates. Only the three plates are left.', set: { size: 0.25, apart: 0.7 } },
        ],
      } },
      { text: 'It works for every power. In $(x+h)^n$ there is one $x^n$, then $n$ pieces that contain a single $h$, and all the rest contain $h^2$ or more and disappear:' },
      { steps: [
        { maths: tex`(x+h)^n = x^n + n\,x^{n-1}h + (\dots)\,h^2`, why: 'The first two parts of the binomial formula.' },
        { maths: tex`\frac{d}{dx}\,x^n = n\,x^{n-1}`, why: 'The power rule. It is true for any number $n$, also for negative ones and fractions.' },
        { maths: tex`\frac{d}{dx}\sqrt{x} = \frac{1}{2\sqrt{x}} \qquad \frac{d}{dx}\frac1x = -\frac{1}{x^2}`, why: 'Two examples: $\\sqrt{x} = x^{1/2}$ and $1/x = x^{-1}$.' },
      ] },

      { heading: 'Rules' },
      { text: 'With a few rules you can take apart almost any function. The first ones are what you would expect:' },
      { steps: [
        { maths: tex`(c)' = 0`, why: 'Something that never changes has no slope.' },
        { maths: tex`(c\,f)' = c\,f'`, why: 'Three times as high is three times as steep.' },
        { maths: tex`(f + g)' = f' + g'`, why: 'The changes simply add up.' },
      ] },
      { text: 'For a product it is not so simple. It is a mistake to multiply the two derivatives. A rectangle shows why.' },
      { build: {
        figure: product,
        steps: [
          { maths: tex`A = u\,v`, why: 'Think of $u$ and $v$ as the sides of a rectangle. The product is its area.', set: { du: 0, dv: 0 } },
          { maths: tex`v\,du`, why: '$u$ grows a little. The rectangle gets one new strip.', set: { du: 1, dv: 0 } },
          { maths: tex`d(uv) = u\,dv + v\,du + du\,dv`, why: '$v$ grows too, which adds a second strip and a small corner.', set: { du: 1, dv: 1 } },
          { maths: tex`(u\,v)' = u\,v' + u'\,v`, why: 'The corner is tiny times tiny, so it vanishes. This is the <strong>product rule</strong>.', set: { du: 0.2, dv: 0.2 } },
        ],
      } },
      { steps: [
        { maths: tex`\left(\frac{u}{v}\right)' = \frac{u'\,v - u\,v'}{v^2}`, why: 'The <strong>quotient rule</strong>. You get it if you use the product rule on $u = \\frac{u}{v}\\cdot v$ and solve for the first factor.' },
        { maths: tex`(x^2 \sin x)' = 2x\sin x + x^2\cos x`, why: 'An example with the product rule.' },
      ] },
      { text: 'The last rule is the most useful one. Often one thing depends on a second, and the second depends on a third. Then the stretching factors are multiplied. This is the <strong>chain rule</strong>.' },
      { figure: chain },
      { equation: tex`\begin{gathered} \frac{dy}{dx} = \frac{dy}{du}\cdot\frac{du}{dx} \\[6pt] \big(f(g(x))\big)' = f'(g(x))\;g'(x) \end{gathered}`, note: 'Example: $(\\sin x^2)\' = \\cos(x^2) \\cdot 2x$. First the outer function, then times the slope of the inner one.' },

      { heading: 'Common functions' },
      { text: 'You will meet these again and again. Choose one and drag along it. The red curve is always the slope of the blue one.' },
      { figure: graph },
      { steps: [
        { maths: tex`(e^x)' = e^x`, why: 'The number $e \\approx 2.718$ is chosen so that this is true: the curve is as steep as it is high. $\\frac{e^{x+h}-e^x}{h} = e^x\\,\\frac{e^h-1}{h}$, and the last fraction goes to 1.' },
        { maths: tex`(\ln x)' = \frac{1}{x}`, why: '$\\ln x$ undoes $e^x$: if $y = \\ln x$, then $e^y = x$. Take the derivative of both sides with the chain rule: $e^y y\' = 1$, so $y\' = 1/e^y = 1/x$.' },
        { maths: tex`(\sin x)' = \cos x`, why: 'From $\\sin(x+h) = \\sin x\\cos h + \\cos x\\sin h$, because $\\frac{\\sin h}{h} \\to 1$ and $\\frac{\\cos h - 1}{h} \\to 0$.' },
        { maths: tex`(\cos x)' = -\sin x`, why: 'In the same way. Where the cosine falls, the slope is negative.' },
      ] },

      { heading: 'Partial derivatives' },
      { text: 'The pressure in a reservoir depends on the place <strong>and</strong> on the time. How do you take a derivative then? You let only one of them change and hold the others still, as if they were fixed numbers. To show this, we write a curly $\\partial$.' },
      { equation: tex`\frac{\partial f}{\partial x} = \lim_{h\to0}\frac{f(x+h,\,y) - f(x,\,y)}{h}`, note: 'It is the same definition as before. Only $x$ takes a step, and $y$ stays where it is.' },
      { figure: slices },
      { steps: [
        { maths: tex`f = x^2y + 3y^2`, why: 'An example with two variables.' },
        { maths: tex`\frac{\partial f}{\partial x} = 2xy`, why: 'Treat $y$ as a number. $3y^2$ does not change when $x$ moves, so it gives 0.' },
        { maths: tex`\frac{\partial f}{\partial y} = x^2 + 6y`, why: 'Now treat $x$ as a number.' },
        { maths: tex`df = \frac{\partial f}{\partial x}dx + \frac{\partial f}{\partial y}dy`, why: 'If both change a little, add the two effects. This is the total differential.' },
      ] },
      { text: 'The chain rule works here too. The density of oil depends on the pressure, and the pressure depends on time, so $\\frac{\\partial \\rho}{\\partial t} = \\frac{d\\rho}{dP}\\,\\frac{\\partial P}{\\partial t}$. We use exactly this in <a href="#compressibility">compressibility</a>.' },

      { heading: 'Second derivative' },
      { text: 'A derivative is itself a function, so you can take its derivative again. For the car, the first one is the speed, and the second one is how quickly the speed changes: the acceleration you feel in your back. On a graph the second derivative tells you how much the curve <strong>bends</strong>.' },
      { equation: tex`f''(x) = \frac{d}{dx}\left(\frac{df}{dx}\right) = \frac{d^2f}{dx^2}`, note: 'The small 2 does not mean “squared”. It means “taken twice”. For example $f = x^3$, $f\' = 3x^2$, $f\'\' = 6x$.' },
      { figure: three },
      { text: 'There is also a direct formula, and it shows what the second derivative really does. Take the slope after the point, subtract the slope before it, and divide by the distance:' },
      { steps: [
        { maths: tex`f'' \approx \frac{1}{h}\left[\frac{f(x+h)-f(x)}{h} - \frac{f(x)-f(x-h)}{h}\right]`, why: 'The change of the slope for each bit of distance.' },
        { maths: tex`f''(x) = \lim_{h\to0}\frac{f(x+h) - 2f(x) + f(x-h)}{h^2}`, why: 'Tidy up. The two neighbours are added, and the point itself is taken away twice.' },
        { maths: tex`= \lim_{h\to0}\frac{2}{h^2}\left[\frac{f(x+h)+f(x-h)}{2} - f(x)\right]`, why: 'The same thing, written differently: the <strong>average of the neighbours minus the point itself</strong>. That is why it appears in the <a href="#diffusivity">diffusivity equation</a>.' },
      ] },

      { heading: 'With a computer' },
      { text: 'In real life you often have no formula, only measurements, for example the pressure in a well every hour. Then you cannot let $h$ go to zero. You have to use the points you have. There are three ways.' },
      { figure: numeric },
      { steps: [
        { maths: tex`f(x+h) = f(x) + h f' + \tfrac{h^2}{2} f'' + \tfrac{h^3}{6}f''' + \dots`, why: 'To see how large the errors are, we need the <strong>Taylor series</strong>. It rebuilds a function from its derivatives at one point.' },
        { maths: tex`\frac{f(x+h)-f(x)}{h} = f' + \tfrac{h}{2}f'' + \dots`, why: 'Forward: the error shrinks like $h$. Half the step, half the error.' },
        { maths: tex`\frac{f(x+h)-f(x-h)}{2h} = f' + \tfrac{h^2}{6}f''' + \dots`, why: 'Central: the largest error cancels. Half the step gives only a quarter of the error.' },
      ] },

      { heading: 'Strict version' },
      { text: '“Gets closer and closer” is a feeling, not a proof. In the 19th century mathematicians turned it into a game between two people. You choose how small the error must be, and call it $\\varepsilon$ (“epsilon”). I must answer with a distance $\\delta$ (“delta”), so that every step smaller than $\\delta$ keeps the error below your $\\varepsilon$. If I can always answer, no matter how strict you are, then the limit exists.' },
      { equation: tex`\begin{gathered} f'(x) = L \ \text{ means:}\\ \text{for every } \varepsilon > 0 \text{ there is a } \delta > 0 \text{ with}\\ 0 < |h| < \delta \;\Rightarrow\; \left|\frac{f(x+h)-f(x)}{h} - L\right| < \varepsilon \end{gathered}`, note: 'For $x^2$ at $x = 1$ the fraction is $2 + h$. Its distance from $L = 2$ is exactly $|h|$, so the answer $\\delta = \\varepsilon$ always works.' },
      { figure: strict },
      { text: 'Not every function has a derivative. At a corner, the slope from the left and the slope from the right are different, so there is no single number to settle on. For $|x|$ at zero, one side gives $-1$ and the other gives $+1$.' },
      { figure: corner },
      { text: 'There is one more fact worth knowing: <strong>if a function has a derivative at a point, it has no jump there</strong>. The proof is one line: $f(x+h) - f(x) = \\frac{f(x+h)-f(x)}{h}\\cdot h \\to f\'(x)\\cdot 0 = 0$. The other direction is false, as the corner shows: $|x|$ has no jump, and still no derivative.' },

      { heading: 'Practice' },
      { check: [
        { question: 'Find the derivative of $f = 4x^3 - 2x + 7$.', answer: '$f\' = 12x^2 - 2$. The 7 disappears.' },
        { question: 'Find the derivative of $f = x\\,e^x$.', answer: 'Product rule: $f\' = 1\\cdot e^x + x\\,e^x = (1+x)\\,e^x$.' },
        { question: 'Find the derivative of $f = \\ln(1 + x^2)$.', answer: 'Chain rule: the outer slope is $\\frac{1}{1+x^2}$ and the inner slope is $2x$, so $f\' = \\frac{2x}{1+x^2}$.' },
        { question: 'The pressure is $P(x,t) = 200 - 3x + 0.5\\,x\\,t$. Find $\\partial P/\\partial x$ and $\\partial P/\\partial t$.', answer: '$\\partial P/\\partial x = -3 + 0.5\\,t$ and $\\partial P/\\partial t = 0.5\\,x$.' },
        { question: 'Pressures of 100, 94 and 92 bar were measured at $x = 0, 10, 20$ m. Estimate $\\partial^2P/\\partial x^2$ in the middle.', answer: '$\\frac{100 - 2\\cdot94 + 92}{10^2} = \\frac{4}{100} = 0.04$ bar/m². It is positive, so the line is bent like a bowl.' },
        { question: 'Use the definition to find the derivative of $1/x$.', answer: '$\\frac{1}{h}\\left(\\frac{1}{x+h}-\\frac1x\\right) = \\frac{1}{h}\\cdot\\frac{-h}{x(x+h)} = \\frac{-1}{x(x+h)} \\to -\\frac{1}{x^2}$.' },
      ] },
    ],
  });
}
