{
  const tex = String.raw;
  const land = (x, y) => 0.62 * Math.exp(-((x - 0.2) ** 2) * 1.5 - (y - 0.05) ** 2 * 2.1) + 0.2 * Math.exp(-((x + 0.8) ** 2) * 5 - (y + 0.4) ** 2 * 5);
  const e = 1e-3, gx = (x, y) => (land(x + e, y) - land(x - e, y)) / (2 * e), gy = (x, y) => (land(x, y + e) - land(x, y - e)) / (2 * e);

  // ---------- The steepest way up a hill (3-D) ----------
  const steepest = {
    caption: 'A hill. The two thin arrows show the slope along x and along y. The thick red arrow is made from both. It points the steepest way up.',
    smooth: true,
    turn: { yaw: 0.35, pitch: 0.75 },
    controls: [
      { id: 'x', label: 'Place, x', min: -1, max: 1, step: 0.1, value: -0.4, unit: '' },
      { id: 'y', label: 'Place, y', min: -0.7, max: 0.7, step: 0.1, value: -0.4, unit: '' },
    ],
    draw(ctx, w, h, v, t, c, target, view) {
      const s = space(ctx, view, w / 2, h * 0.55, Math.min(h * 0.52, w * 0.34)), nx = 26, ny = 18;
      const at = (i, j) => { const x = -1.2 + (2.4 * i) / nx, y = -0.85 + (1.7 * j) / ny; return [x, y, land(x, y)]; };
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const points = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], level = points.reduce((q, p) => q + p[2], 0) / 4;
        s.face(points, `hsl(190 46% ${36 + 7 * Math.round(level * 9)}%)`, { edge: 'rgba(0,0,0,.16)', width: 0.7 });
      }
      s.keep([0, 0, 0.8]);
      s.render(c.bg, { surface: true });
      // The arrows lie on the hill, so they are drawn on top of it.
      const { x, y } = v, z = land(x, y), a = gx(x, y), b = gy(x, y), size = Math.hypot(a, b), k = 0.75;
      const p = (dx, dy) => s.at([x + dx, y + dy, z + a * dx + b * dy + 0.01]);
      const from = p(0, 0), draw = (dx, dy, colour, width) => { const q = p(dx, dy); arrow(ctx, from.x, from.y, q.x, q.y, colour, width); return q; };
      if (Math.abs(a) > 0.03) draw(a * k, 0, '#1b1a17', 3);
      if (Math.abs(b) > 0.03) draw(0, b * k, '#1b1a17', 3);
      if (size > 0.03) draw(a * k, b * k, '#c8202f', 7);
      ctx.fillStyle = '#f7c600'; ctx.strokeStyle = '#1b1a17'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(from.x, from.y, 7, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      const A = gx(target.x, target.y), B = gy(target.x, target.y), n = q => (q < 0 ? '−' : '') + Math.abs(q).toFixed(2);
      return `Gradient = (${n(A)}, ${n(B)}). Steepness: ${Math.hypot(A, B).toFixed(2)}`;
    },
  };

  // ---------- Does fluid appear, disappear or just pass? (2-D) ----------
  const kinds = [
    { value: 0, label: 'Spreading out', u: (x, y) => [x, y], words: 'More leaves the square than enters: the divergence is positive.' },
    { value: 1, label: 'Passing through', u: () => [0.55, 0.12], words: 'As much enters as leaves: the divergence is zero.' },
    { value: 2, label: 'Coming together', u: (x, y) => [-x, -y], words: 'More enters the square than leaves: the divergence is negative.' },
  ];
  const step = stopwatch();
  const dots = Array.from({ length: 150 }, (_, i) => ({ x: ((i * 0.7549) % 1) * 2 - 1, y: (i * 0.5698) % 1 - 0.5, age: (i * 0.37) % 1 }));
  const counting = {
    caption: 'Look only at the square, and count what goes in and what comes out.',
    animate: true,
    controls: [{ id: 'kind', label: 'Flow', value: 0, options: kinds }],
    draw(ctx, w, h, v, t, c) {
      const { dt } = step(t), kind = kinds[v.kind], X = x => w / 2 + x * h, Y = y => h / 2 + y * h, wide = w / h / 2;
      ctx.fillStyle = c.second;
      for (const d of dots) {
        const [a, b] = kind.u(d.x, d.y);
        d.x += a * dt * 0.6; d.y += b * dt * 0.6; d.age += dt * 0.35;
        if (d.age > 1 || Math.abs(d.x) > wide || Math.abs(d.y) > 0.52) { d.age = 0; d.x = (((d.x * 7.13 + 0.417 + d.y * 3.7) % 1) * 2) * wide * 0.98; d.y = (((d.y * 5.31 + 0.239 + d.x * 2.9) % 1)) * 0.98 - (d.y > 0 ? 0.49 : 0); d.y = Math.max(-0.5, Math.min(0.5, d.y)); }
        ctx.globalAlpha = Math.min(1, 4 * Math.min(d.age, 1 - d.age));
        ctx.beginPath(); ctx.arc(X(d.x), Y(d.y), 3.5, 0, 2 * Math.PI); ctx.fill();
      }
      ctx.globalAlpha = 1;
      const r = 0.2;
      ctx.strokeStyle = c.ink; ctx.lineWidth = 3;
      ctx.strokeRect(X(-r), Y(-r), 2 * r * h, 2 * r * h);
      for (const [x, y] of [[-r, 0], [r, 0], [0, -r], [0, r]]) {
        const [a, b] = kind.u(x, y), across = x ? a : b, long = (Math.abs(across) < 0.05 ? 0 : across) * h * 0.55;
        if (!long) continue;
        const px = X(x), py = Y(y);
        if (x) arrow(ctx, px - long / 2, py, px + long / 2, py, c.accent, 6); else arrow(ctx, px, py - long / 2, px, py + long / 2, c.accent, 6);
      }
      return kind.words;
    },
  };

  // ---------- A point and the average of the circle around it (3-D) ----------
  const shapes = [{ label: 'Bowl', f: (x, y) => 0.55 * (x * x + y * y) - 0.3 }, { label: 'Saddle', f: (x, y) => 0.55 * (x * x - y * y) }, { label: 'Hill', f: (x, y) => 0.3 - 0.55 * (x * x + y * y) }];
  const around = {
    caption: 'The red point lies on the surface. The white point is the average height of the black circle around it.',
    turn: { yaw: 0.5, pitch: 0.45 },
    controls: [{ id: 'k', label: 'Surface', value: 1, options: shapes.map((q, value) => ({ value, label: q.label })) }, { id: 'r', label: 'Size of the circle', min: 0.2, max: 0.8, step: 0.05, value: 0.6, unit: '' }],
    draw(ctx, w, h, v, t, c, target, view) {
      const { f } = shapes[v.k], s = space(ctx, view, w / 2, h * 0.5, Math.min(h * 0.5, w * 0.34)), n = 20, at = (i, j) => { const x = -1 + (2 * i) / n, y = -1 + (2 * j) / n; return [x, y, f(x, y)]; };
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], z = q.reduce((a, p) => a + p[2], 0) / 4; s.face(q, `hsl(${195 - 110 * (z + 0.6)} 48% 54%)`, { edge: 'rgba(0,0,0,.18)', width: 0.7, alpha: 0.9 }); }
      s.render(c.bg, { surface: true });
      let mean = 0; ctx.strokeStyle = '#1b1a17'; ctx.lineWidth = 4; ctx.beginPath();
      for (let i = 0; i <= 60; i++) { const a = (i * Math.PI) / 30, x = v.r * Math.cos(a), y = v.r * Math.sin(a), z = f(x, y), p = s.at([x, y, z + 0.01]); if (i < 60) mean += z / 60; ctx.lineTo(p.x, p.y); }
      ctx.stroke(); const here = s.at([0, 0, f(0, 0)]), there = s.at([0, 0, mean]);
      if (Math.abs(here.y - there.y) > 12) arrow(ctx, here.x, here.y, there.x, there.y, '#c8202f', 5);
      for (const [p, colour] of [[there, '#fff'], [here, '#c8202f']]) { ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, 2 * Math.PI); ctx.fillStyle = colour; ctx.fill(); ctx.strokeStyle = '#1b1a17'; ctx.lineWidth = 2; ctx.stroke(); }
      return ['∇²P > 0: the surroundings are higher on average', '∇²P = 0: up along one direction, down along the other, and the average is exactly equal', '∇²P < 0: the surroundings are lower on average'][v.k];
    },
  };

  addLesson({
    id: 'gradient',
    group: 'Maths',
    title: 'Gradient',
    needs: ['derivative'],
    blocks: [
      { heading: 'The idea' },
      { text: 'You are standing on a hill in thick fog. You cannot see the top, but you want to get there as fast as possible. What do you do? You feel with your foot which way the ground rises the most, and you go that way. The arrow that points in this direction is called the <strong>gradient</strong>.' },
      { text: 'To find it you do not have to try every direction. Two are enough. Measure the slope along $x$ and the slope along $y$. These are the two <a href="#derivative">partial derivatives</a>. Put them together like two steps of a walk, and the arrow you get points the steepest way up. Its length tells you how steep it is.' },
      { figure: steepest },
      { equation: tex`\nabla P = \left(\frac{\partial P}{\partial x},\ \frac{\partial P}{\partial y},\ \frac{\partial P}{\partial z}\right)`, note: 'The upside-down triangle $\\nabla$ is called “nabla”. So $\\nabla P$ is not a new kind of maths. It is a short way of writing three slopes at once.' },
      { text: 'Fluid wants to go down the pressure hill, not up. So it runs exactly against the gradient. This is why there is a minus sign in <a href="#darcy">Darcy’s law</a>, and why three equations fit into one short line:' },
      { equation: tex`U = -\frac{k}{\mu}\,\nabla P`, note: 'This is true if the rock is the same in every direction and gravity does not matter.' },

      { heading: 'Divergence' },
      { text: 'The same triangle can also be used in another way. Take a small square in a flowing fluid and count: how much goes in, and how much comes out? If more comes out than goes in, the fluid is spreading out from there. This difference is called the <strong>divergence</strong>.' },
      { figure: counting },
      { equation: tex`\nabla \cdot U = \frac{\partial U_x}{\partial x} + \frac{\partial U_y}{\partial y} + \frac{\partial U_z}{\partial z}`, note: 'For each direction: how much more leaves than enters. Then add the three.' },
      { text: 'For a liquid in steady flow the answer must be zero everywhere, except at a well. Nothing can pile up and nothing can appear from nowhere. This is the idea behind <a href="#mass-balance">mass balance</a>.' },

      { heading: 'Both together' },
      { text: 'First take the gradient, then take the divergence of it. What you get is the sum of the three <a href="#derivative">second derivatives</a>. It has its own sign, $\\nabla^2$, and its own name, the <strong>Laplacian</strong>. It does the same job as before, only in all directions: it compares a point with the average of everything around it.' },
      { equation: tex`\nabla^2 P = \frac{\partial^2 P}{\partial x^2} + \frac{\partial^2 P}{\partial y^2} + \frac{\partial^2 P}{\partial z^2}`, note: 'If it is zero, every point sits exactly at the average of its surroundings. See <a href="#many-wells">many wells</a>.' },
      { guess: {
        question: 'Guess first: on a map, lines connect places of equal height. How does the gradient arrow lie compared with these lines?',
        options: ['Along the line', 'Straight across it', 'It can be anything'],
        right: 1,
        explain: 'If you walk along such a line, your height does not change at all. The steepest way is the one that leaves the line most directly, at a right angle.',
      } },

      { figure: around },

      { heading: 'Practice' },
      { check: [
        { question: 'The pressure rises towards the east and does not change towards the north. Which way does the fluid flow?', answer: 'To the west. The gradient points east, and fluid goes the opposite way.' },
        { question: 'What is the gradient at the very top of a hill?', answer: 'Zero. No direction goes up any more.' },
        { question: 'There is a well in the middle of a square, and it takes oil out. Is the divergence inside positive or negative?', answer: 'Negative. Oil comes into the square from all sides and does not go out of it on the other side. It disappears into the well.' },
      ] },
    ],
  });
}
