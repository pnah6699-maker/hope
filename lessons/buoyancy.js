{
  const tex = String.raw;

  // ---------- A block under water, driven by the derivation (3-D) ----------
  const block = {
    caption: 'A block held under water. Longer arrows mean more pressure.',
    smooth: true,
    turn: { yaw: 0.5, pitch: 0.2 },
    draw(ctx, w, h, v, t, c, target, view) {
      ctx.font = 'italic ' + ctx.font.replace('16px', w < 500 ? '16px' : '20px');
      const s = space(ctx, view, w / 2, h * 0.5, h * 0.37), r = 0.42, low = -0.45, high = 0.25, top = 1;
      s.box([-1.15, -0.9, -1.05], [1.15, 0.9, top], c.second, { alpha: 0.14, edge: c.second, width: 1 });
      s.box([-r, -r, low], [r, r, high], oilColour, { alpha: 0.85, edge: c.ink });
      for (const x of [-0.25, 0, 0.25]) {
        const down = 0.3 * v.top, up = 0.55 * v.bottom;
        if (down > 0.02) s.arrow([x, 0, high + 0.04 + down], [x, 0, high + 0.04], c.accent, 4);
        if (up > 0.02) s.arrow([x, 0, low - 0.04 - up], [x, 0, low - 0.04], c.accent, 4);
      }
      if (v.sides > 0.02) for (const side of [-1, 1]) for (const [z, long] of [[0.12, 0.26], [-0.1, 0.34], [-0.32, 0.42]]) {
        s.arrow([side * (r + 0.04 + long * v.sides), 0, z], [side * (r + 0.04), 0, z], c.soft, 3);
      }
      if (v.net > 0.02) s.arrow([0, 0, high + 0.05], [0, 0, high + 0.05 + 0.95 * v.net], c.accent, 10);
      if (target.top) s.text('P₁', [0.25, 0, high + 0.34], c.accent, 20, 0);
      if (target.bottom) s.text('P₂', [0.25, 0, low - 0.5], c.accent, 20, 0);
      if (target.net) s.text('lift', [0, 0, high + 0.7], c.accent, 20, 0, 'left');
      s.render(c.bg);
    },
  };

  // ---------- Oil and gas rising into a trap (2-D) ----------
  const cap = x => 0.3 + 0.62 * (x - 0.5) ** 2 * 2.1; // underside of the sealing rock, as a share of the height
  const drops = Array.from({ length: 34 }, (_, i) => ({ x: 0.04 + ((i * 0.7549) % 1) * 0.92, y: 0.98 + ((i * 0.5698) % 1) * 0.9, gas: i % 3 === 0 }));
  const step = stopwatch();
  let stored = { oil: 0, gas: 0 };
  const trap = {
    caption: 'Green is oil, yellow is gas and blue is water, all inside the pores of the rock. The dark layer on top is a rock that nothing can get through.',
    animate: true,
    controls: [{ id: 'run', label: 'Trap', value: 1, options: [{ value: 1, label: 'Let it fill' }, { value: 0, label: 'Empty it' }] }],
    draw(ctx, w, h, v, t, c) {
      const { dt, again } = step(t);
      if (again || !v.run) stored = { oil: 0, gas: 0 };
      const X = x => x * w, Y = y => y * h, full = stored.oil + stored.gas >= 1;
      const depth = share => 0.3 + 0.27 * Math.cbrt(share) ** 2; // the level reached by a given amount
      const gasTo = stored.gas ? depth(stored.gas) : 0.3, oilTo = stored.oil + stored.gas ? depth(stored.oil + stored.gas) : 0.3;
      ctx.fillStyle = rockColour;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#5cb3c4';
      ctx.globalAlpha = 0.55;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      const pool = (to, colour) => {
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) { const x = i / 80; if (cap(x) <= to) ctx.lineTo(X(x), Y(cap(x))); }
        const half = Math.sqrt(Math.max(0, to - 0.3) / 1.302);
        ctx.lineTo(X(0.5 + half), Y(to)); ctx.lineTo(X(0.5 - half), Y(to));
        ctx.closePath();
        ctx.fillStyle = colour;
        ctx.fill();
      };
      if (oilTo > 0.3) pool(oilTo, oilColour);
      if (gasTo > 0.3) pool(gasTo, '#f2cf3a');
      for (const d of drops) {
        if (v.run && !(full && d.y > 1)) { // once the trap is full, the last drops still rise
          const roof = Math.max(cap(d.x), 0.3) + 0.018;
          if (d.y > roof) d.y -= (d.gas ? 0.2 : 0.11) * dt;
          else { // it has reached the seal: slide up along it to the top
            d.x += Math.sign(0.5 - d.x) * (d.gas ? 0.16 : 0.1) * dt;
            d.y = cap(d.x) + 0.018;
          }
          if (d.y < oilTo - 0.004 || Math.abs(d.x - 0.5) < 0.012) { if (!full) stored[d.gas ? 'gas' : 'oil'] += d.gas ? 0.012 : 0.014; d.y = 1.05 + 0.3 * Math.abs(d.x - 0.5); d.x = 0.04 + ((d.x * 7.31 + 0.37) % 1) * 0.92; }
        } else if (!v.run) d.y = Math.max(d.y, 1.02);
        if (d.y > 1) continue;
        ctx.beginPath(); ctx.arc(X(d.x), Y(d.y), Math.max(4, h * 0.014), 0, 2 * Math.PI);
        ctx.fillStyle = d.gas ? '#f2cf3a' : oilColour;
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let i = 0; i <= 80; i++) ctx.lineTo(X(i / 80), Y(cap(i / 80)));
      ctx.lineTo(w, 0);
      ctx.closePath();
      ctx.fillStyle = '#4b463c';
      ctx.fill();
      ctx.font = ctx.font.replace('16px', w < 500 ? '13px' : '17px');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f3f0e8';
      ctx.fillText('Seal: nothing gets through', w / 2, h * 0.12);
      if (!v.run) return 'The trap is empty.';
      return full ? 'Gas on top, oil in the middle, water at the bottom.' : 'Oil and gas rise through the water until the seal stops them.';
    },
  };

  // ---------- A ball held under water and let go (2-D) ----------
  const watch = stopwatch(); let deep = 0.75, speed = 0;
  const ball = {
    caption: 'A light ball in water. The arrows are the push of the water. They are longer at the bottom of the ball than at the top.',
    animate: true,
    controls: [{ id: 'hold', label: 'Ball', value: 1, options: [{ value: 1, label: 'Hold it down' }, { value: 0, label: 'Let it go' }] }],
    draw(ctx, w, h, v, t, c) {
      const { dt } = watch(t), surface = h * 0.27, r = h * 0.1, float = -0.04;
      for (let i = 0; i < 6; i++) { const d = dt / 6; if (v.hold) { speed = 0; deep += (0.75 - deep) * Math.min(1, 5 * d); } else { const wet = Math.min(1, Math.max(0, (deep + 0.17) / 0.34)); speed += (2.3 - 6 * wet - speed * (0.8 + 2.6 * wet)) * d; deep += speed * d; } }
      const y = surface + deep * h * 0.62, x = w / 2, sea = ctx.createLinearGradient(0, surface, 0, h); sea.addColorStop(0, '#8fd0db'); sea.addColorStop(1, '#0b6b7a');
      ctx.globalAlpha = 0.8; ctx.fillStyle = sea; ctx.beginPath(); ctx.moveTo(0, h); for (let i = 0; i <= 60; i++) { const q = (i / 60) * w; ctx.lineTo(q, surface + 3 * Math.sin(i * 0.5 + t * 2) + 9 * Math.exp(-(((q - x) / (r * 1.6)) ** 2)) * Math.max(-1, Math.min(1, -speed)) * (Math.abs(deep) < 0.35 ? 1 : 0)); } ctx.lineTo(w, h); ctx.fill(); ctx.globalAlpha = 1;
      const shine = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r); shine.addColorStop(0, '#ff9d9d'); shine.addColorStop(1, '#b01624'); ctx.fillStyle = shine; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
      for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, px = x + Math.cos(a) * (r + 4), py = y + Math.sin(a) * (r + 4), long = Math.max(0, py - surface) * 0.16; if (long > 4) arrow(ctx, px + Math.cos(a) * long, py + Math.sin(a) * long, px, py, '#f7c600', 4); }
      if (v.hold) { ctx.fillStyle = c.ink; ctx.fillRect(x - 3, 0, 6, y - r); }
      return v.hold ? 'The water pushes up harder than it pushes down. You must hold the ball.' : Math.abs(speed) > 0.12 ? 'Up it goes!' : 'Now it floats. Only a small part is still under water.';
    },
  };

  addLesson({
    id: 'buoyancy',
    group: 'Fluid mechanics',
    title: 'Buoyancy',
    blocks: [
      { heading: 'The idea' },
      { text: 'Push a ball under water and you can feel it fighting back. Let it go and it jumps out. Nobody is pulling it up, so the water itself must be doing it. But how can water push something <strong>up</strong>?' },
      { text: 'You already have the answer. In the lesson on <a href="#depth">pressure and depth</a> we saw that deeper water pushes harder. The bottom of the ball is a little deeper than the top. So the water pushes up on the bottom a little harder than it pushes down on the top. That small difference is what lifts the ball.' },

      { figure: ball },

      { heading: 'Equation' },
      { build: {
        figure: block,
        steps: [
          { maths: tex`P_1 = \rho_w g h_1`, why: 'The water above pushes down on the top of the block.', set: { top: 1, bottom: 0, sides: 0, net: 0 } },
          { maths: tex`P_2 = \rho_w g h_2`, why: 'The bottom is deeper, so the pressure there is higher. This push points up.', set: { top: 1, bottom: 1, sides: 0, net: 0 } },
          { maths: tex`\text{sides: } 0`, why: 'The pushes on the left and right sides are equal at each depth, so they cancel.', set: { top: 1, bottom: 1, sides: 1, net: 0 } },
          { maths: tex`\begin{aligned} F_b &= (P_2 - P_1)A \\ &= \rho_w g\,(h_2 - h_1)A \end{aligned}`, why: 'Subtract the push down from the push up. What is left is the lift, also called the buoyant force.', set: { top: 0, bottom: 0, sides: 0, net: 1 } },
          { maths: tex`F_b = \rho_w\, g\, V`, why: 'Height times area is the volume of the block. So the lift equals the <strong>weight of the water that the block pushed away</strong>. This is Archimedes’ principle.', set: { top: 0, bottom: 0, sides: 0, net: 1 } },
        ],
      } },
      { text: 'This last line is beautiful, because it says something very simple: the lift is equal to the weight of the water that had to move out of the way.' },
      { text: 'Of course the block has its own weight too, $\\rho g V$, and that pulls it down. So it is a tug of war between the two:' },
      { equation: tex`F_{\text{net}} = (\rho_w - \rho)\, g\, V`, note: 'If the block is less dense than water, the result is positive and it rises. If it is denser, it sinks. Now you know why the block in the <a href="#density">density lesson</a> behaved as it did.' },

      { heading: 'How oil gets trapped' },
      { text: 'Now let us take this underground. Deep rocks are usually full of water. When oil and gas appear in such a rock, they are less dense than the water around them, so they behave like the ball in the pool: they try to move up. They creep from pore to pore, sometimes for millions of years, until they reach a layer of rock that is too tight to pass. There they stop, and more and more of them collect.' },
      { figure: trap },
      { text: 'This place is called a trap, and it is what people are looking for when they drill for oil. Notice that the three fluids always sort themselves in the same order, with no help from anyone: gas on top, then oil, then water. The lightest one simply ends up highest.' },
      { guess: {
        question: 'Guess first: which rises more strongly through water, a drop of oil or a gas bubble of the same size?',
        options: ['The oil', 'The gas', 'Both the same'],
        right: 1,
        explain: 'Both push away the same amount of water, so the lift is the same. But the gas weighs much less, so more of the lift is left over.',
      } },

      { heading: 'Practice' },
      { check: [
        { question: 'Oil has a density of 800 kg/m³ and water 1000 kg/m³. What is the net upward push on 1 m³ of oil in water?', answer: '$F = (1000 - 800) \\times 9.81 \\times 1 = 1962\\ \\text{N}$.' },
        { question: 'Does the lift get stronger when the same block is held deeper?', answer: 'No. Both pressures grow by the same amount, so their difference stays the same.' },
        { question: 'What happens to the lift if the block is the same size but made of iron?', answer: 'The lift is the same, because it pushes away the same water. The iron sinks because its weight is much larger than the lift.' },
      ] },
    ],
  });
}
