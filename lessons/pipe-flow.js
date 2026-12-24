{
  const tex = String.raw;

  // ---------- Forces on the fluid in a pipe, driven by the derivation (3-D) ----------
  const inside = {
    caption: 'A see-through pipe. The red part is a core of fluid in the middle of it.',
    smooth: true,
    turn: { yaw: 0.6, pitch: 0.25 },
    draw(ctx, w, h, v, t, c, target, view) {
      ctx.font = 'italic ' + ctx.font.replace('16px', w < 500 ? '16px' : '20px');
      const s = space(ctx, view, w / 2, h * 0.5, Math.min(h * 0.42, w * 0.16)), R = 0.8, L = 2, r = R * v.core;
      s.pipe(-L, L, 0, 0, R, c.second, { alpha: 0.07 });
      s.ring(-L, 0, 0, R, c.ink); s.ring(L, 0, 0, R, c.ink);
      const lid = x => Array.from({ length: 18 }, (_, i) => [x, r * Math.cos((i * Math.PI) / 9), r * Math.sin((i * Math.PI) / 9)]);
      if (v.push > 0.02) {
        s.pipe(-L, L, 0, 0, r, c.accent, { alpha: 0.2 * v.push });
        for (const x of [-L, L]) s.face(lid(x), c.accent, { alpha: 0.35 * v.push, edge: c.accent });
        for (const [y, z] of [[0, 0], [0.5 * r, 0.5 * r], [-0.5 * r, -0.5 * r], [0.5 * r, -0.5 * r], [-0.5 * r, 0.5 * r]]) {
          s.arrow([-L - 0.75 * v.push, y, z], [-L - 0.04, y, z], c.accent, 4);
        }
      }
      if (v.drag > 0.02) {
        for (const x of [-1.2, 0, 1.2]) for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + 0.6, y = (r + 0.03) * Math.cos(a), z = (r + 0.03) * Math.sin(a);
          s.arrow([x + 0.35 * v.drag, y, z], [x - 0.35 * v.drag, y, z], c.ink, 3.5);
        }
      }
      if (v.profile > 0.02) {
        const reach = q => -L + 2.9 * v.profile * (1 - q * q); // a parabola: fastest in the middle, zero at the wall
        for (let k = 1; k <= 6; k++) s.ring(reach(k / 6), 0, 0, (R * k) / 6, c.second, 2);
        for (let i = 0; i < 4; i++) {
          const cos = Math.cos((i * Math.PI) / 2), sin = Math.sin((i * Math.PI) / 2);
          for (let k = 0; k < 6; k++) s.line([reach(k / 6), (R * k * cos) / 6, (R * k * sin) / 6], [reach((k + 1) / 6), (R * (k + 1) * cos) / 6, (R * (k + 1) * sin) / 6], c.second, 2);
        }
        for (const q of [-0.8, -0.4, 0, 0.4, 0.8]) s.arrow([-L, 0, q * R], [reach(q), 0, q * R], c.accent, 3);
      }
      s.text('R', [L, 0, R], c.ink, 0, -14);
      if (target.push) s.text('r', [-L, 0, r], c.accent, -14, -8);
      s.keep([-L - 0.8, 0, 0]);
      s.render(c.bg);
    },
  };

  // ---------- Fluid in a pipe of any size (2-D) ----------
  const specks = Array.from({ length: 110 }, (_, i) => ({ x: (i * 0.7549) % 1, y: ((i * 0.5698) % 1) * 1.9 - 0.95 }));
  const step = stopwatch();
  const lanes = {
    caption: 'The push on the fluid is always the same. Fluid in the middle moves fastest, and fluid at the wall does not move.',
    animate: true,
    smooth: true,
    controls: [{ id: 'size', label: 'Radius of the pipe', min: 40, max: 100, step: 10, value: 50, unit: '%' }],
    draw(ctx, w, h, v, t, c, target) {
      const { dt } = step(t), R = v.size / 100, half = h * 0.42 * R, mid = h / 2;
      ctx.fillStyle = c.second;
      ctx.globalAlpha = 0.18;
      ctx.fillRect(0, mid - half, w, 2 * half);
      ctx.globalAlpha = 1;
      ctx.fillStyle = c.ink;
      ctx.fillRect(0, mid - half - 4, w, 4);
      ctx.fillRect(0, mid + half, w, 4);
      ctx.fillStyle = c.second;
      const u = y => 0.42 * R * R * (1 - y * y);
      specks.forEach((p, i) => {
        p.x = (p.x + u(p.y) * dt) % 1;
        if (i < 110 * R) { ctx.beginPath(); ctx.arc(p.x * w, mid + p.y * half, 3.5, 0, 2 * Math.PI); ctx.fill(); }
      });
      for (let y = -0.9; y <= 0.91; y += 0.3) arrow(ctx, w * 0.3, mid + y * half, w * 0.3 + Math.max(2, u(y) * w * 0.75), mid + y * half, c.accent, 3);
      const flow = (target.size / 50) ** 4;
      return flow === 1 ? 'Flow rate: 1 (we compare the others with this one)' : `Radius × ${+(target.size / 50).toFixed(1)}: flow rate × ${flow < 1 ? flow.toFixed(2) : +flow.toFixed(1)}`;
    },
  };

  // ---------- One big pipe against many small ones (2-D) ----------
  const bundle = {
    caption: 'Pipes seen from the end. The big one has twice the radius of the small ones.',
    controls: [{ id: 'n', label: 'Number of small pipes', min: 1, max: 16, step: 1, value: 4 }],
    draw(ctx, w, h, v, t, c) {
      const u = Math.min(h * 0.108, w * 0.064), y = h / 2, start = w / 2 - 6.9 * u;
      const pipe = (px, py, r) => {
        ctx.beginPath(); ctx.arc(px, py, r, 0, 2 * Math.PI);
        ctx.fillStyle = c.second; ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = c.ink; ctx.lineWidth = 3; ctx.stroke();
      };
      pipe(start + 2 * u, y, 2 * u - 2);
      for (let i = 0; i < 16; i++) {
        const px = start + 6.8 * u + (i % 4) * 2 * u, py = y + (Math.floor(i / 4) - 1.5) * 2 * u;
        if (i < v.n) pipe(px, py, u - 3);
        else { ctx.beginPath(); ctx.arc(px, py, u - 3, 0, 2 * Math.PI); ctx.strokeStyle = c.line; ctx.lineWidth = 1.5; ctx.stroke(); }
      }
      const words = `${v.n} small pipe${v.n > 1 ? 's' : ''}`;
      if (v.n === 16) return '16 small pipes: now they carry as much as the big one.';
      if (v.n === 4) return '4 small pipes: the same open area as the big one, but only 1/4 of its flow.';
      return `${words}: ${v.n}/16 of the flow in the big one.`;
    },
  };

  addLesson({
    id: 'pipe-flow',
    group: 'Fluid mechanics',
    title: 'Pipe flow',
    needs: ['proportion', 'slope', 'integral'],
    blocks: [
      { heading: 'The idea' },
      { text: 'Have you ever tried to drink a thick milkshake through a very thin straw? You pull and pull, and almost nothing comes. With a wide straw it is easy. The difference is much bigger than you would expect, and this lesson shows where it comes from. Change the size of the pipe below and watch the fluid.' },
      { figure: lanes },
      { text: 'Remember that fluid sticks to the wall. The layer at the wall stands still, and it holds back the layer next to it, which holds back the next one. In a thin pipe, every bit of fluid is close to a wall, so everything is held back. In a wide pipe, the fluid in the middle is far away from all that rubbing and can run freely.' },

      { heading: 'Equation' },
      { text: 'To find the equation we use one simple idea. The flow is steady, so it is not getting faster or slower. That can only be true if the push from behind and the rubbing from the sides are exactly equal. We look at a round piece of fluid in the middle of the pipe and write down both.' },
      { build: {
        figure: inside,
        steps: [
          { maths: tex`\text{push} = \Delta P\,\pi r^2`, why: 'The pressure is higher at the left end. The push on the core is the pressure difference times the area of its end.', set: { core: 0.6, push: 1, drag: 0, profile: 0 } },
          { maths: tex`\text{drag} = \tau\,2\pi r L`, why: 'The slower fluid around the core rubs on its side. The drag is the shear stress times the area of that side.', set: { core: 0.6, push: 1, drag: 1, profile: 0 } },
          { maths: tex`\tau = \frac{\Delta P\, r}{2L}`, why: 'Set the two equal and cancel. The friction is zero in the middle and strongest at the wall.', set: { core: 0.95, push: 1, drag: 1, profile: 0 } },
          { maths: tex`-\mu\frac{du}{dr} = \frac{\Delta P\, r}{2L}`, why: 'Use $\\tau = \\mu\\,du/dy$ from the viscosity lesson. The velocity falls as you move out from the middle, so a minus sign appears.', set: { core: 0.95, push: 0, drag: 0, profile: 0.4 } },
          { maths: tex`u = \frac{\Delta P}{4\mu L}\left(R^2 - r^2\right)`, why: 'Add up the slope from the wall, where $u = 0$. The result is a parabola: fastest in the middle, zero at the wall.', set: { core: 0.95, push: 0, drag: 0, profile: 1 } },
          { maths: tex`U = \frac{\Delta P\,R^2}{8\mu L}`, why: 'The average velocity over the whole pipe is exactly half of the fastest one.', set: { core: 0.95, push: 0, drag: 0, profile: 1 } },
          { maths: tex`q = U\,\pi R^2 = \frac{\pi R^4\,\Delta P}{8\mu L}`, why: 'Flow rate is velocity times area. This is Poiseuille’s law.', set: { core: 0.95, push: 0, drag: 0, profile: 1 } },
        ],
      } },
      { text: 'The most surprising part is $R^4$, the radius multiplied by itself four times. Here is where it comes from. Make the pipe twice as wide. First, its opening becomes four times bigger, because area grows with the square of the width. Second, the fluid in the middle is now further from the wall, so it also runs four times faster. Four times more room and four times more speed gives sixteen times the flow.' },

      { heading: 'Big and small pipes' },
      { guess: {
        question: 'Guess first: how many small pipes do you need to replace one pipe with twice their radius?',
        options: ['2', '4', '16'],
        right: 2,
        explain: 'Four small pipes have the same open area as the big one, but there is far more wall for the fluid to rub on. You need sixteen for the same flow.',
      } },
      { figure: bundle },
      { text: 'Please remember this picture when you think about rock. Two rocks can have exactly the same amount of empty space inside. But if one has a few large pores and the other has thousands of tiny ones, the first lets the fluid run and the second hardly lets it through.' },

      { heading: 'Practice' },
      { check: [
        { question: 'A pipe is half blocked by wax, so its radius is halved. How much flow is left with the same push?', answer: '$(1/2)^4 = 1/16$, about 6% of what it was.' },
        { question: 'You double the length of the pipe and double the pressure difference. What happens to the flow?', answer: 'Nothing. $q$ grows with $\\Delta P$ and falls with $L$, so the two changes cancel.' },
        { question: 'Does this equation work for a fast, turbulent flow?', answer: 'No. It needs smooth layers. In turbulent flow, swirls mix the layers and the drag is much larger.' },
      ] },
    ],
  });
}
