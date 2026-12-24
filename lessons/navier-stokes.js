{
  const tex = String.raw;

  // ---------- Forces on a small cube of fluid, driven by the derivation (3-D) ----------
  const forces = {
    caption: 'A very small cube of fluid and the forces on it.',
    smooth: true,
    turn: { yaw: 0.45, pitch: 0.28 },
    draw(ctx, w, h, v, t, c, target, view) {
      ctx.font = ctx.font.replace('16px', w < 500 ? '13px' : '17px');
      const s = space(ctx, view, w / 2, h * 0.47, Math.min(h * 0.5, w * 0.2)), r = 0.42;
      s.box([-r, -r, -r], [r, r, r], c.second, { alpha: 0.28, edge: c.ink });
      if (v.pressure > 0.02) {
        for (const [y, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
          s.arrow([-r - 0.05 - 0.75 * v.pressure, y, z], [-r - 0.05, y, z], c.accent, 4.5);
          s.arrow([r + 0.05 + 0.35 * v.pressure, y, z], [r + 0.05, y, z], c.accent, 4.5);
        }
        if (target.pressure) s.text('pressure', [-r - 0.6, 0, 0.32], c.accent, 0, -16);
      }
      if (v.gravity > 0.02) {
        s.arrow([0, 0, -r - 0.03], [0, 0, -r - 0.03 - 0.5 * v.gravity], c.ink, 7);
        if (target.gravity) s.text('weight', [0, 0, -r - 0.38], c.ink, 14, 0, 'left');
      }
      if (v.friction > 0.02) {
        for (const x of [-0.2, 0.2]) {
          s.arrow([x + 0.17 * v.friction, 0, r + 0.05], [x - 0.17 * v.friction, 0, r + 0.05], c.second, 5);
          s.arrow([x + 0.17 * v.friction, 0, -r - 0.05], [x - 0.17 * v.friction, 0, -r - 0.05], c.second, 5);
        }
        if (target.friction) s.text('friction', [0, 0, r + 0.05], c.second, 0, -16);
      }
      if (v.motion > 0.02) {
        s.arrow([r + 0.62, 0, 0], [r + 0.62 + 0.75 * v.motion, 0, 0], '#d9a800', 9);
        if (target.motion) s.text('speeds up', [r + 1, 0, 0], c.ink, 0, -20);
      }
      s.keep([-r - 0.95, 0, 0], [r + 1.4, 0, 0], [0, 0, 0.75], [0, 0, -1.05]);
      s.render(c.bg);
    },
  };

  // ---------- Flow between two walls, starting from rest (2-D) ----------
  const count = 31, speeds = Array(count).fill(0);
  const step = stopwatch();
  let lastMu = 0;
  const starting = {
    caption: 'Fluid between two walls. At the start it is still, and then a steady push begins.',
    animate: true,
    controls: [
      { id: 'mu', label: 'Fluid', value: 1, options: [{ value: 1, label: 'Thin fluid' }, { value: 4, label: 'Thick fluid' }] },
      { id: 'on', label: 'Push', value: 1, options: [{ value: 1, label: 'Push on' }, { value: 0, label: 'Push off' }] },
    ],
    draw(ctx, w, h, v, t, c) {
      const { dt, again } = step(t);
      if (again || v.mu !== lastMu) speeds.fill(0);
      lastMu = v.mu;
      // rate of change = push + friction from the two neighbours (the equation of this lesson, in one direction)
      const nu = 0.045 * v.mu, dy = 1 / (count - 1), steps = 40;
      let friction = 0;
      for (let k = 0; k < steps; k++) {
        const change = speeds.map((u, i) => (i && i < count - 1 ? 0.36 * v.on + (nu * (speeds[i - 1] - 2 * u + speeds[i + 1])) / dy ** 2 : 0));
        change.forEach((a, i) => { speeds[i] += (a * dt) / steps; });
      }
      const top = h * 0.08, bottom = h * 0.92, left = w * 0.16, Y = i => top + (i / (count - 1)) * (bottom - top);
      ctx.fillStyle = c.second;
      ctx.globalAlpha = 0.15;
      ctx.fillRect(0, top, w, bottom - top);
      ctx.globalAlpha = 1;
      ctx.fillStyle = c.ink;
      ctx.fillRect(0, top - 5, w, 5);
      ctx.fillRect(0, bottom, w, 5);
      const X = u => left + u * w * 0.72;
      for (let i = 2; i < count - 1; i += 2) if (speeds[i] > 0.004) arrow(ctx, left, Y(i), X(speeds[i]), Y(i), c.second, 3);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 4;
      ctx.beginPath(); speeds.forEach((u, i) => ctx.lineTo(X(u), Y(i))); ctx.stroke();
      if (v.on) for (const f of [0.25, 0.5, 0.75]) arrow(ctx, w * 0.02, top + f * (bottom - top), w * 0.11, top + f * (bottom - top), c.ink, 5);
      const final = (0.36 * v.on) / (8 * nu), middle = speeds[(count - 1) / 2];
      friction = final ? middle / final : 0;
      if (!v.on) return middle > 0.01 ? 'No push: friction slows the fluid down.' : 'The fluid is at rest.';
      return friction < 0.9 ? 'The push is still stronger than the friction, so the fluid speeds up.' : 'Now friction balances the push. The speed no longer changes.';
    },
  };

  // ---------- How large must a sample of rock be? (2-D) ----------
  const grains = [];
  {
    let seed = 11;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let tries = 0; tries < 9000 && grains.length < 420; tries++) {
      const g = { x: random() * 1.8, y: random(), r: 0.012 + random() * 0.022 };
      if (grains.every(o => Math.hypot(o.x - g.x, o.y - g.y) > o.r + g.r)) grains.push(g);
    }
  }
  const cx = 0.9, cy = 0.5;
  const measured = size => { // share of open space in a square window, counted on a fine grid
    const n = 90;
    let open = 0;
    const near = grains.filter(g => Math.abs(g.x - cx) < size / 2 + g.r && Math.abs(g.y - cy) < size / 2 + g.r);
    for (let i = 0; i < n * n; i++) {
      const x = cx + (((i % n) + 0.5) / n - 0.5) * size, y = cy + ((Math.floor(i / n) + 0.5) / n - 0.5) * size;
      if (!near.some(g => (g.x - x) ** 2 + (g.y - y) ** 2 < g.r ** 2)) open++;
    }
    return open / (n * n);
  };
  const history = Array.from({ length: 48 }, (_, i) => ({ size: 0.02 + i * 0.02, open: measured(0.02 + i * 0.02) }));
  const sample = {
    caption: 'The red square is the sample. The graph shows the open space measured in samples of every size.',
    controls: [{ id: 'size', label: 'Size of the sample', min: 0, max: 47, step: 1, value: 1 }],
    draw(ctx, w, h, v, t, c) {
      const small = w < 500, high = h * 0.9, scale = high, wide = Math.min(w * 0.52, high * 1.8), left = w * 0.02, top = h * 0.05;
      const X = x => left + (x - cx) * scale + wide / 2, Y = y => top + y * scale;
      ctx.save();
      ctx.beginPath(); ctx.rect(left, top, wide, high); ctx.clip();
      ctx.fillStyle = c.second;
      ctx.globalAlpha = 0.3;
      ctx.fillRect(left, top, wide, high);
      ctx.globalAlpha = 1;
      ctx.fillStyle = rockColour;
      for (const g of grains) { ctx.beginPath(); ctx.arc(X(g.x), Y(g.y), g.r * scale, 0, 2 * Math.PI); ctx.fill(); }
      const now = history[v.size], half = (now.size * scale) / 2;
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 4;
      ctx.strokeRect(X(cx) - half, Y(cy) - half, 2 * half, 2 * half);
      ctx.restore();
      const gl = left + wide + w * (small ? 0.1 : 0.08), gr = w * 0.97, base = h * 0.84, roof = h * 0.16;
      const GX = s => gl + (s / 0.98) * (gr - gl), GY = p => base - p * (base - roof);
      ctx.fillStyle = c.ink;
      ctx.fillRect(gl, roof, 2, base - roof);
      ctx.fillRect(gl, base, gr - gl, 2);
      ctx.font = ctx.font.replace('16px', small ? '12px' : '15px');
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillText('sample size', (gl + gr) / 2, base + 16);
      ctx.textAlign = 'left';
      ctx.fillText('open space', gl, roof - 14);
      ctx.textAlign = 'right';
      ctx.fillText('100%', gl - 5, GY(1));
      ctx.fillText('0%', gl - 5, GY(0));
      ctx.strokeStyle = c.line;
      ctx.lineWidth = 3;
      ctx.beginPath(); history.forEach(p => ctx.lineTo(GX(p.size), GY(p.open))); ctx.stroke();
      ctx.strokeStyle = c.second;
      ctx.beginPath(); history.slice(0, v.size + 1).forEach(p => ctx.lineTo(GX(p.size), GY(p.open))); ctx.stroke();
      ctx.fillStyle = c.accent;
      ctx.beginPath(); ctx.arc(GX(now.size), GY(now.open), 6, 0, 2 * Math.PI); ctx.fill();
      return `Open space in this sample: ${Math.round(100 * now.open)}%`;
    },
  };

  // ---------- How big is each part of the equation? (2-D) ----------
  const sizes = {
    caption: 'The size of the two sides of the equation for water in pores 0.1 mm wide. Every line is ten times more than the one below it.',
    smooth: true,
    controls: [{ id: 'p', label: 'Speed of the water', min: -6, max: 0, step: 0.5, value: -5, unit: '(power of 10, m/s)' }],
    draw(ctx, w, h, v, t, c, target) {
      const d = 1e-4, inertia = p => (1000 * 10 ** (2 * p)) / d, friction = p => (0.001 * 10 ** p) / d ** 2, small = w < 500, left = w * 0.2, right = w * 0.94, base = h * 0.86, top = h * 0.08, Y = q => base - ((Math.log10(q) + 5) / 13) * (base - top);
      ctx.font = ctx.font.replace('16px', small ? '12px' : '15px'); ctx.textBaseline = 'middle';
      for (let k = -5; k <= 8; k++) { ctx.fillStyle = c.line; ctx.fillRect(left, Y(10 ** k), right - left, 1); }
      [['speeding up, ρU²/d', inertia(v.p), '#d9a300', 0.4], ['friction, μU/d²', friction(v.p), c.second, 0.75]].forEach(([name, q, colour, at]) => { const x = w * at; ctx.fillStyle = colour; ctx.fillRect(x - w * 0.08, Y(q), w * 0.16, base - Y(q)); ctx.fillStyle = c.ink; ctx.textAlign = 'center'; ctx.fillText(name, x, base + 16); });
      ctx.fillStyle = c.ink; ctx.fillRect(left, base, right - left, 2); ctx.textAlign = 'right'; ctx.fillText('N per m³', left - 8, top + 4);
      const re = inertia(target.p) / friction(target.p);
      return re < 0.999 ? `Friction is ${Math.round(1 / re).toLocaleString('en')} times bigger. Re = ${+re.toPrecision(1)}` : re < 1.01 ? 'Both are equal: Re = 1. From here on Darcy’s law gets worse.' : `Speeding up is ${Math.round(re)} times bigger. Darcy’s law no longer works.`;
    },
  };

  addLesson({
    id: 'navier-stokes',
    group: 'Advanced',
    title: 'Navier–Stokes',
    needs: ['derivative', 'gradient'],
    blocks: [
      { heading: 'The idea' },
      { text: 'If you push a shopping trolley, it speeds up. If you push harder, it speeds up more. If it is full and heavy, it speeds up less. This is Newton’s law: mass times acceleration equals all the forces added together. It is true for trolleys, footballs and planets, and it is also true for a tiny cube of water. If we write it down for that cube, we get the most important equation about fluids. It looks big, but you already know each of its parts.' },
      { build: {
        figure: forces,
        steps: [
          { maths: tex`\rho\,\frac{DU}{Dt} = \text{forces}`, why: 'We look at one cubic metre, so its mass is $\\rho$. $DU/Dt$ is how fast the cube speeds up as you travel along with it.', set: { motion: 1, pressure: 0, gravity: 0, friction: 0 } },
          { maths: tex`-\nabla P`, why: '<strong>Pressure.</strong> If it is higher behind the cube than in front, the cube is pushed forward. $\\nabla P$ (“grad P”) is just the slope of the pressure in all three directions.', set: { motion: 0, pressure: 1, gravity: 0, friction: 0 } },
          { maths: tex`\rho\, g`, why: '<strong>Weight.</strong> Gravity pulls the cube down.', set: { motion: 0, pressure: 1, gravity: 1, friction: 0 } },
          { maths: tex`\mu\nabla^2 U`, why: '<strong>Friction.</strong> The neighbours drag on the cube. $\\nabla^2 U$ compares the cube’s velocity with the average of its neighbours: if they are slower, they hold it back.', set: { motion: 0, pressure: 1, gravity: 1, friction: 1 } },
          { maths: tex`\rho\,\frac{DU}{Dt} = -\nabla P + \rho g + \mu\nabla^2 U`, why: 'Put them together. This is the <strong>Navier–Stokes equation</strong> for a fluid like water, whose density and viscosity stay the same.', set: { motion: 1, pressure: 1, gravity: 1, friction: 1 } },
        ],
      } },
      { text: 'This one equation is behind the weather, the blood in your body, the air around an aeroplane and the water in a river. In most of these cases nobody can solve it with pen and paper, and large computers have to help. We are lucky, because we only need two simple cases.' },

      { heading: 'Starting to flow' },
      { text: 'The first case is fluid between two walls. Turn on the push and watch what happens. In the beginning nothing holds the fluid back, so it speeds up. But the faster it goes, the more it rubs against the walls. After a while the rubbing is just as strong as the push.' },
      { figure: starting },
      { text: 'From that moment the fluid does not get any faster. Nothing is speeding up, so the left side of the equation is zero, and what remains is very short: <strong>the push equals the friction</strong>. The curved shape you see is the same one we found in <a href="#pipe-flow">pipe flow</a>. The thick fluid settles down sooner, but it ends up slower.' },

      { heading: 'In rock' },
      { text: 'The second case is our rock. Here the fluid creeps, and its <a href="#reynolds">Reynolds number</a> is tiny. That means that the effort of speeding up the fluid is nothing compared with the friction. So we can throw away the whole left side. What is left is a balance between the push, the weight and the friction.' },
      { steps: [
        { maths: tex`0 = -\nabla P + \rho g + \mu\nabla^2 U`, why: 'Creeping flow: the forces always balance. This is called the Stokes equation.' },
        { maths: tex`\mu\nabla^2 U \;\rightarrow\; -\frac{\mu}{k}\,U`, why: 'We cannot follow the flow around every grain. But on average, the drag of all the walls grows in step with the velocity. We put everything about the shape of the pores into one number, $k$.' },
        { maths: tex`0 = -\nabla P + \rho g - \frac{\mu}{k}\,U`, why: 'The same balance, averaged over many pores.' },
        { maths: tex`U = -\frac{k}{\mu}\left(\nabla P - \rho g\right)`, why: 'Solve for $U$. This is <a href="#darcy">Darcy’s law</a> in three directions, with gravity included. Here $g$ points down.' },
      ] },
      { text: 'So <a href="#darcy">Darcy’s law</a> is not a separate rule of nature. It is Newton’s law for something very slow, moving through something very small.' },

      { figure: sizes },

      { heading: 'What average means' },
      { text: 'One word above deserves a closer look: “average”. If you look at a piece of rock smaller than a grain, you will see either only stone or only empty space. That tells you nothing useful. Make the piece bigger and the number starts to settle down, because more and more grains are inside.' },
      { figure: sample },
      { text: 'Once the piece contains many grains, its porosity hardly changes any more, even if you make it bigger still. Only from this size on does it make sense to speak of “the porosity” or “the permeability” of a rock. So when we write $dx$ for a thin slice of rock, we do not mean thinner than a grain. We mean thin compared with the whole reservoir, but still thick enough to hold very many grains.' },
      { guess: {
        question: 'Guess first: which part of Navier–Stokes do we throw away to get Darcy’s law?',
        options: ['The friction', 'The pressure', 'The acceleration'],
        right: 2,
        explain: 'The fluid creeps so slowly that speeding up costs almost nothing compared with the friction.',
      } },

      { heading: 'Practice' },
      { check: [
        { question: 'Which law of physics is the Navier–Stokes equation?', answer: 'Newton’s second law, force = mass × acceleration, written for a small piece of fluid.' },
        { question: 'A fluid is at rest. What is left of the equation?', answer: 'Only $0 = -\\nabla P + \\rho g$. That is the <a href="#depth">pressure and depth</a> equation.' },
        { question: 'Why does Darcy’s law fail when the flow gets too fast?', answer: 'Then the acceleration around the grains is no longer small, and we were not allowed to drop it.' },
      ] },
    ],
  });
}
