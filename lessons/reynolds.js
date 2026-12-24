{
  const tex = String.raw;
  const power = n => { // 12000 -> "12,000", 0.0012 -> "0.0012"
    if (n >= 1) return Math.round(+n.toPrecision(2)).toLocaleString('en');
    return String(+n.toPrecision(1));
  };

  // ---------- A thread of dye in a glass channel (3-D) ----------
  const fluids = [{ value: 0.001, label: 'Water' }, { value: 0.02, label: 'Oil, 20 cP' }];
  const dye = {
    caption: 'A thread of dye in a clear channel, 2 cm wide.',
    animate: true,
    smooth: true,
    turn: { yaw: 0.3, pitch: 0.28 },
    controls: [
      { id: 'speed', label: 'Velocity', min: 2, max: 40, step: 1, value: 6, unit: 'cm/s' },
      { id: 'mu', label: 'Fluid', value: 0.001, options: fluids },
    ],
    draw(ctx, w, h, v, t, c, target, view) {
      const s = space(ctx, view, w / 2, h * 0.5, Math.min(h * 0.45, w * 0.15)), r = 0.55, L = 2.9;
      const number = (1000 * (v.speed / 100) * 0.02) / v.mu;
      const wild = Math.min(1, Math.max(0, (number - 2300) / 2500)); // 0 smooth, 1 fully messy
      s.box([-L, -r, -r], [L, r, r], c.second, { alpha: 0.07, edge: c.soft });
      const flow = t * (0.4 + v.speed * 0.09);
      const point = i => {
        const x = -L + (2 * L * i) / 90, grow = wild * Math.min(1, (i / 90) * 2.2) * r * 0.95, k = x * 3.1 - flow * 2;
        const waves = (a, b) => (Math.sin(k + a) + Math.sin(k * 2.3 + b + flow * 0.7) * 0.8 + Math.sin(k * 5.1 - a * 2 + flow) * 0.5) / 2.3;
        return [x, grow * waves(1, 4), grow * waves(3.3, 0.5)];
      };
      for (let i = 0; i < 90; i++) s.line(point(i), point(i + 1), c.accent, 4);
      for (let i = 0; i < 26; i++) { // specks carried along
        const x = ((((i * 0.8192) % 1) + (flow * 0.35) / (2 * L)) % 1) * 2 - 1, k = x * 9 - flow * 2 + i;
        s.ball([x * L, (((i * 0.671) % 1) * 1.7 - 0.85) * r * (1 - 0.3 * wild) + wild * 0.14 * Math.sin(k), (((i * 0.5497) % 1) * 1.7 - 0.85) * r * (1 - 0.3 * wild) + wild * 0.14 * Math.cos(k * 1.3)], 0.035, c.second);
      }
      s.arrow([-L - 0.75, 0, 0], [-L - 0.1, 0, 0], c.ink, 5);
      s.keep([-L - 0.75, 0, 0]);
      s.render(c.bg);
      const real = (1000 * (target.speed / 100) * 0.02) / target.mu;
      const kind = real < 2300 ? 'smooth (laminar)' : real < 4000 ? 'starting to break up' : 'messy (turbulent)';
      return `Re = ${power(real)}: the flow is ${kind}`;
    },
  };

  // ---------- Two effects pulling against each other (2-D) ----------
  const tug = {
    caption: 'The longer arrow wins.',
    smooth: true,
    draw(ctx, w, h, v, t, c) {
      const y = h * 0.52, unit = w * 0.095, small = w < 500;
      ctx.font = ctx.font.replace('16px', small ? '14px' : '19px');
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.second;
      ctx.beginPath(); ctx.arc(w / 2, y, h * 0.09, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = c.ink;
      ctx.textAlign = 'center';
      ctx.globalAlpha = v.inertia > 0.02 ? 1 : 0;
      arrow(ctx, w / 2 + h * 0.11, y, w / 2 + h * 0.11 + unit * v.inertia, y, c.accent, 9);
      ctx.fillStyle = c.accent;
      ctx.fillText('Keep going', w * 0.76, y - h * 0.24);
      ctx.fillText('(inertia)', w * 0.76, y - h * 0.24 + (small ? 18 : 25));
      ctx.globalAlpha = v.friction > 0.02 ? 1 : 0;
      arrow(ctx, w / 2 - h * 0.11, y, w / 2 - h * 0.11 - unit * v.friction, y, c.ink, 9);
      ctx.fillStyle = c.ink;
      ctx.fillText('Hold together', w * 0.24, y - h * 0.24);
      ctx.fillText('(friction)', w * 0.24, y - h * 0.24 + (small ? 18 : 25));
      ctx.globalAlpha = 1;
    },
  };

  // ---------- Reynolds numbers of real flows (2-D) ----------
  const places = [
    { value: 0, label: 'Pore in a rock', re: (1000 * 1e-5 * 1e-4) / 0.001, words: 'velocity 0.01 mm/s, pore 0.1 mm' },
    { value: 1, label: 'Oil pipeline', re: (860 * 1 * 0.5) / 0.05, words: 'velocity 1 m/s, pipe 50 cm, oil 50 cP' },
    { value: 2, label: 'Garden hose', re: (1000 * 1 * 0.015) / 0.001, words: 'velocity 1 m/s, hose 1.5 cm' },
  ];
  const ladder = {
    caption: 'Each step to the right is 10 times bigger. The dashed line is where flow in a round pipe starts to become messy, at about 2300.',
    smooth: true,
    controls: [{ id: 'place', label: 'Flow', value: 0, options: places }],
    draw(ctx, w, h, v, t, c, target) {
      const left = w * 0.06, right = w * 0.95, y = h * 0.6, X = p => left + ((p + 4) / 9) * (right - left), small = w < 500;
      const place = places[target.place];
      const spot = v.place <= 1 ? places[0].re ** (1 - v.place) * places[1].re ** v.place : places[1].re ** (2 - v.place) * places[2].re ** (v.place - 1);
      ctx.fillStyle = c.second;
      ctx.globalAlpha = 0.22;
      ctx.fillRect(left, y - h * 0.09, X(Math.log10(2300)) - left, h * 0.18);
      ctx.fillStyle = c.accent;
      ctx.fillRect(X(Math.log10(2300)), y - h * 0.09, right - X(Math.log10(2300)), h * 0.18);
      ctx.globalAlpha = 1;
      ctx.fillStyle = c.ink;
      ctx.fillRect(left, y - 1, right - left, 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = ctx.font.replace('16px', small ? '11px' : '15px');
      for (let p = -4; p <= 5; p++) {
        ctx.fillRect(X(p) - 1, y - 6, 2, 12);
        if (!small || p % 2 === 0) ctx.fillText((10 ** p).toLocaleString('en', { maximumFractionDigits: 4 }), X(p), y + h * 0.14);
      }
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(X(Math.log10(2300)), y - h * 0.16); ctx.lineTo(X(Math.log10(2300)), y + h * 0.09); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = ctx.font.replace(/\d+px/, small ? '14px' : '18px');
      ctx.fillText('Smooth', X(-0.4), y - h * 0.14);
      ctx.fillText('Messy', X(4.25), y - h * 0.14);
      const x = X(Math.log10(spot));
      arrow(ctx, x, h * 0.12, x, y - 6, c.accent, 6);
      ctx.fillStyle = c.accent;
      ctx.textAlign = x > w * 0.7 ? 'right' : 'left';
      ctx.fillText(place.label, x + (x > w * 0.7 ? -14 : 14), h * 0.15);
      return `${place.label}: Re ≈ ${power(place.re)} (${place.words})`;
    },
  };

  addLesson({
    id: 'reynolds',
    group: 'Fluid mechanics',
    title: 'Reynolds number',
    needs: ['proportion'],
    blocks: [
      { heading: 'The idea' },
      { text: 'Open a tap just a little. The water comes down as a smooth, clear thread that looks almost like glass. Now open it fully. The water becomes white, noisy and wild. It is the same tap and the same water, but the two flows are completely different. The smooth kind is called <strong>laminar</strong>, and the wild kind is called <strong>turbulent</strong>.' },
      { text: 'About 140 years ago Osborne Reynolds wanted to know when one turns into the other. His experiment was simple: he let a thin thread of coloured dye run along with the water in a glass pipe and watched what happened to it. You can repeat it here. Start slowly, then speed up.' },
      { figure: dye },
      { text: 'When the water is fast, the thread breaks up into swirls. But now switch to oil and use full speed again. The thread stays perfectly straight! So speed alone does not decide it. Something in the oil keeps the flow calm.' },

      { heading: 'Equation' },
      { text: 'That something is friction. Every little piece of moving fluid is pulled in two ways. Because it is moving, it wants to <strong>keep going</strong>, just like a heavy cart that is hard to stop. At the same time, its neighbours rub against it and try to <strong>hold it in line</strong>. The question is only: which of the two is stronger? The Reynolds number is nothing more than this comparison.' },
      { build: {
        figure: tug,
        steps: [
          { maths: tex`\text{keep going} \sim \rho U^2`, why: 'A heavy, fast fluid is hard to stop. The velocity counts twice: faster fluid carries more motion, and more of it arrives each second.', set: { inertia: 2.4, friction: 0 } },
          { maths: tex`\text{friction} \sim \frac{\mu U}{D}`, why: 'From the <a href="#viscosity">viscosity lesson</a>: friction is the viscosity times how quickly the velocity changes. It goes from about $U$ to 0 across the width $D$.', set: { inertia: 2.4, friction: 1.2 } },
          { maths: tex`\text{Re} = \frac{\rho U^2}{\mu U / D} = \frac{\rho U D}{\mu}`, why: 'Divide one by the other. This is the Reynolds number. The units all cancel, so it is a pure number.', set: { inertia: 2.4, friction: 1.2 } },
          { maths: tex`\text{Re large} \Rightarrow \text{turbulent}`, why: 'The fluid’s own motion wins. A small disturbance grows into swirls.', set: { inertia: 3.6, friction: 0.5 } },
          { maths: tex`\text{Re small} \Rightarrow \text{laminar}`, why: 'Friction wins. It calms every disturbance down.', set: { inertia: 0.5, friction: 3.6 } },
        ],
      } },
      { text: 'For a round pipe, the change comes at a Reynolds number of about 2300. Below that, friction wins and the flow stays smooth. Above about 4000 it is usually fully turbulent. In between, it can switch back and forth.' },

      { heading: 'In rock' },
      { guess: {
        question: 'Guess first: water creeps through a rock at 0.01 mm per second, in pores 0.1 mm wide. What is its Reynolds number?',
        options: ['About 0.001', 'About 10', 'About 10 000'],
        right: 0,
        explain: 'Everything is tiny: $\\text{Re} = \\frac{1000 \\times 0.00001 \\times 0.0001}{0.001} = 0.001$. That is millions of times below the limit.',
      } },
      { figure: ladder },
      { text: 'A number this small means that friction is completely in charge. This kind of flow is called <strong>creeping flow</strong>. When you swim in a pool, you keep gliding for a while after you stop moving your arms. In creeping flow there is no gliding at all. The moment you stop pushing, everything stops.' },
      { text: 'For us this is very good news. In wild flow, twice the push does not give twice the flow, and the maths gets ugly. In creeping flow it does: twice the push, twice the flow. This is the reason why <a href="#darcy">Darcy’s law</a> can be so simple. It only starts to go wrong when the fluid moves unusually fast through the pores, for example right next to a strong gas well.' },

      { heading: 'Practice' },
      { check: [
        { question: 'Water ($\\rho = 1000$, $\\mu = 0.001$) flows at 0.5 m/s in a pipe 4 cm wide. Is it laminar?', answer: '$\\text{Re} = \\rho U D/\\mu = 1000 \\times 0.5 \\times 0.04/0.001 = 20\\,000$. That is far above 2300, so it is turbulent.' },
        { question: 'You replace the water with oil that is 100 times thicker. What happens to Re?', answer: 'It becomes about 100 times smaller, about 200, so the flow becomes laminar.' },
        { question: 'Why does the Reynolds number have no unit?', answer: 'It compares two things of the same kind, so their units cancel.' },
      ] },
    ],
  });
}
