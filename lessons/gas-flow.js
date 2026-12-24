{
  const tex = String.raw;

  // ---------- Equal masses of gas growing along a rock (3-D) ----------
  const step = stopwatch();
  let gone = 0;
  const packets = {
    caption: 'Every slice holds the same mass of gas and is drawn with the same number of dots. The pressure falls from left to right.',
    animate: true,
    smooth: true,
    turn: { yaw: 0.35, pitch: 0.25 },
    draw(ctx, w, h, v, t, c, target, view) {
      ctx.font = 'italic ' + ctx.font.replace('16px', w < 500 ? '15px' : '19px');
      const s = space(ctx, view, w / 2, h * 0.5, Math.min(h * 0.4, w * 0.155)), L = 2.6, r = 0.55, p1 = 5, p2 = 1;
      const P = f => Math.sqrt(p1 * p1 - (p1 * p1 - p2 * p2) * f); // from the equation of this lesson
      // Mass between the inlet and f is the sum of P along the way. Find the place where a given mass is reached.
      const table = [0];
      for (let i = 1; i <= 200; i++) table.push(table[i - 1] + P((i - 0.5) / 200) / 200);
      const all = table[200], place = m => {
        const i = Math.max(1, table.findIndex(k => k >= m));
        return m >= all ? 1 : (i - 1 + (m - table[i - 1]) / (table[i] - table[i - 1])) / 200;
      };
      const n = 9, one = all / n;
      gone = (gone + step(t).dt * 0.35) % 2;
      s.box([-L, -r, -r], [L, r, r], rockColour, { alpha: 0.16, edge: c.ink });
      for (let k = -2; k < n; k++) {
        const from = (k + gone) * one, to = from + one;
        if (to <= 0 || from >= all) continue;
        const a = -L + 2 * L * place(Math.max(0, from)), b = -L + 2 * L * place(Math.min(all, to));
        if (((k % 2) + 2) % 2 === 0 && b - a > 0.01) s.box([a, -r, -r], [b, r, r], '#e0a92e', { alpha: 0.28 });
        for (let i = 0; i < 14; i++) {
          const m = from + ((i * 0.8192) % 1) * one;
          if (m > 0 && m < all) s.ball([-L + 2 * L * place(m), (((i * 0.671) % 1) - 0.5) * 1.8 * r, (((i * 0.5497) % 1) - 0.5) * 1.8 * r], 0.045, '#d3891c');
        }
      }
      s.arrow([-L - 0.65, 0, 0], [-L - 0.08, 0, 0], c.accent, 4);
      s.arrow([L + 0.08, 0, 0], [L + 0.08 + 1.15, 0, 0], c.accent, 4);
      s.text('P₁ high', [-L, 0, r], c.ink, 0, -15);
      s.text('P₂ low', [L, 0, r], c.ink, 0, -15);
      s.keep([-L - 0.65, 0, 0], [L + 1.2, 0, 0]);
      s.render(c.bg);
    },
  };

  // ---------- Pressure and velocity along the rock, for gas and liquid (2-D) ----------
  const lines = {
    caption: 'Left: the pressure along the rock. Right: the velocity along the rock, compared with the velocity at the inlet.',
    smooth: true,
    controls: [{ id: 'p1', label: 'Pressure at the inlet', min: 2, max: 10, step: 1, value: 6, unit: 'bar' }],
    draw(ctx, w, h, v, t, c, target) {
      const small = w < 500, base = h * 0.84, top = h * 0.16, wide = w * 0.36, p2 = 1;
      ctx.font = ctx.font.replace('16px', small ? '12px' : '16px');
      ctx.textBaseline = 'middle';
      const gas = f => Math.sqrt(v.p1 ** 2 - (v.p1 ** 2 - p2 ** 2) * f), liquid = f => v.p1 - (v.p1 - p2) * f;
      const plot = (left, title, most, curves) => {
        ctx.fillStyle = c.ink;
        ctx.fillRect(left, top, 2, base - top);
        ctx.fillRect(left, base, wide, 2);
        ctx.textAlign = 'left';
        ctx.fillText(title, left, top - 16);
        ctx.textAlign = 'center';
        ctx.fillText('inlet', left + 14, base + 15);
        ctx.fillText('outlet', left + wide - 10, base + 15);
        for (const [f, colour] of curves) {
          ctx.strokeStyle = colour;
          ctx.lineWidth = 4;
          ctx.beginPath();
          for (let i = 0; i <= 60; i++) ctx.lineTo(left + (i / 60) * wide, base - (f(i / 60) / most) * (base - top));
          ctx.stroke();
        }
      };
      const amber = '#d3891c';
      plot(w * 0.08, 'Pressure', 10.5, [[liquid, c.second], [gas, amber]]);
      plot(w * 0.57, 'Velocity', 10.5, [[() => 1, c.second], [f => v.p1 / gas(f), amber]]);
      ctx.textAlign = 'left';
      ctx.fillStyle = amber;
      ctx.fillText('gas', w * 0.27, base - (gas(0.55) / 10.5) * (base - top) - 14);
      ctx.fillStyle = c.second;
      ctx.fillText('liquid', w * 0.14, base - (liquid(0.25) / 10.5) * (base - top) + 20);
      return `The gas leaves ${target.p1} times faster than it enters. The liquid keeps its velocity.`;
    },
  };

  // ---------- How the flow grows with the inlet pressure (2-D) ----------
  const growth = {
    caption: 'The flow, measured at the outlet, when the outlet stays at 1 bar. Both start at 1 for an inlet of 2 bar.',
    smooth: true,
    grab: [0.09, 0.95],
    controls: [{ id: 'p', label: 'Pressure at the inlet', min: 1, max: 10, step: 0.5, value: 5, unit: 'bar' }],
    draw(ctx, w, h, v, t, c, target) {
      const left = w * 0.09, right = w * 0.95, base = h * 0.87, top = h * 0.06, X = p => left + ((p - 1) / 9) * (right - left), Y = q => base - (q / 34) * (base - top), gas = p => (p * p - 1) / 3, liquid = p => p - 1, amber = '#d3891c';
      ctx.fillStyle = c.ink; ctx.fillRect(left, base, right - left, 2); ctx.fillRect(left, top, 2, base - top); ctx.font = ctx.font.replace('16px', w < 500 ? '13px' : '16px'); ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; for (const p of [1, 4, 7, 10]) ctx.fillText(p + ' bar', Math.min(right - 14, X(p)), base + 15);
      ctx.textAlign = 'left'; ctx.fillText('flow', left + 7, top + 6);
      for (const [f, colour, name] of [[liquid, c.second, 'liquid'], [gas, amber, 'gas']]) { ctx.strokeStyle = colour; ctx.lineWidth = 5; ctx.beginPath(); for (let i = 0; i <= 80; i++) { const p = 1 + (9 * i) / 80; ctx.lineTo(X(p), Y(f(p))); } ctx.stroke(); ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(X(v.p), Y(f(v.p)), 8, 0, 2 * Math.PI); ctx.fill(); ctx.textAlign = 'right'; ctx.fillText(name, X(8.6), Y(f(8.6)) - 17); }
      return `Inlet at ${target.p} bar: liquid flow ${+liquid(target.p).toFixed(1)}, gas flow ${+gas(target.p).toFixed(1)}`;
    },
  };

  addLesson({
    id: 'gas-flow',
    group: 'Porous media',
    title: 'Gas flow',
    needs: ['derivative', 'integral'],
    blocks: [
      { heading: 'The idea' },
      { text: 'Watch a bubble in a glass of lemonade. It is tiny at the bottom, and as it rises it gets bigger. The gas inside is the same all the time. It grows because the pressure around it gets lower. Gas in a rock does the same. On its way to the well the pressure keeps falling, so the gas keeps swelling.' },
      { figure: packets },
      { text: 'This makes counting tricky. If one litre of gas enters the rock, several litres may come out at the other end, although nothing was added. So litres are not a fair way to count. Kilograms are. The <strong>mass</strong> that goes in is the same as the mass that comes out, and that is what we use. Because the gas takes more and more room, it also has to run faster and faster.' },

      { heading: 'Equation' },
      { steps: [
        { maths: tex`\rho = \frac{\rho_b}{P_b}\,P`, why: 'For a simple gas at a steady temperature, twice the pressure means twice the density. $P_b$ and $\\rho_b$ are the pressure and density at the outlet, where we measure the gas.' },
        { maths: tex`U = -\frac{k}{\mu}\,\frac{dP}{dx}`, why: '<a href="#darcy">Darcy’s law</a> still works at every single point.' },
        { maths: tex`\rho\,U = -\frac{\rho_b}{P_b}\,\frac{k}{\mu}\;P\,\frac{dP}{dx}`, why: 'Multiply the two. This is the mass that crosses each square metre every second, so it is the same everywhere.' },
        { maths: tex`P\,\frac{dP}{dx} = \frac{1}{2}\,\frac{d(P^2)}{dx}`, why: 'A small trick. If $P$ changes a little, $P^2$ changes by $2P$ times as much.' },
        { maths: tex`\frac{d(P^2)}{dx} = \text{constant}`, why: 'So for gas it is not $P$ but $P^2$ that falls in a straight line.' },
        { maths: tex`q_b = \frac{k A\,(P_1^2 - P_2^2)}{2\,\mu L\, P_b}`, why: 'Add it up along the rock. $q_b$ is the flow rate measured at the outlet pressure $P_b$.' },
      ] },
      { figure: lines },
      { text: 'Compare the two curves on the left. The liquid loses its pressure evenly, a straight line from start to end. The gas loses only a little in the beginning and most of it at the end. Near the outlet the gas is thin and fast, and pushing something faster takes more pressure.' },

      { heading: 'Gas and liquid' },
      { guess: {
        question: 'Guess first: the outlet is at 1 bar. You raise the inlet from 3 bar to 5 bar. How much more gas flows, measured at the outlet?',
        options: ['2 times more', '3 times more', '4 times more'],
        right: 1,
        explain: 'Use the squares: $5^2 - 1^2 = 24$ and $3^2 - 1^2 = 8$. So you get $24/8 = 3$ times more. A liquid would give only $(5-1)/(3-1) = 2$ times more.',
      } },
      { figure: growth },
      { text: 'Two honest warnings. First, at high pressure a real gas does not follow the simple rule “twice the pressure, twice the density” exactly, so engineers add a correction. Second, right next to a gas well the gas can move so fast that Darcy’s law itself needs an extra term.' },

      { heading: 'Practice' },
      { check: [
        { question: 'Why do we count mass instead of volume for gas?', answer: 'The volume changes with pressure on the way through the rock. The mass that enters is the mass that leaves.' },
        { question: 'Where in the rock does the gas move fastest?', answer: 'At the outlet. The pressure is lowest there, so the gas has swollen the most.' },
        { question: 'Gas flows from 4 bar to 2 bar. What is the pressure in the middle of the rock?', answer: '$P^2$ falls in a straight line, so in the middle $P^2 = (16 + 4)/2 = 10$, and $P = \\sqrt{10} \\approx 3.2$ bar. For a liquid it would be 3 bar.' },
      ] },
    ],
  });
}
