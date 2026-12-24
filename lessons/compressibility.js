{
  const tex = String.raw;

  // ---------- Oil squeezed out of a full tank when the pressure falls (3-D) ----------
  const fluids = [
    { value: 0.00015, label: 'Oil', colour: oilColour, name: 'oil' },
    { value: 0.000045, label: 'Water', colour: '#2f93a3', name: 'water' },
  ];
  const spill = {
    caption: 'The big tank holds 1000 litres and starts at 300 bar. The jar catches what no longer fits. The jar is drawn much bigger than it really is.',
    smooth: true,
    turn: { yaw: 0.45, pitch: 0.3 },
    controls: [
      { id: 'c', label: 'Fluid', value: 0.00015, options: fluids },
      { id: 'pressure', label: 'Pressure', min: 100, max: 300, step: 10, value: 300, unit: 'bar' },
    ],
    draw(ctx, w, h, v, t, c, target, view) {
      const fluid = fluids.find(f => f.value === target.c), out = 1000 * v.c * (300 - v.pressure);
      const s = space(ctx, view, w * 0.5, h * 0.58, Math.min(h * 0.33, w * 0.165));
      const r = 0.8, cx = -0.75, jx = 1.55, jar = 1.45, level = (jar * out) / 35;
      s.box([cx - r, -r, -r], [cx + r, r, r], fluid.colour, { alpha: 0.75, edge: c.ink });
      // The spout from the tank to the jar.
      s.line([cx + r, 0, r - 0.12], [jx, 0, r - 0.12], c.ink, 6);
      if (out > 0.05) s.line([jx, 0, r - 0.12], [jx, 0, -r + level], fluid.colour, 3);
      s.tube(jx, 0, -r, -r + jar, 0.42, { level: -r + level, fill: fluid.colour, edge: c.ink, width: 2 });
      s.keep([cx, 0, r + 0.85]);
      // Arrows pressing on the tank: longer for a higher pressure.
      const long = 0.75 * (v.pressure / 300);
      for (const [x, y] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) s.arrow([cx + x, y, r + 0.06 + long], [cx + x, y, r + 0.06], c.accent, 4);
      ctx.font = ctx.font.replace('16px', w < 500 ? '14px' : '18px');
      s.text('1000 litres', [cx, 0, 0], c.ink);
      const litres = 1000 * target.c * (300 - target.pressure);
      if (Math.sin(view.yaw) < 0.8) s.text(`${litres.toFixed(1)} L`, [jx, 0, -r], c.ink, 0, 26);
      s.render(c.bg);
      return litres ? `Pressure down by ${300 - target.pressure} bar: ${litres.toFixed(1)} litres of ${fluid.name} are pushed out` : 'At 300 bar the fluid just fits. Lower the pressure.';
    },
  };

  // ---------- A piston, driven by the derivation (2-D) ----------
  const crowd = Array.from({ length: 60 }, (_, i) => [(i * 0.7549 + 0.2) % 1, (i * 0.5698 + 0.1) % 1]);
  const piston = {
    caption: 'The amount of fluid never changes. The squeeze is drawn much bigger than for a real liquid.',
    smooth: true,
    draw(ctx, w, h, v, t, c, target) {
      const small = w < 500;
      ctx.font = 'italic ' + ctx.font.replace('16px', small ? '16px' : '20px');
      ctx.textBaseline = 'middle';
      const base = h * 0.93, full = h * 0.62, wide = Math.min(w * 0.26, h * 0.5) * v.volume, left = w / 2 - wide / 2;
      const y = base - full * (1 - 0.28 * v.press), high = base - full;
      ctx.fillStyle = c.second;
      ctx.globalAlpha = 0.2 + 0.14 * v.press;
      ctx.fillRect(left, y, wide, base - y);
      ctx.globalAlpha = 1;
      const count = Math.round(30 * v.volume);
      for (let i = 0; i < Math.min(60, count); i++) {
        ctx.beginPath();
        ctx.arc(left + 8 + crowd[i][0] * (wide - 16), y + 8 + crowd[i][1] * (base - y - 16), 4, 0, 2 * Math.PI);
        ctx.fill();
      }
      if (v.press > 0.02) {
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(left + 2, high, wide - 4, y - high);
        ctx.setLineDash([]);
        ctx.fillStyle = c.accent;
        ctx.textAlign = 'left';
        ctx.globalAlpha = Math.min(1, v.press);
        ctx.fillText(target.volume === 2 ? '2 ΔV' : 'ΔV', left + wide + 12, (y + high) / 2);
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(left - 2, h * 0.16); ctx.lineTo(left - 2, base + 2); ctx.lineTo(left + wide + 2, base + 2); ctx.lineTo(left + wide + 2, h * 0.16);
      ctx.stroke();
      ctx.fillStyle = c.soft;
      ctx.fillRect(left + 1, y - h * 0.045, wide - 2, h * 0.045);
      const push = h * (0.07 + 0.1 * v.press), n = target.volume === 2 ? 6 : 3;
      for (let i = 0; i < n; i++) {
        const x = left + ((i + 0.5) / n) * wide;
        arrow(ctx, x, y - h * 0.055 - push, x, y - h * 0.055, c.accent, 3.5);
      }
      ctx.fillStyle = c.ink;
      ctx.textAlign = 'right';
      ctx.fillText(target.volume === 2 ? '2V' : 'V', left - 14, (y + base) / 2);
      ctx.fillText(target.press ? 'P + ΔP' : 'P', left - 14, y - h * 0.1);
      if (v.density > 0.02) {
        ctx.globalAlpha = v.density;
        ctx.textAlign = 'left';
        ctx.fillStyle = c.second;
        ctx.fillText(target.press ? 'ρ goes up' : 'ρ', left + wide + 12, (y + base) / 2);
        ctx.globalAlpha = 1;
      }
    },
  };

  // ---------- Water, oil and gas under the same pressure (3-D) ----------
  const three = [['water', '#2f93a3', p => Math.exp(-0.000045 * (p - 100))], ['oil', oilColour, p => Math.exp(-0.00015 * (p - 100))], ['gas', '#e0a92e', p => 100 / p]];
  const compare = {
    caption: 'The same volume of water, oil and gas at 100 bar. Now squeeze all three. This picture is true to scale. (The gas follows the simple rule for gases.)',
    smooth: true,
    turn: { yaw: 0.35, pitch: 0.24 },
    controls: [{ id: 'p', label: 'Pressure', min: 100, max: 400, step: 10, value: 200, unit: 'bar' }],
    draw(ctx, w, h, v, t, c, target, view) {
      const s = space(ctx, view, w / 2, h * 0.53, Math.min(h * 0.4, w * 0.2)), low = -0.9, tall = 1.35;
      ctx.font = ctx.font.replace('16px', w < 500 ? '13px' : '17px');
      three.forEach(([name, colour, share], i) => {
        const x = (i - 1) * 1.4, level = low + tall * share(v.p), push = 0.12 + 0.3 * (v.p / 400);
        s.tube(x, 0, low, low + tall + 0.12, 0.48, { level, fill: colour, edge: c.ink, width: 2 });
        s.tube(x, 0, level, level + 0.07, 0.47, { level: level + 0.07, fill: c.soft });
        for (const y of [-0.2, 0.2]) s.arrow([x + y, 0, level + 0.1 + push], [x + y, 0, level + 0.1], c.accent, 4);
        s.text(`${name}: ${(100 * share(target.p)).toFixed(1)}%`, [x, 0, low], c.ink, 0, 26);
      });
      s.keep([0, 0, low + tall + 0.6]);
      s.render(c.bg);
      return `At ${target.p} bar the water keeps ${(100 * three[0][2](target.p)).toFixed(1)}% of its volume, the oil ${(100 * three[1][2](target.p)).toFixed(1)}% and the gas ${(100 * three[2][2](target.p)).toFixed(0)}%`;
    },
  };

  // ---------- The rock above squeezes the pores (3-D) ----------
  const sponge = {
    caption: 'A piece of reservoir rock with oil in its pores. The weight of the rock above never changes. When the oil pressure falls, the grains are pushed closer together and oil leaves through the pipe. The movement is drawn much bigger than it is.',
    smooth: true,
    turn: { yaw: 0.45, pitch: 0.22 },
    controls: [{ id: 'p', label: 'Pressure of the oil', min: 100, max: 300, step: 10, value: 300, unit: 'bar' }],
    draw(ctx, w, h, v, t, c, target, view) {
      const lost = (300 - v.p) / 200, tall = 1.5 * (1 - 0.13 * lost), s = space(ctx, view, w * 0.44, h * 0.56, Math.min(h * 0.38, w * 0.22)), low = -0.85, r = 0.25;
      for (let i = 0; i < 27; i++) s.ball([((i % 3) - 1) * 0.5, ((Math.floor(i / 3) % 3) - 1) * 0.5, low + (tall * (Math.floor(i / 9) + 0.5)) / 3], r, rockColour);
      s.box([-0.76, -0.76, low], [0.76, 0.76, low + tall], oilColour, { alpha: 0.2 + 0.08 * (1 - lost), edge: c.ink });
      s.box([-0.85, -0.85, low + tall], [0.85, 0.85, low + tall + 0.14], '#6b6455', { edge: c.ink });
      for (const [x, y] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) s.arrow([x, y, low + tall + 0.62], [x, y, low + tall + 0.17], c.ink, 7);
      const up = 0.42 * (v.p / 300); for (const x of [-0.25, 0.25]) s.arrow([x, 0, low + tall - 0.04 - up], [x, 0, low + tall - 0.04], c.accent, 5);
      s.line([0.76, 0, low + 0.12], [1.35, 0, low + 0.12], c.ink, 6);
      s.tube(1.55, 0, low, low + 1.35, 0.22, { level: low + 0.04 + 1.15 * lost, fill: oilColour, edge: c.ink, width: 2 });
      s.keep([0, 0, low + tall + 0.85], [1.55, 0, low - 0.15]);
      ctx.font = ctx.font.replace('16px', w < 500 ? '13px' : '16px'); s.text('weight of the rock above', [0, 0, low + tall + 0.62], c.ink, 0, -13); s.text('oil pushed out', [1.55, 0, low], c.ink, 0, 20);
      s.render(c.bg);
      return target.p === 300 ? 'At 300 bar the oil helps to carry the weight. Lower its pressure.' : `The oil pressure fell by ${300 - target.p} bar, so the grains must carry more of the weight`;
    },
  };

  addLesson({
    id: 'compressibility',
    group: 'Porous media',
    title: 'Compressibility',
    needs: ['derivative'],
    blocks: [
      { heading: 'The idea' },
      { text: 'Here is something strange. Take a reservoir that is closed on all sides. Nobody is pumping anything into it. Yet when you drill a hole, oil comes out. What is pushing it?' },
      { text: 'The oil is pushing itself. Far below the ground it is under an enormous pressure, so it is squeezed, a little like a spring. In the lesson on <a href="#density">density</a> we said that liquids hardly get smaller when you squeeze them. But “hardly” is not “never”, and here that small difference is what matters.' },
      { text: 'When the well is opened, the pressure in the rock goes down. Now the oil is squeezed less, so it gets a tiny bit bigger. But the pores are already full! The part that no longer fits has to go somewhere, and it goes into the well. Lower the pressure below and watch the jar.' },
      { figure: spill },
      { text: 'Only about 3% comes out this way, even when the pressure drops a lot. That may sound disappointing. But 3% of a whole oil field can be millions of barrels. It also explains why the pressure in a reservoir falls while it is producing, and why people later push water in to keep it up.' },

      { heading: 'Equation' },
      { text: 'We need a number that says how easily something can be squeezed. It is called the <strong>compressibility</strong>, and its letter is $c$. A steel ball has a very small $c$. A gas has a large one.' },
      { build: {
        figure: piston,
        steps: [
          { maths: tex`P,\ V`, why: 'Start with a volume $V$ of fluid under a pressure $P$.', set: { press: 0, volume: 1, density: 0 } },
          { maths: tex`\Delta V \propto -\Delta P`, why: 'Push harder and the volume shrinks. Pressure goes up while volume goes down, so the signs are opposite.', set: { press: 1, volume: 1, density: 0 } },
          { maths: tex`\Delta V \propto -V\,\Delta P`, why: 'Take twice as much fluid. The same squeeze removes twice the volume.', set: { press: 1, volume: 2, density: 0 } },
          { maths: tex`c = -\frac{1}{V}\,\frac{\partial V}{\partial P}`, why: 'So divide by $V$. What is left belongs to the fluid: the share of its volume it loses for each unit of pressure. The minus sign makes $c$ a positive number.', set: { press: 1, volume: 1, density: 0 } },
          { maths: tex`c = \frac{1}{\rho}\,\frac{\partial \rho}{\partial P}`, why: 'The mass stays the same, so when the volume shrinks by 1%, the density grows by about 1%. We can use density instead of volume, and the minus sign goes away.', set: { press: 1, volume: 1, density: 1 } },
          { maths: tex`\frac{\partial \rho}{\partial t} = c\,\rho\,\frac{\partial P}{\partial t}`, why: 'If the pressure changes with time, the density follows it. This is useful because pressure is easy to measure in a well, and density is not.', set: { press: 1, volume: 1, density: 1 } },
        ],
      } },

      { heading: 'Examples' },
      { figure: compare },
      { steps: [
        { maths: tex`c_{\text{water}} \approx 0.000045\ \text{per bar}`, why: 'Very stiff. 100 bar shrinks water by less than half a percent.' },
        { maths: tex`c_{\text{oil}} \approx 0.00015\ \text{per bar}`, why: 'A typical value for oil with all its gas still dissolved. It is about three times easier to squeeze than water.' },
        { maths: tex`c_{\text{gas}} \approx \frac{1}{P}`, why: 'Gas is much softer. At 100 bar this is about 0.01 per bar, so the simple liquid equations do not work for it.' },
      ] },
      { guess: {
        question: 'Guess first: the pressure in 1000 litres of water falls by 100 bar. How much water is pushed out?',
        options: ['About 4.5 litres', 'About 45 litres', 'About 450 litres'],
        right: 0,
        explain: '$\\Delta V = c\\,V\\,\\Delta P = 0.000045 \\times 1000 \\times 100 = 4.5$ litres.',
      } },

      { heading: 'The rock helps too' },
      { text: 'There is a second helper that people often forget: the rock. The rock above is very heavy, and part of that weight is carried by the fluid in the pores. When the fluid pressure goes down, the grains have to carry more, and the pores get squeezed a little, like a wet sponge in your hand. This pushes out some more fluid. So for a real reservoir we add up everything that helps:' },
      { figure: sponge },
      { equation: tex`c = c_o S_o + c_w S_{wc} + c_f`, note: '$S_o$ and $S_{wc}$ are the shares of the pore space filled with oil and with water. $c_f$ is for the rock.' },

      { heading: 'Practice' },
      { check: [
        { question: 'Oil with $c = 0.00015$ per bar fills 2000 m³ of pores. The pressure falls by 50 bar. How much oil is pushed out?', answer: '$\\Delta V = c V \\Delta P = 0.00015 \\times 2000 \\times 50 = 15\\ \\text{m}^3$.' },
        { question: 'Why is there a minus sign in $c = -\\frac{1}{V}\\frac{\\partial V}{\\partial P}$ but not in the version with density?', answer: 'Volume goes down when pressure goes up. Density goes up when pressure goes up.' },
        { question: 'What would happen if a liquid had a compressibility of exactly zero?', answer: 'It would not expand at all, so a closed reservoir could not push any of it out.' },
      ] },
    ],
  });
}
