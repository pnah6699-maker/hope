{
  const tex = String.raw;
  const font = (ctx, w, small, large, style = '') => { ctx.font = style + ctx.font.replace(/\d+px/, (w < 500 ? small : large) + 'px'); ctx.textBaseline = 'middle'; };
  const dotAt = (ctx, x, y, r, fill, ring) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fillStyle = fill; ctx.fill(); if (ring) { ctx.strokeStyle = ring; ctx.lineWidth = 2; ctx.stroke(); } };
  const amber = '#f7c600';
  // A curve above a base line, with functions that turn numbers into places in the picture.
  function chart(ctx, c, w, h, end, high) {
    const left = w * 0.08, right = w * 0.96, base = h * 0.88, top = h * 0.07;
    const X = x => left + (x / end) * (right - left), Y = y => base - (y / high) * (base - top);
    return { X, Y, left, right, base, top,
      frame() { ctx.fillStyle = c.ink; ctx.fillRect(left, base, right - left, 2); ctx.fillRect(left, top, 2, base - top); },
      curve(f, colour, width, a = 0, b = end) { ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.beginPath(); for (let i = 0; i <= 120; i++) { const x = a + ((b - a) * i) / 120; ctx.lineTo(X(x), Y(f(x))); } ctx.stroke(); },
      area(f, a, b, colour, alpha = 0.5) { ctx.fillStyle = colour; ctx.globalAlpha = alpha; ctx.beginPath(); ctx.moveTo(X(a), base); for (let i = 0; i <= 80; i++) { const x = a + ((b - a) * i) / 80; ctx.lineTo(X(x), Y(f(x))); } ctx.lineTo(X(b), base); ctx.fill(); ctx.globalAlpha = 1; },
    };
  }

  // ---------- A tap and a tank (2-D) ----------
  const rate = x => 1.2 + 0.55 * x + 0.5 * Math.sin(1.3 * x), total = x => 1.2 * x + 0.275 * x * x - (0.5 / 1.3) * (Math.cos(1.3 * x) - 1);
  const tap = {
    caption: 'Left: how fast water comes out of a tap that is slowly opened. Right: the water in the bucket. It is always equal to the coloured area.',
    smooth: true,
    grab: [0.06, 0.66],
    controls: [{ id: 'x', label: 'Time', min: 0, max: 6, step: 0.1, value: 2.5, unit: 'min' }],
    draw(ctx, w, h, v, t, c, target) {
      const g = chart(ctx, c, w * 0.68, h, 6, 5.4);
      g.area(rate, 0, v.x, c.second, 0.45); g.frame(); g.curve(rate, c.line, 4); g.curve(rate, c.accent, 4, 0, Math.max(0.01, v.x));
      dotAt(ctx, g.X(v.x), g.Y(rate(v.x)), 7, c.accent, c.bg);
      font(ctx, w, 12, 15); ctx.fillStyle = c.ink; ctx.textAlign = 'left'; ctx.fillText('litres per minute', g.left + 8, g.top + 4); ctx.textAlign = 'right'; ctx.fillText('time', g.right, g.base + 14);
      const bx = w * 0.76, bw = w * 0.18, bb = h * 0.88, bt = h * 0.3, level = bb - ((bb - bt) * total(v.x)) / 19;
      ctx.strokeStyle = c.ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(bx - 12, h * 0.12); ctx.lineTo(bx + bw / 2, h * 0.12); ctx.lineTo(bx + bw / 2, h * 0.2); ctx.stroke();
      ctx.fillStyle = c.second; const jet = 2 + rate(v.x) * 1.8; if (v.x > 0.02) ctx.fillRect(bx + bw / 2 - jet / 2, h * 0.2, jet, level - h * 0.2);
      ctx.globalAlpha = 0.75; ctx.fillRect(bx, level, bw, bb - level); ctx.globalAlpha = 1;
      ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx, bt - 8); ctx.lineTo(bx, bb); ctx.lineTo(bx + bw, bb); ctx.lineTo(bx + bw, bt - 8); ctx.stroke();
      ctx.textAlign = 'center'; ctx.fillStyle = c.ink; ctx.fillText(total(target.x).toFixed(1) + ' L', bx + bw / 2, bb + 15);
      return `After ${target.x.toFixed(1)} minutes: ${total(target.x).toFixed(1)} litres. The tap now gives ${rate(target.x).toFixed(1)} litres per minute.`;
    },
  };

  // ---------- The Riemann sum (2-D) ----------
  const strips = {
    caption: 'Yellow: the strips. The narrower they are, the smaller the gaps under the curve.',
    controls: [{ id: 'n', label: 'Number of strips n', min: 1, max: 60, step: 1, value: 6 }],
    draw(ctx, w, h, v, t, c) {
      const g = chart(ctx, c, w, h, 6, 5.4), dx = 6 / v.n; let sum = 0;
      for (let i = 0; i < v.n; i++) { const y = rate(i * dx); sum += y * dx; ctx.fillStyle = amber; ctx.fillRect(g.X(i * dx), g.Y(y), g.X(dx) - g.X(0), g.base - g.Y(y)); ctx.strokeStyle = c.bg; ctx.lineWidth = v.n > 30 ? 1 : 2; ctx.strokeRect(g.X(i * dx), g.Y(y), g.X(dx) - g.X(0), g.base - g.Y(y)); }
      g.curve(rate, c.accent, 4); g.frame(); font(ctx, w, 13, 18, 'italic '); ctx.fillStyle = c.ink; ctx.textAlign = 'center';
      if (v.n < 9) { const i = Math.min(v.n - 1, 2); ctx.fillText('Δx', g.X((i + 0.5) * dx), g.base + 14); ctx.fillText('f(xᵢ)', g.X((i + 0.5) * dx), g.Y(rate(i * dx) / 2)); }
      return `Δx = ${dx.toFixed(2)}, sum = ${sum.toFixed(3)}, true area = ${total(6).toFixed(3)}`;
    },
  };

  // ---------- A pyramid from square plates: the integral of x² (3-D) ----------
  const pyramid = {
    caption: 'Square plates with the side x, stacked along x. The outline is a cube with the side b.',
    smooth: true,
    turn: { yaw: 0.6, pitch: 0.35 },
    controls: [{ id: 'n', label: 'Number of plates n', min: 1, max: 30, step: 1, value: 5 }],
    draw(ctx, w, h, v, t, c, target, view) {
      const s = space(ctx, view, w / 2, h / 2, h * 0.52), n = target.n; let sum = 0;
      for (let i = 1; i <= n; i++) {
        const a = i / n; sum += (a * a) / n;
        s.box([-0.5, -0.5, 0.5 - a], [-0.5 + a, -0.5 + a, 0.5 - (i - 1) / n], i % 2 ? '#2f93a3' : '#7fbcc7', { edge: n > 16 ? null : '#1b1a17', width: 1 });
      }
      s.box([-0.5, -0.5, -0.5], [0.5, 0.5, 0.5], null, { edge: c.soft, width: 1.5 });
      s.render(c.bg);
      return `${n} plates fill ${(100 * sum).toFixed(1)}% of the cube. The exact share is 33.3%, one third.`;
    },
  };

  // ---------- The fundamental theorem (2-D) ----------
  const f1 = x => 1.6 + 0.9 * Math.sin(1.1 * x) + 0.18 * x, A1 = x => 1.6 * x - (0.9 / 1.1) * (Math.cos(1.1 * x) - 1) + 0.09 * x * x;
  const theorem = {
    caption: 'Above: a curve f and the area A(x) under it. Below: how big that area is. Drag to the right and compare the height above with the steepness below.',
    smooth: true,
    grab: [0.08, 0.96],
    controls: [{ id: 'x', label: 'x', min: 0, max: 5.5, step: 0.05, value: 2.2, unit: '' }],
    draw(ctx, w, h, v, t, c, target) {
      const left = w * 0.08, right = w * 0.96, X = x => left + (x / 6) * (right - left), up = y => h * (0.46 - 0.4 * (y / 3.8)), low = y => h * (0.95 - 0.38 * (y / 14)), d = 0.4;
      const line = (f, Y, colour, width, to) => { ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.beginPath(); for (let i = 0; i <= 100; i++) ctx.lineTo(X((to * i) / 100), Y(f((to * i) / 100))); ctx.stroke(); };
      const fill = (a, b, colour, alpha) => { ctx.fillStyle = colour; ctx.globalAlpha = alpha; ctx.beginPath(); ctx.moveTo(X(a), up(0)); for (let i = 0; i <= 40; i++) { const x = a + ((b - a) * i) / 40; ctx.lineTo(X(x), up(f1(x))); } ctx.lineTo(X(b), up(0)); ctx.fill(); ctx.globalAlpha = 1; };
      fill(0, v.x, c.second, 0.4); fill(v.x, v.x + d, amber, 0.95);
      line(f1, up, c.second, 5, 6); line(A1, low, c.line, 4, 6); line(A1, low, c.accent, 5, Math.max(0.01, v.x));
      ctx.fillStyle = c.ink; ctx.fillRect(left, up(0), right - left, 2); ctx.fillRect(left, low(0), right - left, 2);
      const m = f1(v.x), y = A1(v.x);
      ctx.strokeStyle = c.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(v.x - 0.5), low(y - 0.5 * m)); ctx.lineTo(X(v.x + 0.7), low(y + 0.7 * m)); ctx.stroke();
      dotAt(ctx, X(v.x), up(m), 7, c.second, c.bg); dotAt(ctx, X(v.x), low(y), 7, c.accent, c.bg);
      font(ctx, w, 13, 17, 'italic '); ctx.fillStyle = c.ink; ctx.textAlign = 'center';
      if (v.x > 1) ctx.fillText('A(x)', X(v.x / 2), up(f1(v.x / 2) / 2)); ctx.fillText('f(x)·h', X(v.x + d / 2), up(0) + 14); ctx.textAlign = 'left'; ctx.fillText('f', left + 6, h * 0.05); ctx.fillText('A', left + 6, h * 0.6);
      return `Height of f: ${f1(target.x).toFixed(2)}. Slope of A: ${f1(target.x).toFixed(2)}. They are always the same.`;
    },
  };

  // ---------- Substitution: the same area on two rulers (2-D) ----------
  const swap = {
    caption: 'Left: the area under 2x·cos(x²). Right: the area under cos(u), with u = x². Each strip changes its shape, but its area stays the same.',
    smooth: true,
    controls: [{ id: 'b', label: 'Upper limit b', min: 0.2, max: 1.25, step: 0.05, value: 1, unit: '' }],
    draw(ctx, w, h, v, t, c, target) {
      const n = 8, sides = [{ at: 0.05, end: 1.35, high: 2, f: x => 2 * x * Math.cos(x * x), map: q => Math.sqrt(q), name: '2x·cos(x²)' }, { at: 0.54, end: 1.8, high: 2, f: Math.cos, map: q => q, name: 'cos u' }], U = v.b ** 2;
      font(ctx, w, 13, 17, 'italic ');
      for (const s of sides) {
        const left = w * s.at, wide = w * 0.41, base = h * 0.86, X = x => left + (x / s.end) * wide, Y = y => base - (y / s.high) * h * 0.72;
        for (let i = 0; i < n; i++) { const a = s.map((U * i) / n), b = s.map((U * (i + 1)) / n); ctx.fillStyle = i % 2 ? '#2f93a3' : amber; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.moveTo(X(a), base); for (let k = 0; k <= 12; k++) { const x = a + ((b - a) * k) / 12; ctx.lineTo(X(x), Y(s.f(x))); } ctx.lineTo(X(b), base); ctx.fill(); ctx.globalAlpha = 1; }
        ctx.strokeStyle = c.accent; ctx.lineWidth = 4; ctx.beginPath(); for (let i = 0; i <= 80; i++) { const x = (s.end * i) / 80, y = s.f(x); if (y >= 0) ctx.lineTo(X(x), Y(y)); } ctx.stroke();
        ctx.fillStyle = c.ink; ctx.fillRect(left, base, wide, 2); ctx.textAlign = 'center'; ctx.fillText(s.name, left + wide / 2, h * 0.06); ctx.fillText(s === sides[0] ? 'x' : 'u', left + wide, base + 14);
      }
      return `Both areas are sin(b²) = ${Math.sin(target.b ** 2).toFixed(3)}`;
    },
  };

  // ---------- Integration by parts (2-D) ----------
  const parts = {
    caption: 'The curve cuts the big rectangle into two pieces: one lies beside it and one lies under it.',
    smooth: true,
    draw(ctx, w, h, v, t, c) {
      const size = h * 0.76, left = w / 2 - size * 0.65, base = h * 0.9, U = 1.3 * size, V = size, at = q => [left + U * q, base - V * (0.25 * q + 0.75 * q * q)];
      const curve = () => { for (let i = 0; i <= 60; i++) ctx.lineTo(...at(i / 60)); };
      ctx.fillStyle = amber; ctx.globalAlpha = 0.8 * v.under; ctx.beginPath(); ctx.moveTo(left, base); curve(); ctx.lineTo(left + U, base); ctx.fill();
      ctx.fillStyle = '#2f93a3'; ctx.globalAlpha = 0.65 * v.beside; ctx.beginPath(); ctx.moveTo(left, base); curve(); ctx.lineTo(left, base - V); ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = c.ink; ctx.lineWidth = 2.5; ctx.strokeRect(left, base - V, U, V); ctx.strokeStyle = c.accent; ctx.lineWidth = 5; ctx.beginPath(); curve(); ctx.stroke();
      font(ctx, w, 16, 21, 'italic '); ctx.fillStyle = c.ink; ctx.textAlign = 'center'; ctx.fillText('u', left + U / 2, base + 13); ctx.fillText('v', left - 15, base - V / 2);
      if (v.under > 0.5) ctx.fillText('∫ v du', left + U * 0.76, base - V * 0.2); if (v.beside > 0.5) ctx.fillText('∫ u dv', left + U * 0.25, base - V * 0.62);
    },
  };

  // ---------- Discs in a round hill (3-D) ----------
  const discs = {
    caption: 'The speed of a fluid in a pipe drawn as a hill: fast in the middle, zero at the wall. The outline is a full cylinder.',
    turn: { yaw: 0.5, pitch: 0.32 },
    controls: [{ id: 'n', label: 'Number of rings', min: 2, max: 24, step: 1, value: 6 }],
    draw(ctx, w, h, v, t, c, target, view) {
      const s = space(ctx, view, w / 2, h * 0.52, h * 0.42), n = v.n, low = -0.6, tall = 1.2; let volume = 0, below = 0;
      for (let i = n - 1; i >= 0; i--) { // rings from the outside in; each is as high as the hill in its middle
        const out = (i + 1) / n, high = 1 - ((i + 0.5) / n) ** 2;
        volume += high * (out * out - (i / n) ** 2);
        s.tube(0, 0, low + tall * below, low + tall * high, out, { level: low + tall * high, fill: i % 2 ? '#2f93a3' : '#7fbcc7', edge: n > 16 ? null : '#1b1a17', width: 1 });
        below = high;
      }
      for (const z of [low, low + tall]) for (let i = 0; i < 48; i++) { const p = k => [Math.cos((k * Math.PI) / 24), Math.sin((k * Math.PI) / 24), z]; s.line(p(i), p(i + 1), c.soft, 1.5); }
      s.render(c.bg);
      return `${n} rings fill ${(100 * volume).toFixed(2)}% of the cylinder. The exact answer is one half.`;
    },
  };

  // ---------- Numerical integration (2-D) ----------
  const fn = x => 0.6 + 1.5 * Math.exp(-((x - 1.1) ** 2) * 1.6) + 0.35 * x, methods = ['Rectangles', 'Trapezoids', 'Simpson'];
  const exact = (() => { let sum = 0; const n = 4000; for (let i = 0; i < n; i++) sum += fn((4 * (i + 0.5)) / n) * (4 / n); return sum; })();
  const numeric = {
    caption: 'Three ways to replace the curve: by flat steps, by straight lines, or by small parabolas.',
    controls: [{ id: 'n', label: 'Number of pieces', min: 2, max: 20, step: 2, value: 4 }, { id: 'way', label: 'Method', value: 0, options: methods.map((label, value) => ({ value, label })) }],
    draw(ctx, w, h, v, t, c) {
      const g = chart(ctx, c, w, h, 4, 2.9), d = 4 / v.n; let sum = 0;
      const piece = (a, b, top) => { ctx.fillStyle = amber; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.moveTo(g.X(a), g.base); for (let k = 0; k <= 16; k++) { const x = a + ((b - a) * k) / 16; ctx.lineTo(g.X(x), g.Y(top(x))); } ctx.lineTo(g.X(b), g.base); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = c.ink; ctx.lineWidth = 1.5; ctx.stroke(); };
      if (v.way < 2) for (let i = 0; i < v.n; i++) { const a = i * d, b = a + d, p = fn(a), q = fn(b); piece(a, b, v.way ? x => p + ((q - p) * (x - a)) / d : () => p); sum += v.way ? ((p + q) / 2) * d : p * d; }
      else for (let i = 0; i < v.n; i += 2) { const a = i * d, p = fn(a), q = fn(a + d), r = fn(a + 2 * d); piece(a, a + 2 * d, x => { const s = (x - a) / d; return (p * (s - 1) * (s - 2)) / 2 - q * s * (s - 2) + (r * s * (s - 1)) / 2; }); sum += (d / 3) * (p + 4 * q + r); }
      g.curve(fn, c.accent, 4); g.frame();
      return `${methods[v.way]}: ${sum.toFixed(4)}. True: ${exact.toFixed(4)}. Error: ${Math.abs(sum - exact).toFixed(4)}`;
    },
  };

  // ---------- Lower and upper sums (2-D) ----------
  const squeeze = {
    caption: 'Blue boxes lie completely under the curve. Red boxes on top of them reach completely over it. The true area is trapped between the two.',
    controls: [{ id: 'n', label: 'Number of pieces', min: 2, max: 60, step: 1, value: 6 }],
    draw(ctx, w, h, v, t, c) {
      const g = chart(ctx, c, w, h, 4, 2.9), d = 4 / v.n; let low = 0, high = 0;
      for (let i = 0; i < v.n; i++) {
        let a = Infinity, b = -Infinity; for (let k = 0; k <= 24; k++) { const y = fn((i + k / 24) * d); a = Math.min(a, y); b = Math.max(b, y); }
        low += a * d; high += b * d; const x = g.X(i * d), wide = g.X(d) - g.X(0);
        ctx.fillStyle = c.second; ctx.globalAlpha = 0.5; ctx.fillRect(x, g.Y(a), wide, g.base - g.Y(a)); ctx.fillStyle = c.accent; ctx.globalAlpha = 0.45; ctx.fillRect(x, g.Y(b), wide, g.Y(a) - g.Y(b)); ctx.globalAlpha = 1;
        ctx.strokeStyle = c.bg; ctx.lineWidth = v.n > 30 ? 0.7 : 1.5; ctx.strokeRect(x, g.Y(b), wide, g.base - g.Y(b));
      }
      g.curve(fn, c.ink, 4); g.frame();
      return `Lower sum ${low.toFixed(3)} ≤ area ≤ upper sum ${high.toFixed(3)}. The gap is ${(high - low).toFixed(3)}`;
    },
  };

  // ---------- One hard curve made of two easy ones (2-D) ----------
  const split = {
    caption: 'The black curve is 1/(x(1−x)). At every place it is exactly the sum of the two simple curves, 1/x and 1/(1−x).',
    smooth: true,
    grab: [0.08, 0.96],
    controls: [{ id: 'x', label: 'x', min: 0.1, max: 0.9, step: 0.01, value: 0.3, unit: '' }],
    draw(ctx, w, h, v, t, c, target) {
      const left = w * 0.08, right = w * 0.96, base = h * 0.88, top = h * 0.06, X = x => left + ((x - 0.1) / 0.8) * (right - left), Y = y => base - (y / 11.6) * (base - top), bar = w * 0.03;
      const curve = (f, colour, width) => { ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.beginPath(); for (let i = 0; i <= 120; i++) { const x = 0.1 + (0.8 * i) / 120; ctx.lineTo(X(x), Y(f(x))); } ctx.stroke(); };
      ctx.fillStyle = c.ink; ctx.fillRect(left, base, right - left, 2);
      const a = 1 / v.x, b = 1 / (1 - v.x);
      ctx.fillStyle = '#2f93a3'; ctx.fillRect(X(v.x) - bar / 2, Y(a), bar, base - Y(a)); ctx.fillStyle = amber; ctx.fillRect(X(v.x) - bar / 2, Y(a + b), bar, Y(a) - Y(a + b));
      curve(x => 1 / x, '#2f93a3', 4); curve(x => 1 / (1 - x), '#d9a300', 4); curve(x => 1 / (x * (1 - x)), c.ink, 5); dotAt(ctx, X(v.x), Y(a + b), 7, c.accent, c.bg);
      const p = 1 / target.x, q = 1 / (1 - target.x);
      return `At x = ${target.x.toFixed(2)}: ${p.toFixed(2)} + ${q.toFixed(2)} = ${(p + q).toFixed(2)}`;
    },
  };

  addLesson({
    id: 'integral',
    group: 'Maths',
    title: 'Integral',
    needs: ['derivative'],
    blocks: [
      { heading: 'The idea' },
      { text: 'A tap gives 3 litres per minute. After 6 minutes you have 18 litres, because $3 \\times 6 = 18$. But what if someone keeps opening the tap, so that the flow is different in every second? You can no longer multiply. You have to <strong>add up</strong> many small amounts.' },
      { text: 'On a graph, each small amount is a thin strip: its height is the flow, and its width is a short time. All strips together make the area under the curve. So the area is the water in the bucket.' },
      { figure: tap },

      { heading: 'Definition' },
      { text: 'Cut the stretch from $a$ to $b$ into $n$ pieces of the width $\\Delta x$. In each piece, act as if the height did not change. Multiply, and add everything up.' },
      { figure: strips },
      { equation: tex`\int_a^b f(x)\,dx = \lim_{n\to\infty}\sum_{i=1}^{n} f(x_i)\,\Delta x`, note: 'Here $\\Delta x = \\frac{b-a}{n}$. The sign $\\int$ is an old letter S for “sum”. $f(x)\\,dx$ is one very thin strip. The letters $a$ and $b$ say where to start and where to stop. This is called the Riemann integral.' },

      { heading: 'Using the definition' },
      { text: 'Let us do it honestly once, for $f(x) = x$ from 0 to $b$. We need one fact about sums: $1 + 2 + \\dots + n = \\frac{n(n+1)}{2}$.' },
      { steps: [
        { maths: tex`x_i = \frac{i\,b}{n}, \quad \Delta x = \frac{b}{n}`, why: 'The places of the strips and their width.' },
        { maths: tex`\sum_{i=1}^n \frac{i\,b}{n}\cdot\frac{b}{n} = \frac{b^2}{n^2}\sum_{i=1}^n i`, why: 'Height times width, added up. What does not depend on $i$ may go in front.' },
        { maths: tex`= \frac{b^2}{n^2}\cdot\frac{n(n+1)}{2} = \frac{b^2}{2}\left(1 + \frac1n\right)`, why: 'Use the fact about the sum.' },
        { maths: tex`\int_0^b x\,dx = \frac{b^2}{2}`, why: 'Let $n$ grow without end. $1/n$ goes to zero. The answer is the area of a triangle, as it should be.' },
      ] },
      { text: 'For $x^2$ we can even build the sum. Take square plates whose side is $x$, and stack them. They make a pyramid. The more plates, the closer it comes to one third of the cube.' },
      { figure: pyramid },
      { equation: tex`\sum_{i=1}^{n}\left(\frac{i b}{n}\right)^2\frac{b}{n} = \frac{b^3}{n^3}\cdot\frac{n(n+1)(2n+1)}{6} \;\rightarrow\; \frac{b^3}{3}`, note: 'So $\\int_0^b x^2\\,dx = \\frac{b^3}{3}$.' },

      { heading: 'The big shortcut' },
      { text: 'If we had to add strips every time, nobody would use integrals. Luckily there is a shortcut, and it is one of the most important discoveries in mathematics. Let $A(x)$ be the area from the start up to $x$. Now move $x$ a tiny bit to the right. How much area is added? Just one thin yellow strip.' },
      { figure: theorem },
      { steps: [
        { maths: tex`A(x+h) - A(x) \approx f(x)\,h`, why: 'The new strip is $f(x)$ high and $h$ wide.' },
        { maths: tex`\frac{A(x+h)-A(x)}{h} \approx f(x)`, why: 'Divide by $h$. On the left is exactly the definition of the <a href="#derivative">derivative</a>.' },
        { maths: tex`A'(x) = f(x)`, why: 'Let $h$ go to zero. <strong>The slope of the area is the height of the curve.</strong>' },
        { maths: tex`\int_a^b f(x)\,dx = F(b) - F(a)`, why: 'So you only need a function $F$ whose derivative is $f$. Take its value at the end and subtract its value at the start. This is the <strong>fundamental theorem of calculus</strong>.' },
      ] },
      { text: 'Such a function $F$ is called an antiderivative. You can always add a constant to it, because a constant has no slope. That is why we write $+\\,C$ when there are no limits.' },
      { steps: [
        { maths: tex`\int x^n\,dx = \frac{x^{n+1}}{n+1} + C \quad (n \neq -1)`, why: 'The power rule backwards.' },
        { maths: tex`\int \frac1x\,dx = \ln|x| + C`, why: 'The one case that the power rule leaves out. You need it for <a href="#well">flow to a well</a>.' },
        { maths: tex`\int e^{kx}\,dx = \frac{1}{k}e^{kx} + C`, why: 'Check it by taking the derivative.' },
        { maths: tex`\int \sin x\,dx = -\cos x + C`, why: 'And $\\int\\cos x\\,dx = \\sin x + C$.' },
        { maths: tex`\int (a f + b g)\,dx = a\!\int\! f\,dx + b\!\int\! g\,dx`, why: 'Sums and constants may be taken apart.' },
      ] },

      { heading: 'Substitution' },
      { text: 'What do you do if the function is not in the table? The first method is the <strong>chain rule backwards</strong>. If you see an inner function and also its derivative, give the inner function a new name. The strips change their width and their height, but each one keeps its area.' },
      { figure: swap },
      { equation: tex`\int f\big(g(x)\big)\,g'(x)\,dx = \int f(u)\,du, \qquad u = g(x)`, note: 'Do not forget to change the limits too: from $g(a)$ to $g(b)$.' },
      { steps: [
        { maths: tex`\int_0^b 2x\cos(x^2)\,dx`, why: 'The inner function is $u = x^2$, and its derivative $2x$ is there as well.' },
        { maths: tex`du = 2x\,dx`, why: 'So $2x\\,dx$ can be replaced by $du$.' },
        { maths: tex`= \int_0^{b^2}\cos u\,du = \sin(b^2)`, why: 'The new integral is in the table.' },
      ] },

      { heading: 'By parts' },
      { text: 'The second method is the <strong>product rule backwards</strong>. It helps when two very different functions are multiplied, for example $x$ and $e^x$. A picture explains it best.' },
      { build: {
        figure: parts,
        steps: [
          { maths: tex`u\,v`, why: 'A rectangle with the sides $u$ and $v$.', set: { under: 0, beside: 0 } },
          { maths: tex`\int v\,du`, why: 'The part under the curve.', set: { under: 1, beside: 0 } },
          { maths: tex`\int u\,dv`, why: 'The part beside the curve.', set: { under: 1, beside: 1 } },
          { maths: tex`\int u\,dv = u\,v - \int v\,du`, why: 'Both parts together make the rectangle. So if one of them is hard, calculate the other one and subtract it.', set: { under: 1, beside: 1 } },
        ],
      } },
      { text: 'Here is a real example from reservoir engineering. To find the average pressure around a well you need the integral of $r\\ln r$.' },
      { steps: [
        { maths: tex`u = \ln r, \quad dv = r\,dr`, why: 'Choose $u$ so that it gets simpler when you take the derivative.' },
        { maths: tex`du = \frac{dr}{r}, \quad v = \frac{r^2}{2}`, why: 'One derivative and one integral.' },
        { maths: tex`\int r\ln r\,dr = \frac{r^2}{2}\ln r - \int \frac{r^2}{2}\cdot\frac{dr}{r}`, why: 'Put them into the formula. The new integral is only $\\int \\frac r2\\,dr$.' },
        { maths: tex`= \frac{r^2}{2}\ln r - \frac{r^2}{4} + C`, why: 'Done.' },
      ] },

      { heading: 'Partial fractions' },
      { text: 'The third method is for fractions with a product at the bottom. Break them into simple fractions first.' },
      { steps: [
        { maths: tex`\frac{1}{x(1-x)} = \frac{A}{x} + \frac{B}{1-x}`, why: 'We want to find the numbers $A$ and $B$.' },
        { maths: tex`1 = A(1-x) + B\,x`, why: 'Multiply by $x(1-x)$. Put in $x = 0$ to get $A = 1$, and $x = 1$ to get $B = 1$.' },
        { maths: tex`\int\frac{dx}{x(1-x)} = \ln|x| - \ln|1-x| + C`, why: 'Now both pieces are in the table. The second minus sign comes from the chain rule.' },
      ] },

      { figure: split },

      { heading: 'Areas and volumes' },
      { text: 'You can add up more than flat strips. In a round pipe, the fluid at the distance $r$ from the middle moves through a thin ring. The ring has the length $2\\pi r$ and the width $dr$. Add the flow through all the rings, and you have the flow in the pipe.' },
      { figure: discs },
      { equation: tex`\begin{aligned} q &= \int_0^R u(r)\,2\pi r\,dr \\ &= \int_0^R u_0\left(1-\frac{r^2}{R^2}\right)2\pi r\,dr = \frac{u_0}{2}\,\pi R^2 \end{aligned}`, note: 'This is why the average speed in <a href="#pipe-flow">pipe flow</a> is half of the highest speed.' },
      { equation: tex`\bar f = \frac{1}{b-a}\int_a^b f(x)\,dx`, note: 'The average of a function: the whole area, spread evenly over the width.' },

      { heading: 'With a computer' },
      { text: 'Many integrals have no neat answer at all, and measured data has no formula. Then you go back to adding pieces, but you do it cleverly. Try the three methods with the same number of pieces and compare the errors.' },
      { figure: numeric },
      { steps: [
        { maths: tex`h\,(f_0 + f_1 + \dots + f_{n-1})`, why: '<strong>Rectangles.</strong> Half the width, about half the error.' },
        { maths: tex`h\left(\tfrac{f_0}{2} + f_1 + \dots + f_{n-1} + \tfrac{f_n}{2}\right)`, why: '<strong>Trapezoids.</strong> Half the width, a quarter of the error.' },
        { maths: tex`\tfrac h3\,(f_0 + 4f_1 + 2f_2 + 4f_3 + \dots + f_n)`, why: '<strong>Simpson.</strong> It uses parabolas. Half the width gives about one sixteenth of the error. The number of pieces must be even.' },
      ] },

      { heading: 'Strict version' },
      { text: 'When is it allowed to speak of “the” area? The careful answer is to trap it. In every piece, take the lowest value of the function for one box and the highest value for another. The first sum is certainly too small, the second one certainly too large.' },
      { figure: squeeze },
      { equation: tex`\begin{gathered} L(f,P) = \sum_i m_i\,\Delta x_i, \quad U(f,P) = \sum_i M_i\,\Delta x_i \\ L(f,P) \;\le\; \int_a^b f\,dx \;\le\; U(f,P) \end{gathered}`, note: '$m_i$ is the lowest value (infimum) and $M_i$ the highest value (supremum) in piece $i$. $P$ is the way you cut the stretch into pieces.' },
      { equation: tex`\begin{gathered} f \text{ is integrable if for every } \varepsilon > 0\\ \text{there is a } P \text{ with } U(f,P) - L(f,P) < \varepsilon \end{gathered}`, note: 'In words: if you can make the gap as small as anyone asks, the area exists, and it is the one number in between.' },
      { text: 'Every function without jumps on a closed stretch passes this test. A few jumps do no harm either, because the boxes around them can be made very thin. But it can fail. Take a function that is 1 for every fraction and 0 for every other number. Each piece, however small, contains both kinds. So the lower sum is always 0 and the upper sum always 1, and this kind of integral does not exist.' },

      { heading: 'Practice' },
      { check: [
        { question: 'Calculate $\\int_1^3 (2x + 1)\\,dx$.', answer: '$[x^2 + x]_1^3 = (9+3) - (1+1) = 10$.' },
        { question: 'Calculate $\\int_{r_w}^{r_e}\\frac{dr}{r}$.', answer: '$\\ln r_e - \\ln r_w = \\ln\\frac{r_e}{r_w}$.' },
        { question: 'Calculate $\\int x\\,e^{x^2}dx$.', answer: 'Substitution $u = x^2$, $du = 2x\\,dx$: $\\frac12\\int e^u du = \\frac12 e^{x^2} + C$.' },
        { question: 'Calculate $\\int x\\,e^x\\,dx$.', answer: 'By parts with $u = x$, $dv = e^x dx$: $x e^x - \\int e^x dx = (x-1)\\,e^x + C$.' },
        { question: 'A well produced 100, 80 and 70 m³/day at the days 0, 10 and 20. Estimate the total with trapezoids.', answer: '$10\\left(\\frac{100}{2} + 80 + \\frac{70}{2}\\right) = 1650\\ \\text{m}^3$.' },
        { question: 'Find the average of $x^2$ between 0 and 3.', answer: '$\\frac13\\int_0^3 x^2dx = \\frac13\\cdot\\frac{27}{3} = 3$.' },
      ] },
    ],
  });
}
