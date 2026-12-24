{
  const tex = String.raw;

  // ---------- Fluid crossing a face, driven by the derivation (3-D) ----------
  const crossing = {
    caption: 'The yellow frame has the area A. The coloured part is the fluid that has crossed it during the time t.',
    animate: true,
    smooth: true,
    turn: { yaw: 0.55, pitch: 0.35 },
    draw(ctx, w, h, v, t, c, target, view) {
      ctx.font = 'italic ' + ctx.font.replace('16px', w < 500 ? '17px' : '21px');
      const s = space(ctx, view, w / 2, h * 0.5, Math.min(h * 0.42, w * 0.155));
      const push = 2.4 * (t ? Math.min(1, (t % 4.5) / 3.2) : 1), r = 0.6;
      s.box([-2.8, -r, -r], [2.8, r, r], null, { edge: c.soft });
      if (push > 0.02) s.box([0, -r, -r], [push, r, r], c.second, { alpha: 0.35, edge: c.second });
      s.face([[0, -r, -r], [0, r, -r], [0, r, r], [0, -r, r]], '#f7c600', { alpha: 0.35, edge: '#d9a800', width: 4 });
      for (let i = 0; i < 100; i++) { // specks carried along; each crosses at the speed of the front
        const x = ((i * 0.8192) % 1) * 7.8 - 5.1 + push, y = (((i * 0.671) % 1) - 0.5) * 1.05, z = (((i * 0.5497) % 1) - 0.5) * 1.05;
        if (x > -2.75 && x < push) s.ball([x, y, z], 0.045, x > 0 ? c.second : c.soft, x > 0 ? Math.max(0.25, v.mass) : 0.5);
      }
      s.text('A', [0, 0, r], c.ink, 0, -14);
      s.line([0, r * s.front.y, -r - 0.18], [push, r * s.front.y, -r - 0.18], c.ink, 2);
      if (push > 0.5) s.text('U t', [push / 2, r * s.front.y, -r - 0.18], c.ink, 0, 14);
      s.arrow([push + 0.1, 0, 0], [push + 0.75, 0, 0], c.accent, 5);
      s.keep([3.3, 0, 0]);
      s.text('U', [push + 0.45, 0, 0], c.accent, 0, -18);
      s.render(c.bg);
    },
  };

  // ---------- A channel that gets narrow (2-D) ----------
  const drops = Array.from({ length: 90 }, (_, i) => ({ x: (i * 0.7549) % 1, y: ((i * 0.5698) % 1) * 1.7 - 0.85 }));
  let channelSeconds = 0;
  const channel = {
    caption: 'The same amount of fluid passes every part of the channel each second. Arrows show the velocity.',
    animate: true,
    smooth: true,
    controls: [{ id: 'narrow', label: 'Size of the narrow part', min: 25, max: 100, step: 5, value: 50, unit: '%' }],
    draw(ctx, w, h, v, t, c, target) {
      const dt = Math.min(Math.max(t - channelSeconds, 0), 0.1);
      channelSeconds = t;
      const share = x => { // the size of the channel at x, from 0 to 1 along the picture
        const bend = Math.min(1, Math.max(0, (Math.abs(x - 0.5) - 0.14) / 0.16));
        return v.narrow / 100 + (1 - v.narrow / 100) * bend * bend * (3 - 2 * bend);
      };
      const half = h * 0.36, mid = h / 2;
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) ctx.lineTo((i / 60) * w, mid - half * share(i / 60));
      for (let i = 60; i >= 0; i--) ctx.lineTo((i / 60) * w, mid + half * share(i / 60));
      ctx.fillStyle = c.second;
      ctx.globalAlpha = 0.2;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 3;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) ctx.lineTo((i / 60) * w, mid + side * half * share(i / 60));
        ctx.stroke();
      }
      ctx.fillStyle = c.second;
      for (const d of drops) {
        d.x += (0.07 * dt) / share(d.x);
        if (d.x > 1) d.x -= 1;
        ctx.beginPath();
        ctx.arc(d.x * w, mid + d.y * half * share(d.x), 3.5, 0, 2 * Math.PI);
        ctx.fill();
      }
      for (const x of [0.1, 0.5]) {
        const long = (w * 0.055) / share(x);
        arrow(ctx, x * w - long / 2, mid, x * w + long / 2, mid, c.accent, 5);
      }
      const times = 100 / target.narrow;
      return times === 1 ? 'The channel has one size, so the velocity is the same everywhere.' : `${target.narrow}% of the area, so the fluid moves ${+times.toFixed(2)} times faster there.`;
    },
  };

  // ---------- Velocity across the whole face and inside the pores (2-D) ----------
  const travellers = Array.from({ length: 60 }, (_, i) => ({ x: (i * 0.7549) % 1, y: (i * 0.5698 + 0.1) % 1 }));
  let rowSeconds = 0, far = 0, farInPores = 0;
  const poresOnly = {
    caption: 'Both rows carry the same flow rate through the same size of face. Below, the grains are in the way. The pores are drawn as straight gaps to keep it simple.',
    animate: true,
    smooth: true,
    controls: [{ id: 'porosity', label: 'Porosity of the rock', min: 10, max: 40, step: 5, value: 20, unit: '%' }],
    draw(ctx, w, h, v, t, c, target) {
      const dt = Math.min(Math.max(t - rowSeconds, 0), 0.1), speed = 0.035;
      rowSeconds = t;
      far += speed * dt;
      farInPores += (speed * dt * 100) / v.porosity;
      const phi = v.porosity / 100, tall = h * 0.33, small = w < 500;
      ctx.font = ctx.font.replace('16px', small ? '13px' : '16px');
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      const row = (top, words) => {
        ctx.fillStyle = c.ink;
        ctx.fillText(words, 12, top - 13);
      };
      const one = h * 0.13, two = h * 0.61;
      row(one, 'No rock: velocity U');
      row(two, 'Rock: the fluid must squeeze through the pores');
      ctx.fillStyle = c.second;
      ctx.globalAlpha = 0.2;
      ctx.fillRect(0, one, w, tall);
      ctx.globalAlpha = 1;
      ctx.fillStyle = rockColour;
      ctx.fillRect(0, two, w, tall);
      const gap = (tall * phi) / 3;
      const lane = k => two + ((k + 0.5) / 3) * tall - gap / 2;
      ctx.fillStyle = c.bg;
      for (let k = 0; k < 3; k++) ctx.fillRect(0, lane(k), w, gap);
      ctx.fillStyle = c.second;
      const spot = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); };
      for (const p of travellers) spot(((p.x + far) % 1) * w, one + 6 + p.y * (tall - 12), 3.5);
      const r = Math.min(3.5, Math.max(1.6, gap * 0.35));
      travellers.slice(0, Math.round(60 * phi)).forEach((p, i) => spot(((p.x + farInPores) % 1) * w, lane(i % 3) + gap / 2, r));
      const long = w * 0.05;
      arrow(ctx, w * 0.45, one + tall / 2, w * 0.45 + long, one + tall / 2, c.accent, 5);
      arrow(ctx, w * 0.45, two + tall / 2, w * 0.45 + Math.min(w * 0.5, long / phi), two + tall / 2, c.accent, 5);
      return `Inside the pores the fluid moves about ${+(100 / target.porosity).toFixed(1)} times faster than U`;
    },
  };

  // ---------- A leaf on a river (3-D) ----------
  const time = stopwatch(); let along = 0;
  const river = {
    caption: 'A river, 1 m deep. The yellow leaf shows the velocity. The number of blue blocks that pass each second shows the flow rate.',
    animate: true,
    smooth: true,
    turn: { yaw: 0.45, pitch: 0.42 },
    controls: [{ id: 'wide', label: 'Width of the river', min: 1, max: 5, step: 1, value: 4, unit: 'm' }, { id: 'u', label: 'Velocity', min: 0.5, max: 3, step: 0.5, value: 1, unit: 'm/s' }],
    draw(ctx, w, h, v, t, c, target, view) {
      along += time(t).dt * v.u; const s = space(ctx, view, w / 2, h * 0.52, Math.min(h * 0.16, w * 0.085)), L = 5, half = v.wide / 2;
      s.box([-L, -3.1, -1.25], [L, 3.1, -1], rockColour, {}); s.box([-L, half, -1], [L, 3.1, 0.15], '#7fa35a', { edge: 'rgba(0,0,0,.25)', width: 1 }); s.box([-L, -3.1, -1], [L, -half, 0.15], '#7fa35a', { edge: 'rgba(0,0,0,.25)', width: 1 });
      for (let k = -1; k < 2 * L; k++) { const a = Math.max(-L, -L + k + (along % 1)), b = Math.min(L, -L + k + 1 + (along % 1)); if (b - a > 0.02) s.box([a, -half, -1], [b, half, 0], (k - Math.floor(along)) % 2 ? '#2f93a3' : '#5cb3c4', { alpha: 0.85, edge: 'rgba(0,0,0,.18)', width: 0.7 }); }
      const x = ((along + 1) % (2 * L)) - L; s.ball([x, 0, 0.1], 0.2, '#f7c600');
      s.arrow([x + 0.3, 0, 0.35], [x + 0.3 + 0.6 * v.u, 0, 0.35], c.accent, 5);
      s.render(c.bg);
      return `Velocity ${target.u} m/s. Flow rate ${target.wide} m × 1 m × ${target.u} m/s = ${target.wide * target.u} m³ per second`;
    },
  };

  addLesson({
    id: 'flow-rate',
    group: 'Porous media',
    title: 'Flow rate',
    blocks: [
      { heading: 'The idea' },
      { text: 'Put a bucket under a tap and look at your watch. If the bucket holds 10 litres and is full after 20 seconds, then half a litre comes out every second. This is the <strong>flow rate</strong>, $q$. It tells you <strong>how much</strong> passes by.' },
      { text: 'Now throw a leaf into a river and walk along with it. If you have to walk one metre each second to stay beside it, then that is the <strong>velocity</strong>, $U$. It tells you <strong>how fast</strong> the water moves. These are two different things. A wide, lazy river can bring much more water than a fast little stream.' },

      { figure: river },

      { heading: 'Equation' },
      { text: 'How are the two connected? Imagine a frame standing in the water, and colour all the water that goes through it. After a while there is a coloured block on the other side. If we know how big that block is, we know how much has passed.' },
      { build: {
        figure: crossing,
        steps: [
          { maths: tex`\text{distance} = U\,t`, why: 'In a time $t$, the front of the fluid moves this far past the frame.', set: { mass: 0 } },
          { maths: tex`V = A\,U\,t`, why: 'The fluid that crossed is a block. Its volume is the area of the frame times its length.', set: { mass: 0 } },
          { maths: tex`q = \frac{V}{t} = U\,A`, why: 'Flow rate is volume per second, so divide by the time. The $t$ cancels.', set: { mass: 0 } },
          { maths: tex`U = \frac{q}{A}`, why: 'Turn it around. The velocity is the flow rate shared over the area.', set: { mass: 0 } },
          { maths: tex`\rho\, q = \rho\, U A`, why: 'To count kilograms instead of volume, multiply by the density $\\rho$. This is the mass that crosses each second.', set: { mass: 1 } },
        ],
      } },

      { heading: 'Narrow places' },
      { guess: {
        question: 'Guess first: a channel narrows to half its area. The flow rate stays the same. What does the velocity do?',
        options: ['It halves', 'It stays the same', 'It doubles'],
        right: 2,
        explain: 'From $U = q/A$: the same $q$ through half the $A$ gives twice the $U$. You use this when you put your thumb over the end of a garden hose.',
      } },
      { figure: channel },

      { heading: 'In rock' },
      { text: 'What does this mean in a rock? When you look at the end of a rock sample, most of what you see is solid grain. The fluid can only go through the small openings. But nobody can measure the area of all those openings, so engineers simply divide by the <strong>whole</strong> area, grains and all. The velocity $U$ you get this way is not the real speed of the fluid. It is the speed it would have if the rock were not in the way. It is often called the Darcy velocity. Inside the pores the fluid must move faster, because it has much less room.' },
      { figure: poresOnly },
      { equation: tex`U_{\text{in the pores}} = \frac{U}{\phi}`, note: 'Only a share $\\phi$ of the face is open, so the real fluid must move faster to carry the same flow. It is the narrow channel again.' },

      { heading: 'Practice' },
      { check: [
        { question: 'Water flows through a rock face of 0.5 m² at 0.001 m³ per second. What is $U$?', answer: '$U = q/A = 0.001/0.5 = 0.002\\ \\text{m/s}$, or 2 mm per second.' },
        { question: 'The porosity of that rock is 0.25. How fast does the water move inside the pores?', answer: '$U/\\phi = 2/0.25 = 8$ mm per second, four times faster.' },
        { question: 'Oil with a density of 800 kg/m³ flows at 0.01 m³/s. How much mass passes each second?', answer: '$\\rho q = 800 \\times 0.01 = 8\\ \\text{kg/s}$.' },
      ] },
    ],
  });
}
