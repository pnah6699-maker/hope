{
  const tex = String.raw;

  // ---------- A ring of rock around a well, driven by the derivation (3-D) ----------
  const rings = {
    caption: 'A flat layer of rock with a well in the middle. The red wall is the surface that all of the fluid must cross.',
    smooth: true,
    turn: { yaw: 0.4, pitch: 0.5 },
    draw(ctx, w, h, v, t, c, target, view) {
      ctx.font = 'italic ' + ctx.font.replace('16px', w < 500 ? '16px' : '20px');
      const s = space(ctx, view, w / 2, h * 0.5, Math.min(h * 0.4, w * 0.24)), R = 1.5, tall = 0.42, n = 28, z = -tall / 2;
      const at = (r, i, up) => [r * Math.cos((i * 2 * Math.PI) / n), r * Math.sin((i * 2 * Math.PI) / n), z + up * tall];
      const disc = up => Array.from({ length: n }, (_, i) => at(R, i, up));
      s.face(disc(0), rockColour, { alpha: 0.9, edge: c.ink });
      for (let i = 0; i < n; i++) s.line(at(R, i, 1), at(R, i + 1, 1), c.ink, 1.5);
      for (let i = 0; i < n; i += 7) s.line(at(R, i, 0), at(R, i, 1), c.ink, 1.5);
      const r = v.r;
      for (let i = 0; i < n; i++) s.face([at(r, i, 0), at(r, i + 1, 0), at(r, i + 1, 1), at(r, i, 1)], c.accent, { alpha: 0.35, edge: c.accent, width: 1 });
      if (v.thick > 0.02) for (let i = 0; i < n; i++) s.face([at(r + 0.16 * v.thick, i, 0), at(r + 0.16 * v.thick, i + 1, 0), at(r + 0.16 * v.thick, i + 1, 1), at(r + 0.16 * v.thick, i, 1)], c.accent, { alpha: 0.2, edge: c.accent, width: 1 });
      const long = Math.min(0.55, (0.16 / r) * 0.9) * v.flow; // the same flow through a smaller wall is faster
      if (long > 0.02) for (let i = 0; i < n; i += 4) s.arrow(at(r + 0.03 + long, i, 0.5), at(r + 0.03, i, 0.5), c.second, 4);
      s.tube(0, 0, z, z + tall + 0.75, 0.05, { level: z + tall + 0.75, fill: c.ink });
      s.text('well', [0, 0, z + tall + 0.75], c.ink, 0, -12);
      s.text('h', at(R, 0, 0.5), c.ink, 14 * Math.sign(Math.cos(view.yaw)), 0);
      s.line([0, 0, z + tall], [r * Math.cos(0.9), -r * Math.sin(0.9), z + tall], c.ink, 2);
      s.text('r', [r * 0.55 * Math.cos(0.9), -r * 0.55 * Math.sin(0.9), z + tall], c.ink, 0, -11);
      s.render(c.bg);
    },
  };

  // ---------- Pressure from the well to the edge (2-D) ----------
  const rw = 0.1, re = 500, fall = 50; // metres, metres, bar
  const share = r => Math.log(r / rw) / Math.log(re / rw);
  const metres = r => (r < 10 ? +r.toPrecision(2) : Math.round(+r.toPrecision(2))) + ' m';
  const profile = {
    caption: 'Pressure in the rock around a well. The well has a radius of 10 cm and the edge is 500 m away. The total drop is 50 bar.',
    smooth: true,
    controls: [
      { id: 'power', label: 'Distance from the well', value: 1, options: [{ value: 0, label: '1 m' }, { value: 1, label: '10 m' }, { value: 2, label: '100 m' }] },
      { id: 'log', label: 'Scale', value: 0, options: [{ value: 0, label: 'Normal scale' }, { value: 1, label: 'Each step × 10' }] },
    ],
    draw(ctx, w, h, v, t, c, target) {
      const small = w < 500, left = w * (small ? 0.17 : 0.1), right = w * 0.96, base = h * 0.86, top = h * 0.08;
      const X = r => left + ((1 - v.log) * (r / re) + v.log * share(r)) * (right - left), Y = p => base - (p / 55) * (base - top);
      const r = 10 ** v.power, here = 10 ** target.power;
      ctx.font = ctx.font.replace('16px', small ? '12px' : '15px');
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.accent;
      ctx.globalAlpha = 0.16;
      ctx.fillRect(left, top, X(r) - left, base - top);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.second;
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) { const q = rw * (re / rw) ** (i / 160); ctx.lineTo(X(q), Y(fall * share(q))); }
      ctx.stroke();
      ctx.fillStyle = c.ink;
      ctx.fillRect(left - 1, top, 2, base - top);
      ctx.fillRect(left, base, right - left, 2);
      ctx.textAlign = 'right';
      for (const p of [0, 25, 50]) ctx.fillText(p + ' bar', left - 7, Y(p));
      ctx.textAlign = 'center';
      for (const q of target.log ? [0.1, 1, 10, 100, 500] : [0, 100, 200, 300, 400, 500]) ctx.fillText(q + (q === 500 ? ' m' : ''), Math.min(right - 8, X(Math.max(q, target.log ? rw : 0))), base + 15);
      ctx.fillStyle = c.accent;
      ctx.beginPath(); ctx.arc(X(r), Y(fall * share(r)), 7, 0, 2 * Math.PI); ctx.fill();
      return `Within ${metres(here)} of the well: ${Math.round(100 * share(here))}% of the whole pressure drop`;
    },
  };

  addLesson({
    id: 'well',
    group: 'Porous media',
    title: 'Flow to a well',
    needs: ['slope', 'integral', 'logarithm'],
    blocks: [
      { heading: 'The idea' },
      { text: 'Imagine a full stadium after a match, with only one small exit. Far from the exit people walk comfortably, because there is lots of room. The closer they get, the tighter it becomes, and right at the door everybody is pushing. Oil flowing to a well is in the same trouble. It comes from all around, over a huge area, and in the end it must all go through one narrow hole.' },

      { heading: 'Equation' },
      { text: 'To turn this into an equation, draw a circle around the well at some distance $r$. All the oil has to cross that circle, whatever its size. If you give the circle the height of the rock layer, $h$, it becomes a round wall, like the side of a tin can.' },
      { build: {
        figure: rings,
        steps: [
          { maths: tex`A = 2\pi r h`, why: 'Unroll the red wall and you get a rectangle: as long as the circle, $2\\pi r$, and as high as the layer, $h$.', set: { r: 1.1, thick: 0, flow: 0 } },
          { maths: tex`U = \frac{q}{A} = \frac{q}{2\pi r h}`, why: 'The same flow $q$ crosses every ring. Closer to the well the ring is smaller, so the fluid must move faster.', set: { r: 0.45, thick: 0, flow: 1 } },
          { maths: tex`\frac{q}{2\pi r h} = \frac{k}{\mu}\,\frac{dP}{dr}`, why: '<a href="#darcy">Darcy’s law</a> for this ring. The pressure rises as you walk away from the well, and the fluid runs towards it. The two minus signs cancel.', set: { r: 0.45, thick: 0, flow: 1 } },
          { maths: tex`dP = \frac{q\mu}{2\pi k h}\,\frac{dr}{r}`, why: 'This is the pressure drop across one thin ring. The $r$ at the bottom makes it large when the ring is close to the well.', set: { r: 0.6, thick: 1, flow: 1 } },
          { maths: tex`P_e - P_w = \frac{q\mu}{2\pi k h}\,\ln\frac{r_e}{r_w}`, why: 'Add up all the rings, from the well ($r_w$) to the outer edge ($r_e$). Adding up $dr/r$ gives a logarithm, $\\ln$.', set: { r: 1.1, thick: 1, flow: 1 } },
          { maths: tex`q = \frac{2\pi k h\,(P_e - P_w)}{\mu\,\ln(r_e/r_w)}`, why: 'Turn it around to get the flow rate of the well. It holds in steady state, when the pressure at the edge is kept up.', set: { r: 0.2, thick: 0, flow: 1 } },
        ],
      } },

      { heading: 'What the logarithm means' },
      { text: 'The word logarithm sounds like school, but here it means something simple. (If you want to go slowly, look at the <a href="#logarithm">logarithm</a> lesson.) <strong>Each time you go ten times further from the well, the pressure goes up by the same amount.</strong> From 0.1 m to 1 m is one step. From 1 m to 10 m is one step. From 10 m to 100 m is also one step. The first step is less than a metre long, and the third one is 90 metres, but they cost the same amount of pressure.' },
      { guess: {
        question: 'Guess first: a well drains a circle with a radius of 500 m. How much of the total pressure drop happens in the last 10 m?',
        options: ['About 2%', 'About 20%', 'More than half'],
        right: 2,
        explain: '$\\ln(10/0.1) / \\ln(500/0.1) = 4.6/8.5 = 0.54$. So 54% of the push is used up in the last 10 metres.',
      } },
      { figure: profile },
      { text: 'So the few metres of rock around the well are worth more than the hundreds of metres behind them. If mud from the drilling gets stuck in the pores there, the well can lose a large part of its flow. The good news is that it also works the other way. If we clean those few metres with acid, or crack them open, the well can become much better.' },

      { heading: 'Example' },
      { text: 'Let us try real numbers. We take a rock layer 10 m thick with a permeability of 100 mD, an oil as thin as water, and 50 bar of pressure difference between the edge and the well.' },
      { equation: tex`q = \frac{2\pi k h\,\Delta P}{\mu \ln(r_e/r_w)} \approx 0.0037\ \frac{\text{m}^3}{\text{s}}`, note: 'Here $k = 10^{-13}\\ \\text{m}^2$, $h = 10\\ \\text{m}$, $\\Delta P = 5\\times10^6\\ \\text{Pa}$, $\\mu = 0.001\\ \\text{Pa s}$ and $\\ln(5000) = 8.5$. That is about 320 m³ per day, or about 2000 barrels, at the conditions in the reservoir.' },

      { heading: 'Practice' },
      { check: [
        { question: 'You make the hole of the well twice as wide. Does the flow double?', answer: 'No. The radius is inside the logarithm. $\\ln(5000) = 8.5$ becomes $\\ln(2500) = 7.8$, so the flow grows by only about 9%.' },
        { question: 'The layer is twice as thick. What happens to the flow?', answer: 'It doubles. $h$ is not inside the logarithm.' },
        { question: 'At 20 m from the well the velocity is $U$. What is it at 5 m?', answer: 'Four times larger. The ring is four times smaller and the flow is the same.' },
      ] },
    ],
  });
}
