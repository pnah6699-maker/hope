{
  const tex = String.raw;

  // ---------- Water in one thin tube, driven by the derivation (3-D) ----------
  const climb = {
    caption: 'A thin glass tube standing in water, drawn much bigger than it is.',
    smooth: true,
    turn: { yaw: 0.5, pitch: 0.28 },
    draw(ctx, w, h, v, t, c, target, view) {
      ctx.font = 'italic ' + ctx.font.replace('16px', w < 500 ? '16px' : '20px');
      const s = space(ctx, view, w / 2, h * 0.5, h * 0.36), r = 0.32, base = -0.75, level = base + 1.25 * v.rise;
      s.box([-1.1, -0.8, -1.05], [1.1, 0.8, base], c.second, { alpha: 0.35, edge: c.second });
      s.tube(0, 0, -0.95, 1.05, r, { level: Math.max(base, level), fill: c.second, edge: c.ink, width: 2 });
      if (v.pull > 0.02) for (let i = 0; i < 6; i++) {
        const x = (r + 0.02) * Math.cos((i * Math.PI) / 3), y = (r + 0.02) * Math.sin((i * Math.PI) / 3);
        s.arrow([x, y, level], [x, y, level + 0.5 * v.pull], c.accent, 4);
      }
      if (v.weight > 0.02) s.arrow([r + 0.45, 0, (base + level) / 2 + 0.35], [r + 0.45, 0, (base + level) / 2 + 0.35 - 0.8 * v.weight], c.ink, 7);
      if (target.weight) s.text('weight', [r + 0.45, 0, (base + level) / 2], c.ink, 14, 0, 'left');
      if (target.pull) s.text('pull', [r, 0, level + 0.35], c.accent, 20, 0, 'left');
      if (target.rise) {
        s.line([-r - 0.3, 0, base], [-r - 0.3, 0, level], c.ink, 2);
        s.text('h', [-r - 0.3, 0, (base + level) / 2], c.ink, -14);
      }
      s.text('2R', [0, 0, 1.05], c.ink, 0, -18);
      s.render(c.bg);
    },
  };

  // ---------- Tubes of different widths (3-D) ----------
  const liquids = [
    { value: 0.073, label: 'Water' },
    { value: 0.025, label: 'Soapy water' },
  ];
  const sizes = [[0.8, 0.3], [0.4, 0.2], [0.2, 0.12], [0.1, 0.07]]; // radius in mm, and as drawn
  const tubes = {
    caption: 'Four glass tubes in the same dish. The number under each one is its radius.',
    smooth: true,
    turn: { yaw: 0.35, pitch: 0.24 },
    controls: [{ id: 'sigma', label: 'Liquid', value: 0.073, options: liquids }],
    draw(ctx, w, h, v, t, c, target, view) {
      ctx.font = ctx.font.replace('16px', w < 500 ? '12px' : '15px');
      const s = space(ctx, view, w / 2, h * 0.52, Math.min(h * 0.38, w * 0.2)), base = -0.8;
      s.box([-1.75, -0.6, -1.02], [1.75, 0.6, base], c.second, { alpha: 0.35, edge: c.second });
      sizes.forEach(([mm, drawn], i) => {
        const x = -1.2 + i * 0.82, height = (sigma => (2 * sigma) / (1000 * 9.81 * (mm / 1000)))(v.sigma); // metres
        const real = (2 * target.sigma) / (1000 * 9.81 * (mm / 1000));
        s.tube(x, 0, -0.95, 1.05, drawn, { level: base + height * 11, fill: c.second, edge: c.ink });
        s.text((real * 100).toFixed(1) + ' cm', [x, 0, base + height * 11], c.accent, 0, -12);
        s.text(mm + ' mm', [x, -0.6, -1.02], c.ink, 0, 14);
      });
      s.render(c.bg);
      return `In the thinnest tube the liquid climbs ${((200 * target.sigma) / (1000 * 9.81 * 0.0001)).toFixed(1)} cm`;
    },
  };

  // ---------- Oil trying to enter three pores full of water (2-D) ----------
  const throats = [{ r: 10, y: 0.24 }, { r: 5, y: 0.54 }, { r: 3, y: 0.8 }];
  const enter = {
    caption: 'Oil (green) pushes against rock whose pores are full of water (blue). The numbers are the radius of each opening. One µm is a thousandth of a millimetre.',
    smooth: true,
    controls: [{ id: 'push', label: 'Extra pressure in the oil', min: 0, max: 24, step: 1, value: 3, unit: 'kPa' }],
    draw(ctx, w, h, v, t, c, target) {
      const from = w * 0.34, to = w * 0.72, needed = r => 0.06 / (r * 1e-6) / 1000; // 2σ/R in kPa, σ = 0.03 N/m
      ctx.fillStyle = '#5cb3c4';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = oilColour;
      ctx.fillRect(0, 0, from, h);
      ctx.fillStyle = rockColour;
      ctx.fillRect(from, 0, to - from, h);
      ctx.font = ctx.font.replace('16px', w < 500 ? '13px' : '16px');
      ctx.textBaseline = 'middle';
      let open = 0;
      for (const p of throats) {
        const half = h * 0.0088 * p.r, y = h * p.y, limit = needed(p.r);
        const through = Math.min(1, Math.max(0, (v.push - limit) / 1.5));
        if (target.push > limit) open++;
        ctx.fillStyle = '#5cb3c4';
        ctx.fillRect(from - 1, y - half, to - from + 2, 2 * half);
        ctx.fillStyle = oilColour;
        const front = from + (to - from) * through, bulge = half * Math.min(1, v.push / limit);
        ctx.fillRect(from - 1, y - half, front - from + 1, 2 * half);
        ctx.beginPath(); ctx.ellipse(front, y, Math.max(0.1, bulge), half, 0, -Math.PI / 2, Math.PI / 2); ctx.fill();
        if (through >= 1) { ctx.beginPath(); ctx.arc(to + half * 1.4, y, half * 1.8, 0, 2 * Math.PI); ctx.fill(); }
        ctx.fillStyle = '#1b1a17';
        ctx.textAlign = 'center';
        ctx.fillText(`${p.r} µm: needs ${Math.round(limit)} kPa`, (from + to) / 2, y - half - 12);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillText('Oil', from * 0.42, h * 0.5);
      ctx.fillStyle = '#1b1a17';
      ctx.fillText('Water', (to + w) / 2 + w * 0.05, h * 0.08);
      return ['The oil cannot get in anywhere yet.', 'The oil has entered the widest opening only.', 'Two of the three openings let the oil in.', 'Even the narrowest opening lets the oil in.'][open];
    },
  };

  addLesson({
    id: 'surface-tension',
    group: 'Fluid mechanics',
    title: 'Surface tension',
    needs: ['proportion'],
    blocks: [
      { heading: 'The idea' },
      { text: 'Some insects can walk on water. If you look closely, the surface bends under their feet like a trampoline, but it does not break. Water molecules like each other and pull on their neighbours. A molecule deep in the water is pulled equally from all sides. A molecule at the surface has no neighbours above it, so it is pulled inwards. The result is that the surface behaves like a thin stretched skin. How strong this skin is, we call <strong>surface tension</strong>, and we write it as $\\sigma$ (“sigma”).' },
      { text: 'Water also likes to hold on to clean glass. Now combine the two. At the edge, the water grabs the glass and climbs a little. The skin then pulls the rest of the water up behind it. In a wide glass you hardly see it. In a very thin tube, the water climbs surprisingly high, all by itself.' },
      { figure: tubes },

      { heading: 'Equation' },
      { build: {
        figure: climb,
        steps: [
          { maths: tex`\text{before}`, why: 'Put the tube in water. At first the level inside is the same as outside.', set: { rise: 0, pull: 0, weight: 0 } },
          { maths: tex`F_{\text{up}} = 2\pi R\,\sigma\cos\theta`, why: 'The skin pulls along the whole edge where water meets glass. That edge is a circle of length $2\\pi R$. $\\theta$ (“theta”) is the angle between the water surface and the glass. For water on clean glass it is almost 0, so $\\cos\\theta = 1$.', set: { rise: 0.35, pull: 1, weight: 0 } },
          { maths: tex`F_{\text{down}} = \rho g\,\pi R^2 h`, why: 'The water that has climbed has weight, and it pulls back down.', set: { rise: 1, pull: 1, weight: 1 } },
          { maths: tex`h = \frac{2\sigma\cos\theta}{\rho g R}`, why: 'The water stops when the two are equal. Set them equal and solve for $h$. The radius is at the bottom: <strong>half the radius, twice the height</strong>.', set: { rise: 1, pull: 1, weight: 1 } },
          { maths: tex`P_c = \rho g h = \frac{2\sigma\cos\theta}{R}`, why: 'Written as a pressure, this is the <strong>capillary pressure</strong>: the jump in pressure across the curved surface.', set: { rise: 1, pull: 1, weight: 1 } },
        ],
      } },

      { heading: 'In rock' },
      { text: 'The pores in a rock are much thinner than any glass tube, so here this effect is very strong. Most reservoir rocks behave like the glass: they like water better than oil. The water sits in the narrow gaps and does not want to leave. If oil wants to come in, it has to push the water out by force.' },
      { guess: {
        question: 'Guess first: the opening of a pore becomes 10 times narrower. How much more pressure does the oil need to enter it?',
        options: ['The same', '10 times more', '100 times more'],
        right: 1,
        explain: 'From $P_c = 2\\sigma\\cos\\theta/R$: ten times smaller $R$, ten times larger pressure.',
      } },
      { figure: enter },
      { text: 'Oil behaves like a crowd looking for a way in: it always goes through the widest doors first. The narrow ones stay closed until the push is strong enough. Two important things in a reservoir follow from this.' },
      { text: '<strong>Why a seal works.</strong> In clay and shale the openings are so narrow that the oil below never gets enough pressure to enter. It stays trapped underneath, even over millions of years.' },
      { text: '<strong>Why some oil is left behind.</strong> When we push water through a rock to drive the oil out, some drops get stuck in front of narrow openings. They would have to squeeze themselves thinner to pass, and the push is too weak for that. One way to help is to add a kind of soap. It makes the skin weaker, just as washing-up liquid does in your kitchen, and then some of the drops can slip through.' },

      { heading: 'Practice' },
      { check: [
        { question: 'How high does water ($\\sigma = 0.073$ N/m) climb in a clean glass tube with a radius of 0.3 mm?', answer: '$h = \\frac{2 \\times 0.073}{1000 \\times 9.81 \\times 0.0003} = 0.050\\ \\text{m}$, about 5 cm.' },
        { question: 'What does soap do to the height in the tube?', answer: 'It makes the surface tension smaller, so the water does not climb as high.' },
        { question: 'Mercury does not stick to glass. What does it do in a thin tube?', answer: 'It goes down instead of up. The angle $\\theta$ is larger than 90°, so $\\cos\\theta$ is negative.' },
      ] },
    ],
  });
}
