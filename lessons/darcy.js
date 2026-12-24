{
  const tex = String.raw;
  const times = (n, letter) => (n === 1 ? '' : n === 0.5 ? '½' : n) + letter;

  // ---------- Darcy's experiment, driven by the derivation (3-D) ----------
  const beads = Array.from({ length: 70 }, (_, i) => ({ x: (i * 0.8192) % 1, y: ((i * 0.671) % 1) - 0.5, z: ((i * 0.5497) % 1) - 0.5 }));
  let coreSeconds = 0;
  const experiment = {
    caption: 'A block of sand with fluid flowing through it. The height of the liquid in the two tubes shows the pressure at each end.',
    animate: true,
    smooth: true,
    turn: { yaw: 0.35, pitch: 0.28 },
    draw(ctx, w, h, v, t, c, target, view) {
      const dt = Math.min(Math.max(t - coreSeconds, 0), 0.1);
      coreSeconds = t;
      ctx.font = 'italic ' + ctx.font.replace('16px', w < 500 ? '16px' : '20px');
      const s = space(ctx, view, w / 2, h * 0.66, Math.min(h * 0.27, w * 0.15));
      const half = 1.05 * v.len, side = 0.42 * Math.sqrt(v.area), top = side;
      const q = (v.dp * v.area) / (v.len * v.mu), speed = 0.45 * (q / v.area);
      s.box([-half, -side, -side], [half, side, side], rockColour, { alpha: 0.45, edge: c.ink });
      const reach = half + 0.55, thick = Math.min(1, v.mu - 1); // thicker fluid is drawn darker
      for (const b of beads) {
        b.x += (speed * dt) / (2 * reach);
        if (b.x > 1) b.x -= 1;
        s.ball([(2 * b.x - 1) * reach, b.y * 1.7 * side, b.z * 1.7 * side], 0.05, thick > 0.5 ? '#8a5a1c' : c.second);
      }
      const low = 0.35, high = low + 0.62 * v.dp;
      for (const [x, level] of [[-half + 0.12, high], [half - 0.12, low]]) {
        s.tube(x, 0, top, top + 1.85, 0.1, { level: top + level, fill: c.second, edge: c.ink });
      }
      s.line([-half + 0.12, 0, top + high], [half + 0.35, 0, top + high], c.soft, 1.5, [5, 5]);
      s.line([half - 0.12, 0, top + low], [half + 0.35, 0, top + low], c.soft, 1.5, [5, 5]);
      s.text(times(target.dp, 'ΔP'), [half + 0.35, 0, top + (high + low) / 2], c.ink, 8, 0, 'left');
      s.arrow([half + 0.15, 0, 0], [half + 0.35 + 0.55 * q, 0, 0], c.accent, 4 + 3 * q);
      s.keep([half + 0.75 + 0.55 * q, 0, 0]);
      const flow = (target.dp * target.area) / (target.len * target.mu);
      s.text(times(flow, 'q'), [half + 0.35 + 0.55 * q, 0, 0], c.accent, 16, 0, 'left');
      s.text(times(target.len, 'L'), [0, side * s.front.y, -side], c.ink, 0, 16);
      s.text(times(target.area, 'A'), [-half, 0, 0], c.ink, -16, 0, 'right');
      s.text(times(target.mu, 'μ'), [0, 0, 0], c.ink);
      s.render(c.bg);
    },
  };

  // ---------- Fluid finding its way between grains (2-D) ----------
  const walkers = Array.from({ length: 160 }, (_, i) => ({ x: (i * 0.7549) % 1, lane: i, off: ((i * 0.5698) % 1) - 0.5 }));
  let poreSeconds = 0;
  const pores = {
    caption: 'A very small piece of rock. The push on the fluid is the same every time.',
    animate: true,
    controls: [
      { id: 'grain', label: 'Grain size', value: 1, options: [{ value: 0.5, label: 'Small grains' }, { value: 1, label: 'Medium grains' }, { value: 2, label: 'Big grains' }] },
      { id: 'mu', label: 'Fluid', value: 1, options: [{ value: 1, label: 'Thin fluid' }, { value: 4, label: 'Thick fluid' }] },
    ],
    draw(ctx, w, h, v, t, c) {
      const dt = Math.min(Math.max(t - poreSeconds, 0), 0.1);
      poreSeconds = t;
      const r = h * 0.075 * v.grain, across = 1.9 * r, down = 2.9 * r;
      const speed = (h * 0.09 * v.grain ** 2) / v.mu;
      // The path runs through the middle of the gap in each column, then to the next gap half a row up or down.
      const cols = Math.ceil(w / across) + 1, rows = Math.ceil(h / down) + 4;
      ctx.fillStyle = v.mu > 1 ? '#8a5a1c' : c.second;
      for (const p of walkers) {
        p.x = (p.x + (speed * dt) / w) % 1;
        const place = (p.x * w) / across, col = Math.floor(place), f = place - col;
        const up = i => (((p.lane * 7 + i * i * 3 + i) >> 1) % 2 ? 1 : -1);
        let level = 2 * (p.lane % rows) - 3; // odd levels are gaps in even columns
        for (let i = 0; i < col; i++) level += up(i);
        const y = (level + up(col) * (1 - Math.cos(Math.PI * f)) / 2) * (down / 2);
        ctx.beginPath();
        ctx.arc(p.x * w, y + p.off * r * 0.18, Math.max(1.6, Math.min(4, r * 0.13)), 0, 2 * Math.PI);
        ctx.fill();
      }
      for (let i = 0; i < cols; i++) {
        for (let j = -1; j <= h / down + 1; j++) {
          const x = i * across, y = j * down + (i % 2 ? down / 2 : 0);
          ctx.beginPath();
          ctx.arc(x, y, r, 0, 2 * Math.PI);
          ctx.fillStyle = rockColour;
          ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,.25)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      const flow = v.grain ** 2 / v.mu;
      const words = flow === 1 ? 'the starting flow' : flow > 1 ? `${flow} times the starting flow` : `1/${1 / flow} of the starting flow`;
      return `Flow: ${words}`;
    },
  };

  // ---------- The slope of the pressure, and the minus sign (2-D) ----------
  const slope = {
    caption: 'The line is the pressure along a piece of rock 100 m long. The left end stays at 200 bar.',
    smooth: true,
    controls: [{ id: 'right', label: 'Pressure at the right end', min: 100, max: 300, step: 10, value: 120, unit: 'bar' }],
    draw(ctx, w, h, v, t, c, target) {
      const small = w < 500, left = w * (small ? 0.2 : 0.14), right = w * 0.93, base = h * 0.66, top = h * 0.08;
      const X = f => left + f * (right - left), Y = p => base - ((p - 60) / 260) * (base - top);
      const P = f => 200 + (v.right - 200) * f;
      ctx.font = ctx.font.replace('16px', small ? '13px' : '16px');
      ctx.textBaseline = 'middle';
      ctx.beginPath();
      ctx.moveTo(X(0), base); ctx.lineTo(X(0), Y(P(0))); ctx.lineTo(X(1), Y(P(1))); ctx.lineTo(X(1), base);
      ctx.fillStyle = c.second;
      ctx.globalAlpha = 0.2;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.moveTo(X(0), Y(P(0))); ctx.lineTo(X(1), Y(P(1)));
      ctx.strokeStyle = c.second;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.fillStyle = c.ink;
      ctx.fillRect(X(0) - 1, top, 2, base - top);
      ctx.textAlign = 'right';
      for (const p of [100, 200, 300]) ctx.fillText(p + ' bar', X(0) - 8, Y(p));

      // A thin slice dx and the change dP across it.
      const f1 = 0.44, f2 = 0.62, y1 = Y(P(f1)), y2 = Y(P(f2));
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(X(f1), y1); ctx.lineTo(X(f2), y1); ctx.lineTo(X(f2), y2);
      ctx.moveTo(X(f1), y1); ctx.lineTo(X(f1), base); ctx.moveTo(X(f2), Math.max(y1, y2)); ctx.lineTo(X(f2), base);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = 'italic ' + ctx.font.replace(/\d+px/, small ? '15px' : '19px');
      ctx.textAlign = 'center';
      ctx.fillText('dx', X((f1 + f2) / 2), y1 + (v.right > 200 ? 14 : -14));
      ctx.textAlign = 'left';
      if (Math.abs(y2 - y1) > 8) ctx.fillText('dP', X(f2) + 7, (y1 + y2) / 2 + (v.right > 200 ? 8 : -8));

      ctx.fillStyle = rockColour;
      ctx.fillRect(X(0), base, right - left, h * 0.24);
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(X(0), base, right - left, h * 0.24);
      const long = ((200 - v.right) / 100) * (right - left) * 0.3, my = base + h * 0.12, mx = X(0.5);
      if (Math.abs(long) > 3) arrow(ctx, mx - long / 2, my, mx + long / 2, my, '#a3121f', 7);
      const rate = (target.right - 200) / 100;
      if (!rate) return 'Slope 0: there is no push, so nothing flows.';
      return rate < 0
        ? `Slope ${rate.toFixed(1).replace('-', '−')} bar per metre. Minus a negative is positive: U points right.`
        : `Slope +${rate.toFixed(1)} bar per metre. The minus sign flips it: U points left.`;
    },
  };

  // ---------- Flow in three directions (3-D) ----------
  const directions = {
    caption: 'Thin arrows are the three parts of the velocity. The thick arrow is where the fluid really goes.',
    smooth: true,
    turn: { yaw: -0.65, pitch: 0.4 },
    controls: [
      { id: 'x', label: 'Push along x', min: 0, max: 10, step: 1, value: 8 },
      { id: 'y', label: 'Push along y', min: 0, max: 10, step: 1, value: 5 },
      { id: 'z', label: 'Push along z', min: 0, max: 10, step: 1, value: 8 },
      { id: 'kz', label: 'Rock', value: 1, options: [{ value: 1, label: 'Same in every direction' }, { value: 0.1, label: 'Layered rock' }] },
    ],
    draw(ctx, w, h, v, t, c, target, view) {
      ctx.font = 'italic ' + ctx.font.replace('16px', w < 500 ? '16px' : '20px');
      const s = space(ctx, view, w * 0.46, h * 0.6, h * 0.36), r = 0.5, unit = 0.115;
      s.box([-r, -r, -r], [r, r, r], rockColour, { alpha: 0.25, edge: c.ink });
      const lines = 1 - (v.kz - 0.1) / 0.9; // the bedding shows up in the layered rock
      if (lines > 0.05) {
        for (let k = 1; k < 7; k++) {
          const z = -r + k / 7;
          s.face([[-r, -r, z], [r, -r, z], [r, r, z], [-r, r, z]], '#6b5a3a', { alpha: 0.12 * lines, edge: '#6b5a3a', width: 1 });
        }
      }
      const u = [v.x * unit, v.y * unit, v.z * unit * v.kz], names = ['Ux', 'Uy', 'Uz'];
      u.forEach((length, i) => {
        const tip = [0, 0, 0];
        tip[i] = length;
        if (length > 0.03) {
          s.arrow([0, 0, 0], tip, c.ink, 3);
          s.text(names[i], tip, c.ink, i === 2 ? -20 : 16, i === 1 ? -8 : 10);
        }
      });
      if (Math.hypot(...u) > 0.03) {
        s.arrow([0, 0, 0], u, c.accent, 7);
        const [ux, uy, uz] = u; // dashed lines help the eye place the thick arrow
        s.line([ux, 0, 0], [ux, uy, 0], c.soft, 1.5, [4, 4]);
        s.line([0, uy, 0], [ux, uy, 0], c.soft, 1.5, [4, 4]);
        s.line([ux, uy, 0], [ux, uy, uz], c.soft, 1.5, [4, 4]);
      }
      s.render(c.bg);
      return target.kz === 1
        ? 'The permeability is equal in every direction, so the fluid goes where it is pushed.'
        : 'Up through the layers the permeability is 10 times smaller, so the flow turns sideways.';
    },
  };

  // ---------- Darcy's law with real numbers (3-D) ----------
  const run = stopwatch(), grit = Array.from({ length: 60 }, (_, i) => [(i * 0.8192) % 1, ((i * 0.671) % 1) - 0.5, ((i * 0.5497) % 1) - 0.5]);
  let moved = 0;
  const rocks = [{ value: 0, label: 'Tight, 1 mD' }, { value: 1, label: 'Fair, 10 mD' }, { value: 2, label: 'Good, 100 mD' }, { value: 3, label: 'Excellent, 1000 mD' }];
  const liquids = [{ value: 1, label: 'Water, 1 cP' }, { value: 5, label: 'Light oil, 5 cP' }, { value: 100, label: 'Heavy oil, 100 cP' }];
  const calculator = {
    caption: 'A block of rock, 1 m long, with a face of 1 m². The tank fills up in one day of flow.',
    animate: true,
    smooth: true,
    turn: { yaw: 0.4, pitch: 0.26 },
    controls: [
      { id: 'k', label: 'Rock', value: 2, options: rocks }, { id: 'mu', label: 'Fluid', value: 1, options: liquids },
      { id: 'dp', label: 'Pressure difference', min: 1, max: 20, step: 1, value: 5, unit: 'bar' },
    ],
    draw(ctx, w, h, v, t, c, target, view) {
      const flow = (k, mu, dp) => ((10 ** k * 9.87e-16 * dp * 1e5) / (mu * 1e-3)) * 86400, q = flow(target.k, target.mu, target.dp), pace = Math.min(1.6, 0.16 * q ** 0.4);
      moved += run(t).dt * pace * 0.4;
      const s = space(ctx, view, w * 0.5, h * 0.52, Math.min(h * 0.38, w * 0.18)), a = 0.55, colour = target.mu > 50 ? '#8a5a1c' : target.mu > 1 ? oilColour : '#2f93a3';
      s.box([-1.75, -a, -a], [-0.05, a, a], rockColour, { alpha: 0.4, edge: c.ink });
      for (const [x, y, z] of grit) s.ball([-1.95 + ((x + moved) % 1) * 2.1, y * 1.8 * a, z * 1.8 * a], 0.04, colour);
      const long = 0.25 + 0.35 * Math.min(1, pace / 1.2);
      s.arrow([-2.05 - long, 0, 0], [-1.85, 0, 0], c.accent, 6);
      const level = Math.min(1, Math.max(0.01, (Math.log10(Math.max(q, 1e-4)) + 4) / 7)); // the tank uses a scale of tens
      s.line([0.1, 0, 0.2], [1.15, 0, 0.62], c.ink, 7);
      s.tube(1.2, 0, -a - 0.1, 0.72, 0.5, { level: -a - 0.1 + (0.72 + a + 0.1) * level, fill: colour, edge: c.ink, width: 2 });
      s.keep([-2.5, 0, 0]);
      ctx.font = ctx.font.replace('16px', w < 500 ? '13px' : '17px');
      const words = q >= 1 ? `${+q.toPrecision(2)} m³` : `${+(q * 1000).toPrecision(2)} litres`;
      s.text(words, [1.2, 0, -a - 0.1], c.ink, 0, 27);
      s.render(c.bg);
      return `q = kAΔP/(μL): ${words} in one day. U is about ${q >= 0.01 ? +q.toPrecision(2) + ' m' : +(q * 1000).toPrecision(2) + ' mm'} per day.`;
    },
  };

  // ---------- Drinking through a straw (2-D) ----------
  const sip = stopwatch(); let risen = 0;
  const straw = {
    caption: 'The same drink, the same pull, and two different straws.',
    animate: true,
    controls: [{ id: 'pull', label: 'How hard you pull', min: 0, max: 10, step: 1, value: 6, unit: '' }],
    draw(ctx, w, h, v, t, c) {
      risen += sip(t).dt * v.pull * 0.05; ctx.font = ctx.font.replace('16px', w < 500 ? '14px' : '18px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      [['empty straw', 0.28, 1], ['straw full of sand', 0.72, 0.1]].forEach(([name, at, ease]) => {
        const x = w * at, gw = Math.min(w * 0.26, h * 0.5), base = h * 0.86, level = h * 0.5, sw = h * 0.085;
        ctx.fillStyle = '#e08a3c'; ctx.globalAlpha = 0.8; ctx.fillRect(x - gw / 2, level, gw, base - level); ctx.globalAlpha = 1;
        ctx.fillStyle = c.bg; ctx.fillRect(x - sw / 2, h * 0.08, sw, h * 0.7); ctx.fillStyle = '#e08a3c'; if (v.pull) ctx.fillRect(x - sw / 2, h * 0.08, sw, h * 0.7); else ctx.fillRect(x - sw / 2, level, sw, h * 0.78 - level);
        if (ease < 1) for (let i = 0; i < 90; i++) { ctx.fillStyle = i % 3 ? rockColour : '#b59d6c'; ctx.beginPath(); ctx.arc(x + (((i * 0.7549) % 1) - 0.5) * sw * 0.86, h * 0.1 + ((i * 0.5698) % 1) * h * 0.66, sw * 0.13, 0, 2 * Math.PI); ctx.fill(); }
        ctx.fillStyle = '#fff'; if (v.pull) for (let i = 0; i < 9; i++) { const f = (risen * ease * 3 + i / 9) % 1; ctx.beginPath(); ctx.arc(x + Math.sin(i * 5) * sw * 0.22, h * 0.77 - f * h * 0.68, 3.5, 0, 2 * Math.PI); ctx.fill(); }
        ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.strokeRect(x - sw / 2, h * 0.08, sw, h * 0.7);
        ctx.strokeStyle = c.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - gw / 2, h * 0.38); ctx.lineTo(x - gw / 2, base); ctx.lineTo(x + gw / 2, base); ctx.lineTo(x + gw / 2, h * 0.38); ctx.stroke();
        const long = v.pull * ease * h * 0.022; if (long > 2) arrow(ctx, x + sw * 1.1, h * 0.32, x + sw * 1.1, h * 0.32 - Math.max(6, long), c.accent, 6);
        ctx.fillStyle = c.ink; ctx.fillText(name, x, base + 18);
      });
      return v.pull ? 'Both flows grow when you pull harder, but the sand always lets much less through.' : 'No pull, no flow.';
    },
  };

  addLesson({
    id: 'darcy',
    group: 'Porous media',
    title: 'Darcy’s law',
    needs: ['derivative'],
    blocks: [
      { heading: 'The idea' },
      { text: 'When you drink through a straw, you make the pressure in your mouth lower than in the glass, and the higher pressure pushes the drink up to you. Now imagine that someone has filled your straw with sand. You can still drink, but you have to pull much harder, and it comes slowly.' },
      { text: 'Oil in a rock is in the same situation. There is a push: a difference in pressure. And there is something that holds it back: the narrow, winding way through the grains. In 1856 a French engineer named Henry Darcy wanted clean water for his city, so he studied how water runs through sand. He found a rule that is so simple that we still use it every day.' },

      { figure: straw },

      { heading: 'Equation' },
      { text: 'The best way to understand his rule is to change only one thing at a time. Keep your eyes on the red arrow. It shows the flow rate, $q$.' },
      { build: {
        figure: experiment,
        steps: [
          { maths: tex`\Delta P\ \text{drives}\ q`, why: 'The pressure on the left is higher, so fluid flows to the right. $\\Delta P$ is the difference between the two ends.', set: { dp: 1, area: 1, len: 1, mu: 1 } },
          { maths: tex`q \propto \Delta P`, why: 'Push twice as hard and twice as much flows.', set: { dp: 2, area: 1, len: 1, mu: 1 } },
          { maths: tex`q \propto A`, why: 'Go back to the first push and double the area. It is like putting two blocks side by side: twice the flow.', set: { dp: 1, area: 2, len: 1, mu: 1 } },
          { maths: tex`q \propto \frac{1}{L}`, why: 'Now double the length. The same push has to get the fluid through twice as much sand, so the flow halves.', set: { dp: 1, area: 1, len: 2, mu: 1 } },
          { maths: tex`q \propto \frac{1}{\mu}`, why: 'Use a fluid that is twice as thick. $\\mu$ (“mu”) is the viscosity: honey has a lot, water has little. The flow halves.', set: { dp: 1, area: 1, len: 1, mu: 2 } },
          { maths: tex`q = \frac{k A\,\Delta P}{\mu L}`, why: 'Put them together. One number is left over that belongs to the rock itself. That is $k$, the permeability: how easily the rock lets fluid through.', set: { dp: 1, area: 1, len: 1, mu: 1 } },
        ],
      } },

      { heading: 'What k means' },
      { text: 'The first four things in this equation are easy to picture: how hard you push, how wide the rock is, how long it is, and how thick the fluid is. The last one, $k$, is about the rock itself. It is called <strong>permeability</strong>, and it tells you how easily the rock lets fluid through. What decides it is mostly the size of the gaps. In a narrow gap, all the fluid is near a wall and gets held back.' },
      { guess: {
        question: 'Guess first: the grains become twice as big, packed the same way. How much more fluid gets through?',
        options: ['The same amount', 'Twice as much', 'About four times as much'],
        right: 2,
        explain: 'The porosity does not change, but every gap is twice as wide. Permeability grows with the <strong>square</strong> of the gap size, so it becomes about four times bigger.',
      } },
      { figure: pores },
      { text: 'If you put the units together, you will find that $k$ is measured in square metres. In rock this number is extremely small, so engineers use their own unit and named it after Darcy. One darcy is about $10^{-12}\\ \\text{m}^2$. Most reservoir rocks have even less, so you will usually see thousandths of a darcy, called millidarcies (mD). A rock with 1 mD is tight. A rock with 1000 mD is excellent.' },

      { heading: 'At a single point' },
      { text: 'Darcy measured the pressure at two ends of a block. But in a real reservoir the pressure is a little different at every place. So we would like the rule to work at one single point. The trick is to make the block shorter and shorter, until it is just a thin slice.' },
      { steps: [
        { maths: tex`U = \frac{q}{A} = \frac{k}{\mu}\,\frac{P_1 - P_2}{L}`, why: 'Divide by the area to get the velocity. The area disappears.' },
        { maths: tex`\frac{P_2 - P_1}{L} \rightarrow \frac{dP}{dx}`, why: 'Make the block a very thin slice, $dx$. The change in pressure over it is $dP$. Their ratio is the slope of the pressure line.' },
        { maths: tex`U = -\frac{k}{\mu}\,\frac{dP}{dx}`, why: 'Darcy’s law had $P_1 - P_2$, but a slope is always “end minus start”, $P_2 - P_1$. Swapping them gives the minus sign.' },
      ] },
      { text: 'The minus sign often causes trouble, but it says something you already know. Think of the pressure as a hill. A ball rolls down the hill, never up. Fluid does the same: it always runs <strong>down the pressure hill</strong>. If the line falls to the right, the fluid goes to the right. Lift the right end and watch the flow turn around.' },
      { figure: slope },

      { heading: 'Three directions' },
      { text: 'So far everything moved along one line. A reservoir is not a pipe, though. The fluid can go forwards, sideways and up at the same time. The nice thing is that we do not need a new rule. We just use Darcy’s law three times, once for each direction.' },
      { figure: directions },
      { equation: tex`U_x = -\frac{k_x}{\mu}\frac{\partial P}{\partial x} \qquad U_y = -\frac{k_y}{\mu}\frac{\partial P}{\partial y}`, note: 'The curly $\\partial$ only means “change along this one direction and keep the others still”.' },
      { text: 'Why should the rock have a different $k$ in each direction? Many rocks were made when sand and mud settled on the bottom of a sea, one thin layer after another, like the pages of a book. It is easy to slide something between the pages. It is hard to push through them. That is why flow up through the layers is usually more difficult, and $k_z$ is smaller.' },
      { text: 'In the upward direction there is one more thing to think about: gravity. In still water the pressure gets lower by $\\rho g$ for every metre you go up, as we saw in <a href="#depth">pressure and depth</a>. So there is a pressure slope, but the water does not move, because this slope is only just enough to hold up its own weight. We have to take this part away and count only what is left over:' },
      { equation: tex`U_z = -\frac{k_z}{\mu}\left(\frac{\partial P}{\partial z} + \rho g\right)`, note: 'In still fluid $\\partial P/\\partial z = -\\rho g$. The bracket becomes zero, and so does the flow.' },

      { heading: 'Example' },
      { guess: {
        question: 'Guess first: water flows through good rock, 100 mD, with a pressure drop of 1 bar for every metre. How fast is $U$?',
        options: ['About 1 metre per second', 'About 1 metre per hour', 'About 1 metre per day'],
        right: 2,
        explain: 'With $k = 10^{-13}\\ \\text{m}^2$ and $\\mu = 0.001\\ \\text{Pa s}$: $U = \\frac{10^{-13}}{0.001} \\times 100\\,000 = 10^{-5}\\ \\text{m/s}$, which is about 0.9 m per day. Flow in rock is very slow, even with a strong push.',
      } },
      { text: 'Now play with real numbers. The difference between a good rock and a tight one is enormous. The height in the tank uses a scale of tens, otherwise you could not see the small amounts at all.' },
      { figure: calculator },
      { text: 'Darcy’s law works very well as long as the fluid moves slowly and the pores are filled with just one fluid. That is the normal case. It becomes less exact where the flow is very fast, for example close to a strong gas well.' },

      { heading: 'Practice' },
      { check: [
        { question: 'You double the pressure difference and also use a fluid that is twice as thick. What happens to the flow?', answer: 'Nothing. One change doubles it and the other halves it.' },
        { question: 'The pressure rises as you walk along $x$. Which way does the fluid flow?', answer: 'Back towards you, in the negative $x$ direction. Fluid flows from high pressure to low pressure.' },
        { question: 'What is the difference between porosity and permeability?', answer: 'Porosity says how much fluid the rock can hold. Permeability says how easily the fluid can move through it.' },
      ] },
    ],
  });
}
