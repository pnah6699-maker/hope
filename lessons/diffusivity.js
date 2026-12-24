{
  const tex = String.raw;

  // ---------- Ten connected tubes with a tap (3-D) ----------
  const levels = Array(10).fill(1);
  let tubeSeconds = 0, tubeTap = 0;
  const tubes = {
    caption: 'Each tube is a piece of the reservoir and its water level is the pressure there. Thin pipes join the tubes, like the narrow pores in rock. The well is on the left.',
    animate: true,
    turn: { yaw: 0.35, pitch: 0.28 },
    controls: [
      { id: 'tap', label: 'Well', value: 1, options: [{ value: 0, label: 'Fill up again' }, { value: 1, label: 'Open the well' }, { value: 2, label: 'Close the well' }] },
      { id: 'k', label: 'Permeability', value: 6, options: [{ value: 6, label: 'Easy rock' }, { value: 2, label: 'Tight rock' }] },
    ],
    draw(ctx, w, h, v, t, c, target, view) {
      const dt = Math.min(Math.max(t - tubeSeconds, 0), 0.1);
      if (t < tubeSeconds || (v.tap === 0 && tubeTap !== 0)) levels.fill(1);
      tubeSeconds = t;
      tubeTap = v.tap;
      for (let step = 0; step < 10; step++) {
        const flow = levels.slice(1).map((level, i) => v.k * (level - levels[i]) * (dt / 10));
        flow.forEach((f, i) => { levels[i] += f; levels[i + 1] -= f; });
        if (v.tap === 1) levels[0] = Math.max(0.02, levels[0] - 0.32 * (dt / 10));
      }
      const s = space(ctx, view, w * 0.52, h * 0.55, Math.min(h * 0.36, w * 0.155)), tall = 1.7;
      const X = i => (i - 4.5) * 0.53;
      levels.forEach((level, i) => {
        if (i < 9) s.line([X(i) + 0.18, 0, -0.8], [X(i + 1) - 0.18, 0, -0.8], c.soft, 4);
        s.tube(X(i), 0, -0.85, -0.85 + tall, 0.18, { level: -0.85 + tall * level, fill: c.second, edge: c.ink });
      });
      s.line([X(0) - 0.18, 0, -0.8], [X(0) - 0.5, 0, -0.8], c.ink, 6);
      s.keep([X(0) - 0.52, 0, -1.35]);
      const running = v.tap === 1;
      if (running) for (let i = 0; i < 4; i++) s.ball([X(0) - 0.52, 0, -0.85 - 0.45 * ((t * 1.6 + i / 4) % 1)], 0.05, c.second);
      s.line([X(0) - 0.4, 0, -0.85 + tall], [X(9) + 0.4, 0, -0.85 + tall], c.soft, 1.5, [6, 5]);
      ctx.font = ctx.font.replace('16px', w < 500 ? '13px' : '16px');
      s.text('Well', [X(0) - 0.45, 0, -0.8], c.ink, 0, -18);
      s.text('Far end', [X(9), 0, -0.85], c.ink, 0, 24);
      s.render(c.bg);
      if (v.tap === 0) return 'All levels are equal: nothing flows.';
      if (v.tap === 2) return Math.abs(levels[9] - levels[0]) > 0.02 ? 'The well is closed, but the fluid keeps moving until the levels are equal.' : 'The levels are equal again, but lower than before.';
      if (levels[0] < 0.03) return 'The tube at the well is empty, although there is plenty left further away.';
      return levels[9] > 0.985 ? 'The far end does not know yet that the well is open.' : 'Now the whole row is falling together.';
    },
  };

  // ---------- Three ideas joined into one, driven by the derivation (2-D) ----------
  const joining = {
    caption: 'Each box is one lesson. The derivation joins them one by one.',
    smooth: true,
    draw(ctx, w, h, v, t, c) {
      const small = w < 500, bw = w * 0.29, bh = h * 0.42, mid = h * 0.5;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const cards = [
        { x: 0.175, name: 'Darcy’s law', line: 'pressure → flow', on: v.darcy, colour: c.accent },
        { x: 0.5, name: 'Mass balance', line: 'flow → density', on: v.mass, colour: c.second },
        { x: 0.825, name: 'Squeezing', line: 'density → pressure', on: v.squeeze, colour: oilColour },
      ];
      const gone = v.join, plain = ctx.font;
      cards.forEach(card => {
        const x = w * (card.x + (0.5 - card.x) * gone);
        ctx.globalAlpha = (0.22 + 0.78 * card.on) * (1 - gone);
        ctx.fillStyle = c.field;
        ctx.fillRect(x - bw / 2, mid - bh / 2, bw, bh);
        ctx.fillStyle = card.colour;
        ctx.fillRect(x - bw / 2, mid - bh / 2, bw, 7);
        ctx.fillStyle = c.ink;
        ctx.font = 'bold ' + plain.replace('16px', small ? '14px' : '21px');
        ctx.fillText(card.name, x, mid - bh * 0.1);
        ctx.font = plain.replace('16px', small ? '11px' : '17px');
        ctx.fillText(card.line, x, mid + bh * 0.2);
      });
      if (gone > 0.02) {
        const pw = w * (0.3 + 0.36 * gone);
        ctx.globalAlpha = gone;
        ctx.fillStyle = '#f7c600';
        ctx.fillRect(w / 2 - pw / 2, mid - bh * 0.6, pw, bh * 1.2);
        ctx.fillStyle = '#1b1a17';
        ctx.font = 'bold ' + plain.replace('16px', small ? '16px' : '25px');
        ctx.fillText('One equation for pressure', w / 2, mid - bh * 0.13);
        ctx.font = plain.replace('16px', small ? '13px' : '18px');
        ctx.fillText('pressure → pressure', w / 2, mid + bh * 0.22);
      }
      ctx.globalAlpha = 1;
    },
  };

  // ---------- What the second derivative does (2-D) ----------
  const count = 41, curve = Array(count).fill(0.5);
  const shapes = {
    0: f => 0.85 - 0.65 * Math.exp(-(((f - 0.5) / 0.09) ** 2)),
    1: f => 0.2 + 0.6 * Math.exp(-(((f - 0.5) / 0.09) ** 2)),
    2: f => 0.85 - 0.65 * f,
  };
  let curveSeconds = 0, curveShape = -1;
  const bending = {
    caption: 'The line is the pressure along the rock. Each point moves towards the average of its neighbours. Arrows show where it is heading.',
    animate: true,
    controls: [
      { id: 'shape', label: 'Shape', value: 0, options: [{ value: 0, label: 'A dip' }, { value: 1, label: 'A bump' }, { value: 2, label: 'A straight slope' }] },
      { id: 'speed', label: 'Permeability', min: 1, max: 5, step: 1, value: 2, unit: '× the start' },
    ],
    draw(ctx, w, h, v, t, c) {
      const dt = Math.min(Math.max(t - curveSeconds, 0), 0.1);
      if (v.shape !== curveShape || t < curveSeconds) curve.forEach((_, i) => { curve[i] = shapes[v.shape](i / (count - 1)); });
      curveSeconds = t;
      curveShape = v.shape;
      const bend = i => curve[i - 1] - 2 * curve[i] + curve[i + 1];
      for (let step = 0; step < 6; step++) {
        const change = curve.map((_, i) => (i && i < count - 1 ? bend(i) * v.speed * 2.4 * (dt / 6) : 0));
        change.forEach((d, i) => { curve[i] += d; });
      }
      const X = i => w * (0.06 + (0.88 * i) / (count - 1)), Y = p => h * (0.94 - 0.86 * p);
      ctx.fillStyle = c.second;
      ctx.globalAlpha = 0.16;
      ctx.beginPath();
      ctx.moveTo(X(0), Y(0));
      curve.forEach((p, i) => ctx.lineTo(X(i), Y(p)));
      ctx.lineTo(X(count - 1), Y(0));
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.second;
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      curve.forEach((p, i) => ctx.lineTo(X(i), Y(p)));
      ctx.stroke();
      ctx.fillStyle = c.ink;
      ctx.fillRect(X(0) - 1, Y(1), 2, Y(0) - Y(1));
      ctx.fillRect(X(0), Y(0), X(count - 1) - X(0), 2);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('Pressure', X(0) + 8, Y(1) + 6);
      ctx.textAlign = 'right';
      ctx.fillText('x', X(count - 1), Y(0) - 12);
      let most = 0;
      for (let i = 2; i < count - 2; i += 2) {
        const move = bend(i) * h * 3.2;
        most = Math.max(most, Math.abs(bend(i)));
        if (Math.abs(move) > 3) arrow(ctx, X(i), Y(curve[i]), X(i), Y(curve[i]) - move, c.accent, 3);
      }
      if (v.shape === 2) return 'No bend, so no change: the pressure stays as it is, although fluid is flowing.';
      return most > 0.0012 ? (v.shape ? 'At the top of the bump the pressure falls.' : 'At the bottom of the dip the pressure rises.') : 'The line is almost straight now, so it has almost stopped changing.';
    },
  };

  // ---------- The pressure drop spreading out from a well (3-D) ----------
  // Exponential integral: the standard solution for a well in a very large layer.
  function E1(x) {
    if (x > 30) return 0;
    if (x < 1) {
      let sum = -0.5772156649 - Math.log(x), term = 1;
      for (let n = 1; n < 14; n++) { term *= -x / n; sum -= term / n; }
      return sum;
    }
    let f = 0;
    for (let n = 24; n > 0; n--) f = n / (1 + n / (x + f));
    return Math.exp(-x) / (x + f);
  }
  const spread = k => (k * 9.87e-16) / (0.2 * 0.001 * 1.5e-9); // k in mD, porosity 0.2, water-like fluid, c = 0.00015 per bar
  const funnel = {
    caption: 'The sheet shows the pressure in a flat layer of rock, 1 km across, with a well in the middle. The red ring shows about how far the change has reached. Depths are not to scale.',
    animate: true,
    turn: { yaw: 0.4, pitch: 0.42 },
    controls: [{ id: 'k', label: 'Permeability', value: 100, options: [{ value: 10, label: '10 mD' }, { value: 100, label: '100 mD' }, { value: 1000, label: '1000 mD' }] }],
    draw(ctx, w, h, v, t, c, target, view) {
      const days = t ? 0.06 + 3 * ((t % 14) / 12) ** 1.6 : 1, eta = spread(v.k), seconds = days * 86400;
      const s = space(ctx, view, w / 2, h * 0.36, Math.min(h * 0.72, w * 0.44) / 500), rings = [6, 14, 26, 42, 64, 92, 128, 172, 226, 290, 365, 500];
      const drop = r => Math.min(215, 27 * E1((r * r) / (4 * eta * seconds)));
      const turnCount = 28, point = (r, a, z) => [r * Math.cos((a * 2 * Math.PI) / turnCount), r * Math.sin((a * 2 * Math.PI) / turnCount), z];
      const z = rings.map(r => -drop(r));
      const reach = Math.sqrt(4 * eta * seconds);
      for (let i = 0; i < rings.length - 1; i++) {
        const f = (reach - rings[i]) / (rings[i + 1] - rings[i]);
        for (let a = 0; a < turnCount; a++) {
          const deep = Math.min(1, -(z[i] + z[i + 1]) / 2 / 150);
          s.face([point(rings[i], a, z[i]), point(rings[i + 1], a, z[i + 1]), point(rings[i + 1], a + 1, z[i + 1]), point(rings[i], a + 1, z[i])],
            c.second, { shade: 0.6 * deep, edge: c.bg, width: 0.7,
              // The red ring is drawn on the pieces of the sheet that it crosses.
              mark: f >= 0 && f < 1 ? { colour: c.accent, width: 3, points: [a, a + 1].map(k => point(reach, k, z[i] + f * (z[i + 1] - z[i]))) } : null });
        }
      }
      s.line([0, 0, z[0] * 0.5], [0, 0, 170], c.ink, 5);
      ctx.font = ctx.font.replace('16px', w < 500 ? '13px' : '16px');
      s.keep([0, 0, 170]);
      s.text('Well', [0, 0, 170], c.ink, 0, -12);
      s.render(c.bg, { surface: true });
      const time = days < 1 ? `${Math.round(days * 24)} hour${Math.round(days * 24) === 1 ? '' : 's'}` : `${days.toFixed(1)} days`;
      return reach < 500 ? `After ${time}: the change has spread about ${Math.round(reach / 10) * 10} m` : `After ${time}: the change has spread past the edge of the picture`;
    },
  };

  addLesson({
    id: 'diffusivity',
    group: 'Porous media',
    title: 'Diffusivity equation',
    needs: ['partial', 'curvature', 'diff-equation'],
    blocks: [
      { heading: 'The idea' },
      { text: 'Pull the plug out of a bathtub and the water level goes down everywhere at the same time. Now imagine that the bathtub is filled with fine sand. Near the plug the water disappears quickly, but at the other end nothing happens for a long time. A reservoir is like the tub with sand. A place that is far from the well may not notice for days, months or even years that the well has been opened.' },
      { text: 'You can see this with ten tubes that are joined by very thin pipes. Each tube stands for one part of the reservoir, and the water level shows the pressure there. Open the well and watch which tubes react first. Then close it and see what happens.' },
      { figure: tubes },
      { text: 'In the beginning, only the tubes near the well go down. The others do not know yet that anything has happened. Engineers call this time <strong>transient</strong>, which means “still changing”. Later the news reaches the last tube, and from then on all the levels go down together. This is called <strong>semi-steady state</strong>.' },

      { heading: 'Equation' },
      { text: 'Now comes the best part: you already know everything you need for the equation. You have learned three things, and they fit together like a circle. A difference in pressure makes fluid move. Moving fluid changes the density. And a change in density is a change in pressure. We only have to put the three into each other.' },
      { build: {
        figure: joining,
        steps: [
          { maths: tex`U = -\frac{k}{\mu}\frac{\partial P}{\partial x}`, why: '<a href="#darcy">Darcy’s law</a>: a pressure slope makes the fluid move.', set: { darcy: 1, mass: 0, squeeze: 0, join: 0 } },
          { maths: tex`\frac{\partial(\rho U)}{\partial x} = -\phi\frac{\partial \rho}{\partial t}`, why: '<a href="#mass-balance">Mass balance</a>: if more leaves than enters, the density falls.', set: { darcy: 1, mass: 1, squeeze: 0, join: 0 } },
          { maths: tex`\frac{\partial}{\partial x}\left(\rho\frac{k}{\mu}\frac{\partial P}{\partial x}\right) = \phi\frac{\partial \rho}{\partial t}`, why: 'Put Darcy’s $U$ into the mass balance. The two minus signs cancel.', set: { darcy: 1, mass: 1, squeeze: 0, join: 0 } },
          { maths: tex`\frac{\partial}{\partial x}\left(\rho\frac{k}{\mu}\frac{\partial P}{\partial x}\right) = \phi\, c\,\rho\,\frac{\partial P}{\partial t}`, why: '<a href="#compressibility">Compressibility</a> lets us swap the density change for a pressure change. Now pressure is the only thing we are looking for.', set: { darcy: 1, mass: 1, squeeze: 1, join: 0 } },
          { maths: tex`\frac{\partial^2 P}{\partial x^2} = \frac{\phi\mu c}{k}\,\frac{\partial P}{\partial t}`, why: 'For a liquid, $k$, $\\mu$ and $c$ are nearly constant and $\\rho$ hardly changes along the rock, so $\\rho$ cancels. This is the <strong>diffusivity equation</strong>.', set: { darcy: 1, mass: 1, squeeze: 1, join: 1 } },
        ],
      } },

      { heading: 'What it says' },
      { text: 'Do not let the symbols scare you. The left side, $\\partial^2 P/\\partial x^2$, only asks: is the pressure line <strong>bent</strong> here, and how much? (The lesson on the <a href="#curvature">second derivative</a> explains it slowly.) The right side asks: how fast is the pressure changing? So the whole equation says: <strong>where the line is bent, the pressure is changing. Where the line is straight, it stays as it is.</strong>' },
      { figure: bending },
      { text: 'Look at a dip in the pressure. Fluid runs into it from both sides, so it fills up. At the top of a bump, fluid runs away to both sides, so it sinks. On a straight slope something more interesting happens: fluid is moving, but every place receives exactly as much as it gives away. Nothing changes there. This is steady state, and then <a href="#darcy">Darcy’s law</a> is all you need.' },

      { heading: 'How fast it spreads' },
      { equation: tex`\eta = \frac{k}{\phi\mu c}`, note: 'This group of numbers is the diffusivity. A large value means that pressure changes travel quickly.' },
      { guess: {
        question: 'Guess first: which rock carries a pressure change fastest?',
        options: ['One with high permeability', 'One with high porosity', 'One full of thick oil'],
        right: 0,
        explain: 'A larger $k$ makes $\\eta$ larger. More porosity means more fluid must move first, and a thick fluid moves slowly. Both make $\\eta$ smaller.',
      } },
      { text: 'Around a real well, fluid arrives from every side and not only from left and right. The idea stays the same, but we use rings of rock around the well and no longer flat slices. The picture shows how the pressure sinks like a funnel, and how the funnel slowly grows.' },
      { figure: funnel },
      { text: 'There is a handy rule for how far the change has travelled: after a time $t$, it has reached about $\\sqrt{4\\eta t}$. The square root has a big effect. To get twice as far, you have to wait four times as long. To get ten times as far, a hundred times as long. That is why the far edge of a reservoir can stay asleep for so long.' },

      { heading: 'Practice' },
      { check: [
        { question: 'Which three ideas do you need to build the diffusivity equation?', answer: 'Darcy’s law, the mass balance, and compressibility.' },
        { question: 'The pressure along a rock is a perfectly straight slope. Is fluid flowing? Does the pressure change with time?', answer: 'Fluid is flowing, because there is a slope. The pressure does not change, because the line does not bend.' },
        { question: 'A pressure change takes 1 day to travel 200 m. About how long does it take to travel 400 m?', answer: 'About 4 days. Twice the distance takes four times as long.' },
      ] },
    ],
  });
}
