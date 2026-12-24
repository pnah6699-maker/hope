{
  const tex = String.raw;

  // ---------- A leaking tank and its graph (3-D tank beside a graph) ----------
  const step = stopwatch();
  let time = 0;
  const leak = {
    caption: 'A tank with a hole in the bottom. The fuller it is, the faster it leaks.',
    animate: true,
    turn: { yaw: 0.4, pitch: 0.25 },
    controls: [
      { id: 'k', label: 'Size of the hole', min: 1, max: 5, step: 1, value: 2, unit: '' },
      { id: 'start', label: 'Level at the start', min: 40, max: 100, step: 10, value: 100, unit: 'cm' },
    ],
    draw(ctx, w, h, v, t, c, target, view) {
      time = (time + step(t).dt) % 9;
      const k = v.k * 0.16, now = v.start * Math.exp(-k * time), small = w < 500;
      const s = space(ctx, view, w * 0.21, h * 0.5, Math.min(h * 0.4, w * 0.17)), low = -0.8, tall = 1.75;
      s.tube(0, 0, low, low + tall, 0.62, { level: low + (tall * now) / 105, fill: c.second, edge: c.ink, width: 2 });
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w * 0.42, h); ctx.clip();
      s.render(c.bg);
      const out = s.at([0, 0, low]);
      ctx.fillStyle = c.second;
      const pace = 0.4 + now / 60;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(out.x, out.y + 10 + ((time * pace + i / 4) % 1) * h * 0.1, 2 + now / 40, 0, 2 * Math.PI); ctx.fill(); }
      ctx.restore();
      const left = w * 0.52, right = w * 0.96, base = h * 0.86, top = h * 0.1, X = q => left + (q / 9) * (right - left), Y = q => base - (q / 105) * (base - top);
      ctx.font = ctx.font.replace('16px', small ? '12px' : '15px');
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = c.line; ctx.lineWidth = 3;
      ctx.beginPath(); for (let i = 0; i <= 80; i++) ctx.lineTo(X((9 * i) / 80), Y(v.start * Math.exp((-k * 9 * i) / 80))); ctx.stroke();
      ctx.strokeStyle = c.second; ctx.lineWidth = 5;
      ctx.beginPath(); for (let i = 0; i <= 80; i++) ctx.lineTo(X((time * i) / 80), Y(v.start * Math.exp((-k * time * i) / 80))); ctx.stroke();
      const slope = -k * now, reach = 1.1;
      ctx.strokeStyle = c.accent; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(X(time), Y(now)); ctx.lineTo(X(Math.min(9, time + reach)), Y(Math.max(0, now + slope * Math.min(reach, 9 - time)))); ctx.stroke();
      ctx.fillStyle = c.accent;
      ctx.beginPath(); ctx.arc(X(time), Y(now), 7, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = c.ink;
      ctx.fillRect(left, base, right - left, 2); ctx.fillRect(left, top, 2, base - top);
      ctx.textAlign = 'left'; ctx.fillText('level', left + 7, top);
      ctx.textAlign = 'right'; ctx.fillText('time', right, base + 14);
      return `Level ${now.toFixed(0)} cm: it is falling by ${(k * now).toFixed(1)} cm every second`;
    },
  };

  const font = (ctx, w, small, large, style = '') => { ctx.font = style + ctx.font.replace(/\d+px/, (w < 500 ? small : large) + 'px'); ctx.textBaseline = 'middle'; };
  const dotAt = (ctx, x, y, r, fill, ring) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fillStyle = fill; ctx.fill(); if (ring) { ctx.strokeStyle = ring; ctx.lineWidth = 2; ctx.stroke(); } };
  const minus = (n, d = 2) => (n < 0 ? '−' : '') + Math.abs(n).toFixed(d);

  // ---------- A field of small arrows (2-D) ----------
  const rules = [
    { label: 'dy/dt = −0.8y', f: (t, y) => -0.8 * y }, { label: 'dy/dt = 1.2 − 0.8y', f: (t, y) => 1.2 - 0.8 * y }, { label: 'dy/dt = cos 2t', f: t => Math.cos(2 * t) }, { label: 'dy/dt = y(1 − y/2)', f: (t, y) => y * (1 - y / 2) },
  ];
  const field = {
    caption: 'At every place the rule says how steep the curve must be, and a short line shows it. Choose where to start: the curve can only follow the lines.',
    controls: [
      { id: 'y', label: 'Start value', min: 0, max: 3, step: 0.1, value: 2.5, unit: '' },
      { id: 'k', label: 'Rule', value: 0, options: rules.map((q, value) => ({ value, label: q.label })) },
    ],
    draw(ctx, w, h, v, t, c) {
      const { f } = rules[v.k], left = w * 0.06, wide = w * 0.89, top = h * 0.05, tall = h * 0.87, X = q => left + (q / 5) * wide, Y = q => top + tall - ((q + 0.3) / 3.5) * tall;
      ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (let i = 0; i <= 24; i++) for (let j = 0; j <= 14; j++) {
        const a = (i / 24) * 5, b = -0.2 + (j / 14) * 3.3, m = f(a, b), dx = 1, dy = (-m * (tall / 3.5)) / (wide / 5), n = Math.hypot(dx, dy), r = h * 0.02;
        ctx.strokeStyle = `hsl(${190 - 170 * Math.min(1, Math.abs(m) / 2)} 55% 48%)`; ctx.globalAlpha = 0.75;
        ctx.beginPath(); ctx.moveTo(X(a) - (dx / n) * r, Y(b) - (dy / n) * r); ctx.lineTo(X(a) + (dx / n) * r, Y(b) + (dy / n) * r); ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.lineCap = 'butt';
      ctx.save(); ctx.beginPath(); ctx.rect(left, top, wide, tall); ctx.clip();
      ctx.strokeStyle = c.accent; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.beginPath();
      let y = v.y; const d = 0.01; ctx.moveTo(X(0), Y(y));
      for (let q = 0; q < 5; q += d) { const m = f(q, y), n = f(q + d / 2, y + (m * d) / 2); y += n * d; ctx.lineTo(X(q + d), Y(y)); }
      ctx.stroke(); ctx.restore();
      dotAt(ctx, X(0), Y(v.y), 8, c.accent, c.bg);
      ctx.fillStyle = c.ink; ctx.fillRect(left, Y(0), wide, 2); ctx.fillRect(left, top, 2, tall); font(ctx, w, 13, 17, 'italic '); ctx.textAlign = 'right'; ctx.fillText('t', left + wide, Y(0) + 13); ctx.textAlign = 'left'; ctx.fillText('y', left + 8, top + 8);
      return `Start at y = ${v.y.toFixed(1)}. At t = 5 the curve has reached y = ${minus(y)}`;
    },
  };

  // ---------- A tank with a tap and a hole (2-D) ----------
  const filling = {
    caption: 'Water runs in at a steady rate q and leaks out faster when the level is high. Thin lines: other starting levels.',
    smooth: true,
    controls: [
      { id: 'q', label: 'Inflow q', min: 0, max: 40, step: 2, value: 20, unit: 'cm/min' }, { id: 'k', label: 'Leak k', min: 0.2, max: 1, step: 0.1, value: 0.4, unit: 'per min' }, { id: 'start', label: 'Level at the start', min: 0, max: 100, step: 5, value: 10, unit: 'cm' },
    ],
    draw(ctx, w, h, v, t, c, target) {
      const left = w * 0.08, right = w * 0.95, base = h * 0.88, top = h * 0.06, X = q => left + (q / 12) * (right - left), Y = q => base - (q / 110) * (base - top), end = v.q / v.k;
      const curve = (start, colour, width) => { ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.beginPath(); for (let i = 0; i <= 100; i++) ctx.lineTo(X((12 * i) / 100), Y(end + (start - end) * Math.exp((-v.k * 12 * i) / 100))); ctx.stroke(); };
      ctx.save(); ctx.beginPath(); ctx.rect(left, top, right - left, base - top); ctx.clip();
      for (const q of [0, 25, 50, 75, 100]) curve(q, c.line, 2);
      ctx.setLineDash([8, 6]); ctx.strokeStyle = oilColour; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(left, Y(end)); ctx.lineTo(right, Y(end)); ctx.stroke(); ctx.setLineDash([]);
      curve(v.start, c.second, 5); ctx.restore();
      dotAt(ctx, X(0), Y(v.start), 7, c.second, c.bg);
      ctx.fillStyle = c.ink; ctx.fillRect(left, base, right - left, 2); ctx.fillRect(left, top, 2, base - top);
      font(ctx, w, 12, 15); ctx.textAlign = 'left'; ctx.fillText('level (cm)', left + 7, top + 5); ctx.textAlign = 'right'; ctx.fillText('12 minutes', right, base + 14);
      ctx.fillStyle = oilColour; if (end < 104) ctx.fillText('q/k', right - 4, Y(end) - 13);
      return `Whatever the start, the level goes to q/k = ${(target.q / target.k).toFixed(0)} cm${target.q / target.k > 100 ? ', and the tank would overflow' : ''}`;
    },
  };

  // ---------- Steady pressure between two edges: straight and round flow (2-D) ----------
  const edges = {
    caption: 'The same two pressures at the edges, but two different shapes of rock. Left end: the well. Right end: the outer edge.',
    smooth: true,
    controls: [{ id: 'low', label: 'Pressure at the well', min: 50, max: 200, step: 10, value: 100, unit: 'bar' }, { id: 'high', label: 'Pressure at the edge', min: 100, max: 250, step: 10, value: 220, unit: 'bar' }],
    draw(ctx, w, h, v, t, c, target) {
      const left = w * 0.1, right = w * 0.95, base = h * 0.87, top = h * 0.07, X = q => left + q * (right - left), Y = q => base - (q / 260) * (base - top), ratio = 200;
      const flat = q => v.low + (v.high - v.low) * q, round = q => v.low + (v.high - v.low) * (Math.log(1 + q * (ratio - 1)) / Math.log(ratio));
      const curve = (f, colour) => { ctx.strokeStyle = colour; ctx.lineWidth = 5; ctx.beginPath(); for (let i = 0; i <= 200; i++) { const q = (i / 200) ** 2; ctx.lineTo(X(q), Y(f(q))); } ctx.stroke(); };
      ctx.fillStyle = c.ink; ctx.fillRect(left, base, right - left, 2); ctx.fillRect(left, top, 2, base - top);
      curve(flat, c.second); curve(round, c.accent);
      for (const [q, p] of [[0, v.low], [1, v.high]]) dotAt(ctx, X(q), Y(p), 8, c.ink, c.bg);
      font(ctx, w, 13, 17); ctx.textAlign = 'center'; ctx.fillStyle = c.accent; ctx.fillText('round flow to a well', X(0.34), Y(round(0.34)) - 17); ctx.fillStyle = c.second; ctx.fillText('flow in a straight line', X(0.62), Y(flat(0.62)) + 21);
      ctx.fillStyle = c.ink; ctx.textAlign = 'right'; for (const p of [0, 100, 200]) ctx.fillText(p, left - 7, Y(p));
      return `Halfway: ${flat(0.5).toFixed(0)} bar in straight flow, ${round(0.5).toFixed(0)} bar in round flow`;
    },
  };

  // ---------- Pressure evening out, as a landscape over place and time (3-D) ----------
  const waves = (x, time, n) => { let sum = 0; for (let m = 1; m <= 2 * n; m += 2) sum += (4 / (Math.PI * m)) * Math.sin(m * Math.PI * x) * Math.exp(-m * m * time); return sum; };
  const landscape = {
    caption: 'To the right: the place in the rock. Towards the back: time. The height is the pressure above its final value. The red line is the start.',
    smooth: true,
    turn: { yaw: 0.55, pitch: 0.4 },
    controls: [{ id: 'n', label: 'Number of waves', min: 1, max: 12, step: 1, value: 1 }],
    draw(ctx, w, h, v, t, c, target, view) {
      const s = space(ctx, view, w / 2, h * 0.6, Math.min(h * 0.5, w * 0.32)), nx = 36, ny = 20, n = target.n;
      const at = (i, j) => { const x = i / nx, time = 2.2 * (j / ny) ** 1.6; return [-1.1 + 2.2 * x, -0.8 + (1.6 * j) / ny, 0.62 * waves(x, time, n)]; };
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], level = Math.max(0, Math.min(1, q.reduce((a, p) => a + p[2], 0) / 4 / 0.75));
        s.face(q, `hsl(${200 - 170 * level} 55% ${46 + 12 * level}%)`, { edge: 'rgba(0,0,0,.18)', width: 0.7, mark: j === 0 ? { colour: '#c8202f', width: 4, points: [q[0], q[1]] } : null });
      }
      font(ctx, w, 14, 17, 'italic '); s.text('x', [0, -0.95, 0], c.ink); s.text('t', [1.25, 0, 0], c.ink); s.keep([0, 0, 0.8]);
      s.render(c.bg, { surface: true });
      return `${n} wave${n > 1 ? 's' : ''} added together: ${n < 3 ? 'the start is far from flat' : n < 8 ? 'the start gets close to a flat step' : 'the start is almost a flat step'}`;
    },
  };

  // ---------- Three ways to walk (2-D) ----------
  const f = (t, y) => -y + 2 * Math.sin(2 * t) + 1, truth = t => 1 + (2 * (Math.sin(2 * t) - 2 * Math.cos(2 * t))) / 5 + (2 - 1 + 4 / 5) * Math.exp(-t);
  const walkers = [
    { label: 'Euler', go: (t, y, d) => y + d * f(t, y) }, { label: 'Midpoint', go: (t, y, d) => y + d * f(t + d / 2, y + (d / 2) * f(t, y)) },
    { label: 'Runge–Kutta 4', go: (t, y, d) => { const a = f(t, y), b = f(t + d / 2, y + (d / 2) * a), e = f(t + d / 2, y + (d / 2) * b), g = f(t + d, y + d * e); return y + (d / 6) * (a + 2 * b + 2 * e + g); } },
  ];
  const walking = {
    caption: 'Grey: the true curve. Red: the curve found by walking in steps.',
    controls: [{ id: 'n', label: 'Number of steps', min: 3, max: 40, step: 1, value: 8 }, { id: 'way', label: 'Method', value: 0, options: walkers.map((q, value) => ({ value, label: q.label })) }],
    draw(ctx, w, h, v, t, c) {
      const left = w * 0.06, right = w * 0.96, base = h * 0.93, top = h * 0.05, end = 6, X = q => left + (q / end) * (right - left), Y = q => base - ((q + 1.4) / 4.6) * (base - top), d = end / v.n, points = [[0, 2]];
      for (let i = 0; i < v.n; i++) { const [q, y] = points[i]; points.push([q + d, walkers[v.way].go(q, y, d)]); }
      ctx.save(); ctx.beginPath(); ctx.rect(left, top, right - left, base - top); ctx.clip(); ctx.lineJoin = 'round';
      ctx.strokeStyle = c.line; ctx.lineWidth = 8; ctx.beginPath(); for (let i = 0; i <= 150; i++) ctx.lineTo(X((end * i) / 150), Y(truth((end * i) / 150))); ctx.stroke();
      ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.beginPath(); points.forEach(([q, y]) => ctx.lineTo(X(q), Y(y))); ctx.stroke();
      for (const [q, y] of points) dotAt(ctx, X(q), Y(y), v.n > 20 ? 4 : 6, c.accent, c.bg); ctx.restore();
      ctx.fillStyle = c.ink; ctx.fillRect(left, Y(0), right - left, 2); ctx.fillRect(left, top, 2, base - top);
      return `${walkers[v.way].label}, step ${d.toFixed(2)}: largest error ${Math.max(...points.map(([q, y]) => Math.abs(y - truth(q)))).toFixed(4)}`;
    },
  };

  // ---------- One start, many solutions (2-D) ----------
  const unsure = {
    caption: 'All these curves start at y = 0 and all of them obey the rule dy/dt = 2√y. The red one waits for a while before it leaves.',
    smooth: true,
    controls: [{ id: 'wait', label: 'Waiting time', min: 0, max: 3, step: 0.1, value: 1, unit: '' }],
    draw(ctx, w, h, v, t, c, target) {
      const left = w * 0.07, right = w * 0.95, base = h * 0.86, top = h * 0.07, X = q => left + (q / 4) * (right - left), Y = q => base - (q / 6) * (base - top);
      const curve = (wait, colour, width) => { ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.beginPath(); for (let i = 0; i <= 120; i++) { const q = (4 * i) / 120; ctx.lineTo(X(q), Y(q < wait ? 0 : (q - wait) ** 2)); } ctx.stroke(); };
      ctx.fillStyle = c.ink; ctx.fillRect(left, base, right - left, 2); ctx.fillRect(left, top, 2, base - top);
      ctx.save(); ctx.beginPath(); ctx.rect(left, top, right - left, base - top + 4); ctx.clip(); for (const q of [0, 0.5, 1, 1.5, 2, 2.5, 3]) curve(q, c.line, 2.5); curve(v.wait, c.accent, 5); ctx.restore();
      dotAt(ctx, X(0), Y(0), 8, c.ink, c.bg);
      return `y = 0 until t = ${target.wait.toFixed(1)}, then y = (t − ${target.wait.toFixed(1)})². It obeys the rule at every moment.`;
    },
  };

  // ---------- The same share is lost in every step (2-D) ----------
  const halves = {
    caption: 'Every bar stands one half-life later than the bar before it, and it is always half as high.',
    smooth: true,
    controls: [{ id: 'k', label: 'k', min: 0.2, max: 1.5, step: 0.1, value: 0.5, unit: 'per minute' }],
    draw(ctx, w, h, v, t, c, target) {
      const left = w * 0.07, right = w * 0.96, base = h * 0.87, top = h * 0.07, X = q => left + (q / 8) * (right - left), Y = q => base - (q / 105) * (base - top), half = Math.LN2 / v.k;
      font(ctx, w, 11, 15); ctx.textAlign = 'center';
      for (let i = 0; i * half <= 8 && i < 24; i++) { const y = 100 / 2 ** i, bw = Math.min(w * 0.04, (X(half) - X(0)) * 0.55); ctx.fillStyle = i % 2 ? '#7fbcc7' : '#2f93a3'; ctx.fillRect(X(i * half) - (i ? bw / 2 : 0), Y(y), i ? bw : bw / 2, base - Y(y)); ctx.fillStyle = c.ink; if (i < 5) ctx.fillText(+y.toFixed(1) + '%', X(i * half) + (i ? 0 : bw), Y(y) - 11); }
      ctx.strokeStyle = c.accent; ctx.lineWidth = 4; ctx.beginPath(); for (let i = 0; i <= 120; i++) ctx.lineTo(X((8 * i) / 120), Y(100 * Math.exp((-v.k * 8 * i) / 120))); ctx.stroke();
      ctx.fillStyle = c.ink; ctx.fillRect(left, base, right - left, 2); ctx.textAlign = 'right'; ctx.fillText('8 minutes', right, base + 14);
      return `Half-life = ln 2 / k = 0.693 / ${target.k.toFixed(1)} = ${(Math.LN2 / target.k).toFixed(2)} minutes`;
    },
  };

  addLesson({
    id: 'diff-equation',
    group: 'Maths',
    title: 'Differential equation',
    needs: ['derivative', 'integral'],
    blocks: [
      { heading: 'The idea' },
      { text: 'In an ordinary equation you look for a number. If $x + 3 = 5$, then $x$ is 2. In a <strong>differential equation</strong> you look for a whole curve. The equation does not say what the curve is. It only gives you a rule for how the curve <strong>changes</strong>.' },
      { text: 'A leaking tank is a good example. When it is full, the water shoots out of the hole. When it is almost empty, it only drips. In one sentence: the higher the level, the faster it falls.' },
      { figure: leak },
      { equation: tex`\frac{dh}{dt} = -k\,h, \qquad h(0) = h_0`, note: 'Left: how fast the level $h$ changes. Right: the rule. $k$ depends on the size of the hole. The second part says where we start. (For a real hole the rule is a little different, with $\\sqrt h$. This simpler one appears everywhere in nature.)' },

      { heading: 'Seeing it' },
      { text: 'Before we solve anything, it helps to look at the rule. At every point of the graph it tells you a slope. Draw a short line with that slope at many points, and you get a field that looks like grass in the wind. A solution is a curve that follows the grass everywhere.' },
      { figure: field },
      { equation: tex`\frac{dy}{dt} = f(t,\,y)`, note: 'The general form of a first-order equation. “First order” means that only the first derivative appears.' },

      { heading: 'Separating' },
      { text: 'This is the first and simplest method. Bring everything with $h$ to one side and everything with $t$ to the other. Then integrate both sides.' },
      { steps: [
        { maths: tex`\frac{dh}{h} = -k\,dt`, why: 'Divide by $h$ and multiply by $dt$.' },
        { maths: tex`\int_{h_0}^{h}\frac{dh'}{h'} = -k\int_0^t dt'`, why: 'Add up from the start to now. The little marks only keep the names apart.' },
        { maths: tex`\ln\frac{h}{h_0} = -k\,t`, why: 'Both <a href="#integral">integrals</a> are in the table.' },
        { maths: tex`h = h_0\,e^{-k t}`, why: 'Undo the logarithm with $e$. In every second the tank loses the same <strong>share</strong> of its water.' },
        { maths: tex`\frac{dh}{dt} = -k\,h_0\,e^{-kt} = -k\,h \;\checkmark`, why: 'Always check: put the answer back into the rule.' },
      ] },

      { figure: halves },

      { heading: 'Integrating factor' },
      { text: 'Now open a tap above the tank. Water comes in at a steady rate $q$, and the variables can no longer be separated so easily. There is a clever trick: multiply everything by a function that turns the left side into the derivative of one single product.' },
      { figure: filling },
      { steps: [
        { maths: tex`\frac{dh}{dt} + k\,h = q`, why: 'The rule, with everything that contains $h$ on the left.' },
        { maths: tex`e^{kt}\frac{dh}{dt} + k\,e^{kt}h = q\,e^{kt}`, why: 'Multiply by $e^{kt}$, the integrating factor.' },
        { maths: tex`\frac{d}{dt}\left(e^{kt}h\right) = q\,e^{kt}`, why: 'Now the left side is exactly what the product rule gives for $e^{kt}\\,h$.' },
        { maths: tex`e^{kt}h - h_0 = \frac qk\left(e^{kt} - 1\right)`, why: 'Integrate from 0 to $t$.' },
        { maths: tex`h = \frac qk + \left(h_0 - \frac qk\right)e^{-kt}`, why: 'Solve for $h$. The second part dies out, and the level settles at $q/k$. There, as much leaks out as comes in.' },
      ] },
      { equation: tex`\begin{gathered} y' + p(t)\,y = g(t), \quad \mu = e^{\int p\,dt} \\ y = \frac{1}{\mu}\left(\int \mu\,g\,dt + C\right) \end{gathered}`, note: 'The same trick for every linear equation of first order. (This $\\mu$ is only a name here. It has nothing to do with viscosity.)' },

      { heading: 'Second order' },
      { text: 'In a rock with steady flow, the pressure line has no reason to bend. So the rule is about the second <a href="#derivative">derivative</a>. You integrate twice, and each time a constant appears. To find two constants you need two facts: the pressures at the two edges.' },
      { figure: edges },
      { steps: [
        { maths: tex`\frac{d^2P}{dx^2} = 0`, why: 'Flow in a straight line.' },
        { maths: tex`P = C_1x + C_2`, why: 'Integrate twice. The solution is a straight line.' },
        { maths: tex`\frac{1}{r}\frac{d}{dr}\left(r\frac{dP}{dr}\right) = 0`, why: 'Round flow to a well. The rings get smaller towards the middle, which brings in the $r$.' },
        { maths: tex`r\frac{dP}{dr} = C_1 \;\Rightarrow\; P = C_1\ln r + C_2`, why: 'Integrate, divide by $r$, and integrate again. That is where the logarithm in <a href="#well">flow to a well</a> comes from.' },
        { maths: tex`P = P_w + (P_e - P_w)\,\frac{\ln(r/r_w)}{\ln(r_e/r_w)}`, why: 'Use the two edges, $P(r_w) = P_w$ and $P(r_e) = P_e$, to find the constants.' },
      ] },
      { text: 'Facts about the start are called <strong>initial conditions</strong>, and facts about the edges are called <strong>boundary conditions</strong>. Without them, an equation has endlessly many solutions.' },

      { heading: 'Place and time' },
      { text: 'If the pressure depends on place and on time, partial derivatives appear, and we speak of a <strong>partial differential equation</strong>. The <a href="#diffusivity">diffusivity equation</a> is one of them. The classic way to solve it is to look for solutions that are a product: one part knows only about the place, the other one only about the time.' },
      { steps: [
        { maths: tex`\frac{\partial P}{\partial t} = \eta\,\frac{\partial^2P}{\partial x^2}, \quad P = X(x)\,T(t)`, why: 'Put the product into the equation. At both ends, $x = 0$ and $x = L$, we hold $P = 0$.' },
        { maths: tex`\frac{T'}{\eta\,T} = \frac{X''}{X} = -\lambda^2`, why: 'The left side depends only on $t$, the right side only on $x$. They can be equal only if both are the same fixed number.' },
        { maths: tex`X = \sin\frac{n\pi x}{L}, \quad T = e^{-\eta\,(n\pi/L)^2t}`, why: 'Two simple equations. Only waves that fit between the ends are allowed: $n = 1, 2, 3, \\dots$' },
        { maths: tex`P = \sum_n b_n \sin\frac{n\pi x}{L}\;e^{-\eta(n\pi/L)^2t}`, why: 'The equation is linear, so we may add the waves. The numbers $b_n$ are chosen so that the sum matches the start. This is a <strong>Fourier series</strong>.' },
      ] },
      { figure: landscape },
      { text: 'Look towards the back of the picture. Narrow waves die out very quickly, because $n^2$ stands in the exponent. After a short time only the widest wave is left. That is why every bump in the pressure becomes smooth.' },

      { heading: 'With a computer' },
      { text: 'Most real equations have no neat solution. Then you walk: you are at a point, the rule tells you the direction, you take a step, and you ask again. The simplest way to walk is not the best one, though. It pays to look ahead before you step.' },
      { figure: walking },
      { steps: [
        { maths: tex`y_{n+1} = y_n + h\,f(t_n, y_n)`, why: '<strong>Euler.</strong> Use the slope where you stand. Half the step gives half the error.' },
        { maths: tex`y_{n+1} = y_n + h\,f\!\left(t_n + \tfrac h2,\; y_n + \tfrac h2 f(t_n,y_n)\right)`, why: '<strong>Midpoint.</strong> Go half a step, look at the slope there, and use it for the whole step. Half the step gives a quarter of the error.' },
        { maths: tex`y_{n+1} = y_n + \tfrac h6(k_1 + 2k_2 + 2k_3 + k_4)`, why: '<strong>Runge–Kutta.</strong> Mix four slopes from the start, the middle and the end of the step. Half the step gives a sixteenth of the error.' },
      ] },

      { heading: 'Strict version' },
      { text: 'Does a rule and a starting point always lead to exactly one curve? We usually take it for granted, but it is not always true. Look at this harmless rule:' },
      { figure: unsure },
      { text: 'The curve may stay at zero for as long as it likes and then leave. The trouble is that $2\\sqrt y$ is infinitely steep at $y = 0$, so a tiny change in $y$ changes the rule too strongly. The theorem of <strong>Picard and Lindelöf</strong> says when this cannot happen:' },
      { equation: tex`\begin{gathered} |f(t,y_1) - f(t,y_2)| \le K\,|y_1 - y_2|\\ \Rightarrow\; y' = f(t,y),\ y(t_0) = y_0\\ \text{has exactly one solution near } t_0 \end{gathered}`, note: '$f$ must also have no jumps. The condition is called Lipschitz: the rule may change with $y$, but not faster than some fixed number $K$ allows.' },
      { text: 'The idea of the proof is simple. Start with any guess $y_0(t)$ and improve it again and again with $y_{n+1}(t) = y_0 + \\int_{t_0}^{t} f(s, y_n(s))\\,ds$. The condition guarantees that two guesses always move closer together, so they all end in the same curve.' },

      { heading: 'Practice' },
      { check: [
        { question: 'Solve $\\frac{dy}{dt} = 5$ with $y(0) = 2$.', answer: 'Integrate: $y = 5t + 2$.' },
        { question: 'Solve $\\frac{dy}{dx} = 2xy$ with $y(0) = 3$.', answer: 'Separate: $\\int \\frac{dy}{y} = \\int 2x\\,dx$, so $\\ln\\frac y3 = x^2$ and $y = 3e^{x^2}$.' },
        { question: 'Solve $y\' + 2y = 6$ with $y(0) = 0$.', answer: 'Here $k = 2$ and $q = 6$: $y = 3\\,(1 - e^{-2t})$.' },
        { question: 'How long does a tank with $k = 0.1$ per minute need to lose half of its water?', answer: '$e^{-kt} = \\frac12$, so $t = \\frac{\\ln 2}{k} = \\frac{0.693}{0.1} \\approx 6.9$ minutes. It does not matter how full it was.' },
        { question: 'Solve $\\frac{d^2P}{dx^2} = 0$ with $P(0) = 200$ and $P(100) = 150$.', answer: '$P = 200 - 0.5\\,x$, a straight line.' },
      ] },
    ],
  });
}
