{
  const tex = String.raw;

  // ---------- A tank with an inlet and an outlet (3-D) ----------
  let tankSeconds = 0, mass = 50;
  const tank = {
    caption: 'The water in the tank changes only because of the difference between the two pipes.',
    animate: true,
    turn: { yaw: 0.5, pitch: 0.3 },
    controls: [
      { id: 'into', label: 'Mass flowing in', min: 0, max: 10, step: 1, value: 6, unit: 'kg/s' },
      { id: 'out', label: 'Mass flowing out', min: 0, max: 10, step: 1, value: 3, unit: 'kg/s' },
    ],
    draw(ctx, w, h, v, t, c, target, view) {
      const dt = Math.min(Math.max(t - tankSeconds, 0), 0.1);
      if (t < tankSeconds) mass = 50; // the lesson was opened again
      tankSeconds = t;
      mass = Math.min(100, Math.max(0, mass + (v.into - v.out) * dt));
      const s = space(ctx, view, w / 2, h * 0.53, h * 0.32), r = 0.75, level = -r + (2 * r * mass) / 100;
      if (mass > 0.5) s.box([-r, -r, -r], [r, r, level], c.second, { alpha: 0.6, edge: c.second });
      s.box([-r, -r, -r], [r, r, r], null, { edge: c.ink, width: 2 });
      if (v.into) s.arrow([-r - 1.05, 0, r + 0.12], [-r + 0.25, 0, r + 0.12], c.second, 3 + v.into);
      s.keep([-r - 1.05, 0, r + 0.12], [r + 1.1, 0, -r + 0.12]);
      const leaving = mass > 0.5 ? v.out : Math.min(v.out, v.into);
      if (leaving) s.arrow([r, 0, -r + 0.12], [r + 1.1, 0, -r + 0.12], c.accent, 3 + leaving);
      for (let i = 0; i < v.into; i++) { // falling drops
        const fall = (t * 1.1 + i / v.into) % 1;
        s.ball([-r + 0.3, 0.06 * Math.sin(i * 9), r + 0.05 - fall * (r + 0.05 - level)], 0.045, c.second);
      }
      ctx.font = ctx.font.replace('16px', w < 500 ? '14px' : '18px');
      s.text('in', [-r - 1.05, 0, r + 0.12], c.second, 0, -20);
      s.text('out', [r + 1.1, 0, -r + 0.12], c.accent, 0, 20);
      s.render(c.bg);
      const net = target.into - target.out, sign = net > 0 ? '+' : net < 0 ? '−' : '';
      const state = mass >= 100 && net > 0 ? 'the tank is full' : mass <= 0 && net < 0 ? 'the tank is empty' : net > 0 ? 'the mass inside grows' : net < 0 ? 'the mass inside shrinks' : 'nothing changes inside';
      return `${target.into} − ${target.out} = ${sign}${Math.abs(net)} kg/s: ${state}`;
    },
  };

  // ---------- A slice of rock, driven by the derivation (3-D) ----------
  const inside = Array.from({ length: 60 }, (_, i) => [((i * 0.8192) % 1) - 0.5, ((i * 0.671) % 1) - 0.5, ((i * 0.5497) % 1) - 0.5]);
  const slice = {
    caption: 'A thin slice inside a long piece of rock. The dots are the fluid in its pores.',
    animate: true,
    smooth: true,
    turn: { yaw: 0.6, pitch: 0.34 },
    draw(ctx, w, h, v, t, c, target, view) {
      ctx.font = 'italic ' + ctx.font.replace('16px', w < 500 ? '15px' : '19px');
      const s = space(ctx, view, w / 2, h * 0.52, Math.min(h * 0.4, w * 0.14)), r = 0.62, d = 0.55;
      s.box([-2.9, -r, -r], [2.9, r, r], null, { edge: c.soft, width: 1 });
      s.box([-d, -r, -r], [d, r, r], rockColour, { alpha: 0.4, edge: c.ink, width: 2 });
      // The store fills up over a few seconds, then starts again.
      const progress = t ? Math.min(1, (t % 5) / 4) : 1, count = 16 + 40 * v.store * progress;
      inside.forEach(([x, y, z], i) => {
        const alpha = Math.min(1, Math.max(0, count - i));
        if (alpha > 0) s.ball([x * 1.85 * d, y * 1.8 * r, z * 1.8 * r], 0.055, c.second, alpha);
      });
      if (v.into > 0.05) {
        s.arrow([-2.4, 0, 0], [-d - 0.08, 0, 0], c.second, 9 * v.into);
        s.text('(ρq) at x', [-1.6, 0, 0], c.second, 0, -24);
      }
      if (v.out > 0.05) {
        s.arrow([d + 0.08, 0, 0], [d + 1.1, 0, 0], c.accent, 5 * v.out);
        s.text('(ρq) at x + dx', [1.75, 0, 0], c.accent, 0, -24);
      }
      s.text('dx', [0, r * s.front.y, -r], c.ink, 0, 17);
      s.text('A', [-d, 0, r], c.ink, 0, -14);
      s.render(c.bg);
    },
  };

  // ---------- Is the slice filling or emptying? (2-D) ----------
  const along = {
    caption: 'The curve is the mass flow at each place in the rock. Move the slice and compare what enters with what leaves.',
    smooth: true,
    grab: [0.12, 0.89],
    controls: [{ id: 'x', label: 'Position of the slice', min: 0, max: 80, step: 1, value: 14, unit: 'm' }],
    draw(ctx, w, h, v, t, c, target) {
      const small = w < 500, left = w * 0.07, right = w * 0.96, base = h * 0.62, top = h * 0.1, dx = 14;
      const flow = x => 1 + 0.55 * Math.sin((2 * Math.PI * x) / 94);
      const X = x => left + (x / 94) * (right - left), Y = f => base - (f / 1.6) * (base - top);
      ctx.font = ctx.font.replace('16px', small ? '13px' : '16px');
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f7c600';
      ctx.globalAlpha = 0.35;
      ctx.fillRect(X(v.x), top, X(dx) - X(0), base - top);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i <= 94; i++) ctx.lineTo(X(i), Y(flow(i)));
      ctx.stroke();
      ctx.fillStyle = c.ink;
      ctx.fillRect(left, base, right - left, 2);
      ctx.fillRect(left, top, 2, base - top);
      ctx.textAlign = 'left';
      ctx.fillText('Mass flow, ρU', left + 10, top - 6);
      ctx.textAlign = 'right';
      ctx.fillText('x', right, base + 14);
      const a = flow(v.x), b = flow(v.x + dx);
      for (const [x, f, colour] of [[v.x, a, c.second], [v.x + dx, b, c.accent]]) {
        ctx.fillStyle = colour;
        ctx.fillRect(X(x) - 2, Y(f), 4, base - Y(f));
        ctx.beginPath(); ctx.arc(X(x), Y(f), 6, 0, 2 * Math.PI); ctx.fill();
      }
      // The slice drawn below, with an arrow for each side.
      const y = h * 0.83, size = h * 0.11, mid = (X(v.x) + X(v.x + dx)) / 2, half = (X(dx) - X(0)) / 2, unit = w * 0.085;
      ctx.fillStyle = rockColour;
      ctx.fillRect(mid - half, y - size, 2 * half, 2 * size);
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(mid - half, y - size, 2 * half, 2 * size);
      arrow(ctx, mid - half - unit * a * 0.6, y, mid - half + unit * a * 0.4, y, '#0b6b7a', 5);
      arrow(ctx, mid + half - unit * b * 0.4, y, mid + half + unit * b * 0.6, y, '#c8202f', 5);
      const change = flow(target.x + dx) - flow(target.x);
      if (Math.abs(change) < 0.03) return 'The same mass enters and leaves: the slice does not change.';
      return change > 0 ? 'The curve goes up: more leaves than enters, so the slice is losing mass.' : 'The curve goes down: more enters than leaves, so the slice is gaining mass.';
    },
  };

  addLesson({
    id: 'mass-balance',
    group: 'Porous media',
    title: 'Mass balance',
    needs: ['derivative'],
    blocks: [
      { heading: 'The idea' },
      { text: 'Think of your bank account. If 600 comes in and 300 goes out, you have 300 more than before. Money does not appear from nowhere, and it does not vanish. Mass works in the same way. If 6 kg of water runs into a tank every second and 3 kg runs out, the tank gains 3 kg every second. There is simply no other place for it to go.' },
      { figure: tank },
      { equation: tex`\text{in} - \text{out} = \text{change inside}`, note: 'This is the whole idea. The rest of the lesson writes the same sentence for a piece of rock.' },

      { heading: 'Equation' },
      { text: 'Now we do the same with rock. Imagine fluid moving through a long piece of rock from left to right. We choose one thin slice of it and stand there like a doorkeeper, counting every kilogram that enters and every kilogram that leaves. The slice begins at $x$ and has the thickness $dx$. From the lesson on <a href="#flow-rate">flow rate</a> we know that the mass passing each second is $\\rho q$.' },
      { build: {
        figure: slice,
        steps: [
          { maths: tex`\text{in} = (\rho q)_x`, why: 'This much mass enters through the left face every second.', set: { into: 1, out: 0, store: 0 } },
          { maths: tex`\text{out} = (\rho q)_{x+dx}`, why: 'This much leaves through the right face. It does not have to be the same amount.', set: { into: 1, out: 1, store: 0 } },
          { maths: tex`\text{change inside} = A\,\phi\,dx\,\frac{\partial \rho}{\partial t}`, why: 'The space for fluid in the slice is the pore volume, $\\phi A\\,dx$. That space is fixed, so the only way to hold more mass is to become denser. $\\partial\\rho/\\partial t$ is how fast the density rises.', set: { into: 1, out: 1, store: 1 } },
          { maths: tex`(\rho q)_x - (\rho q)_{x+dx} = A\,\phi\,dx\,\frac{\partial \rho}{\partial t}`, why: 'In minus out equals the change inside.', set: { into: 1, out: 1, store: 1 } },
          { maths: tex`-\frac{\partial (\rho q)}{\partial x} = A\,\phi\,\frac{\partial \rho}{\partial t}`, why: 'Divide by $dx$. On the left is now “start minus end, over the distance”. That is a slope with its sign flipped, so a minus appears.', set: { into: 1, out: 1, store: 1 } },
          { maths: tex`\frac{\partial (\rho U)}{\partial x} = -\phi\,\frac{\partial \rho}{\partial t}`, why: 'Divide by $A$ and use $U = q/A$. This is the mass balance, also called the continuity equation.', set: { into: 1, out: 1, store: 1 } },
        ],
      } },

      { heading: 'What it says' },
      { text: 'The last line looks difficult, but read it slowly. The left side asks one question: does the flow get stronger as I move along the rock? Suppose it does. Then every slice sends out more than it gets. Where does the extra come from? It can only come from the slice itself, so the fluid inside gets thinner, and its density goes down. “Flow goes up, density goes down” is all that the minus sign is telling you. Move the slice along the curve and check it.' },
      { figure: along },
      { guess: {
        question: 'Guess first: the same mass flow passes every point of the rock. What happens to the density at each point over time?',
        options: ['It falls', 'It stays the same', 'It rises'],
        right: 1,
        explain: 'The curve is flat, so its slope is zero. Then $\\partial\\rho/\\partial t$ is zero too. This is called <strong>steady state</strong>: fluid keeps moving, but nothing changes with time.',
      } },

      { heading: 'Practice' },
      { check: [
        { question: 'A slice of rock receives 5 kg/s and sends out 7 kg/s. What happens inside?', answer: 'It loses 2 kg every second, so the fluid inside becomes less dense.' },
        { question: 'Why does the porosity $\\phi$ appear in the equation?', answer: 'Fluid can only be stored in the pores. The rest of the slice is solid grain.' },
        { question: 'How can a slice of rock lose mass if its pores stay completely full?', answer: 'The fluid expands a little. The same pore space then holds fewer kilograms. The next lesson is about that.' },
      ] },
    ],
  });
}
