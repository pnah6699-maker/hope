{
  const tex = String.raw;

  // ---------- A rock made of straight tubes, driven by the derivation (3-D) ----------
  const model = {
    caption: 'A block of rock, imagined as solid material with straight round tubes through it.',
    smooth: true,
    turn: { yaw: 0.65, pitch: 0.28 },
    draw(ctx, w, h, v, t, c, target, view) {
      ctx.font = 'italic ' + ctx.font.replace('16px', w < 500 ? '16px' : '20px');
      const s = space(ctx, view, w / 2, h * 0.5, Math.min(h * 0.4, w * 0.17)), L = 1.5, a = 0.85, r = 0.16;
      s.box([-L, -a, -a], [L, a, a], rockColour, { alpha: 0.3, edge: c.ink });
      const spots = [];
      for (let i = 0; i < 9; i++) spots.push([((i % 3) - 1) * 0.55, (Math.floor(i / 3) - 1) * 0.55]);
      spots.forEach(([y, z], i) => {
        const show = i === 4 ? 1 : v.many;
        if (show < 0.03) return;
        s.pipe(-L, L, y, z, r, c.second, { alpha: 0.3 * show });
        for (const x of [-L, L]) {
          s.face(Array.from({ length: 18 }, (_, k) => [x, y + r * Math.cos((k * Math.PI) / 9), z + r * Math.sin((k * Math.PI) / 9)]), c.second, { alpha: show, edge: c.ink, width: 1 });
        }
        s.arrow([L + 0.04, y, z], [L + 0.04 + 0.55 * show, y, z], c.accent, 3.5);
      });
      if (target.open) s.text('open share = φ', [L * s.front.x, 0, a], c.second, 0, -36);
      s.text('L', [0, a * s.front.y, -a], c.ink, 0, 17);
      s.text('A', [-L, 0, a], c.ink, 0, -14);
      s.keep([L + 0.6, 0, 0]);
      s.render(c.bg);
    },
  };

  // ---------- The same porosity, cut into smaller and smaller tubes (2-D) ----------
  const cut = {
    caption: 'The end of a rock sample, 0.2 mm wide. The open area is 20% every time.',
    controls: [{ id: 'n', label: 'Tubes along each side', min: 1, max: 12, step: 1, value: 2 }],
    draw(ctx, w, h, v, t, c) {
      const size = Math.min(h * 0.88, w * 0.44), left = w * 0.04, top = (h - size) / 2, n = v.n;
      const r = Math.sqrt(0.2 / Math.PI) / n; // as a share of the side
      ctx.fillStyle = rockColour;
      ctx.fillRect(left, top, size, size);
      ctx.fillStyle = '#0b6b7a';
      for (let i = 0; i < n * n; i++) {
        ctx.beginPath();
        ctx.arc(left + (((i % n) + 0.5) / n) * size, top + ((Math.floor(i / n) + 0.5) / n) * size, r * size, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(left, top, size, size);
      const x0 = left + size + w * 0.1, bw = w * 0.11, base = h * 0.82, full = h * 0.62, small = w < 500;
      ctx.font = ctx.font.replace('16px', small ? '11.5px' : '16px');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      [['Porosity', 1, c.second, '20%'], ['Permeability', 1 / (n * n), c.accent, n === 1 ? '1' : `1/${n * n}`]].forEach(([name, share, colour, words], i) => {
        const x = x0 + bw / 2 + i * w * (small ? 0.22 : 0.19);
        ctx.fillStyle = colour;
        ctx.fillRect(x - bw / 2, base - full * share, bw, full * share);
        ctx.fillStyle = c.ink;
        ctx.fillText(words, x, base - full * share - 13);
        ctx.fillText(name, x, base + 17);
      });
      ctx.fillStyle = c.ink;
      ctx.fillRect(x0 - 8, base, w * (small ? 0.33 : 0.3), 2);
      const micro = r * 200, k = (0.2 * (micro * 1e-6) ** 2) / 8 / 9.87e-16;
      return `Tube radius ${micro.toFixed(1)} µm: k = φr²/8 ≈ ${Math.round(+k.toPrecision(2)).toLocaleString('en')} mD`;
    },
  };

  // ---------- A winding path (2-D) ----------
  const step = stopwatch();
  let gone = 0;
  const winding = {
    caption: 'The fluid must go around the grains, so its real path is longer than the rock.',
    animate: true,
    smooth: true,
    controls: [{ id: 'bend', label: 'How much the path winds', min: 0, max: 100, step: 10, value: 60, unit: '%' }],
    draw(ctx, w, h, v, t, c, target) {
      const waves = 3, left = w * 0.08, right = w * 0.92, mid = h * 0.5;
      const path = bend => {
        const points = [];
        for (let i = 0; i <= 240; i++) points.push([left + ((right - left) * i) / 240, mid + h * 0.27 * (bend / 100) * Math.sin((i / 240) * waves * 2 * Math.PI)]);
        let long = 0;
        const sums = points.map((p, i) => (i ? (long += Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1])) : 0));
        return { points, sums, long, ratio: long / (right - left) };
      };
      const now = path(v.bend), space = (right - left) / (waves * 2), high = h * 0.27 * (v.bend / 100), gap = h * 0.03;
      const inner = Math.min(h * 0.15, space * 0.22), outer = Math.min(h * 0.15, space * 0.48); // small enough for the path to pass
      ctx.fillStyle = rockColour;
      for (let k = 0; k < waves * 2; k++) {
        const x = left + ((right - left) * (k + 0.5)) / (waves * 2);
        const side = k % 2 ? -1 : 1;
        ctx.beginPath(); ctx.arc(x, mid + side * (high - inner - gap), inner, 0, 2 * Math.PI); ctx.fill();
        ctx.beginPath(); ctx.arc(x, mid + side * (high + outer + gap), outer, 0, 2 * Math.PI); ctx.fill();
      }
      ctx.strokeStyle = c.second;
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.beginPath(); now.points.forEach(p => ctx.lineTo(...p)); ctx.stroke();
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(left, mid); ctx.lineTo(right, mid); ctx.stroke();
      ctx.setLineDash([]);
      gone += (step(t).dt * w * 0.2) / now.ratio; // the same push on a longer path moves the fluid more slowly
      ctx.fillStyle = c.accent;
      for (let i = 0; i < 9; i++) {
        const far = (gone + (i / 9) * now.long) % now.long, at = now.sums.findIndex(d => d >= far);
        ctx.beginPath(); ctx.arc(...now.points[Math.max(0, at)], 6, 0, 2 * Math.PI); ctx.fill();
      }
      const real = path(target.bend).ratio;
      return `The path is ${real.toFixed(2)} times as long as the rock, so k is ${(real * real).toFixed(1)} times smaller`;
    },
  };

  // ---------- Grain size, porosity and permeability (3-D) ----------
  const capped = r => { const cap = Math.max(0, r - 0.5); return (4 / 3) * Math.PI * r ** 3 - 2 * Math.PI * cap * cap * (3 * r - cap); }; // a grain in a unit cell, cut where it meets its neighbours
  const radiusFor = solid => { let a = 0.3, b = 0.7; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (capped(m) < solid) a = m; else b = m; } return (a + b) / 2; };
  const grains = {
    caption: 'A cube of sandstone, 1 mm on each side. With a low porosity the grains have grown together.',
    turn: { yaw: 0.5, pitch: 0.32 },
    controls: [
      { id: 'n', label: 'Grain size', value: 3, options: [{ value: 2, label: '0.5 mm' }, { value: 3, label: '0.33 mm' }, { value: 4, label: '0.25 mm' }, { value: 6, label: '0.17 mm' }] },
      { id: 'phi', label: 'Porosity', min: 10, max: 45, step: 5, value: 30, unit: '%' },
    ],
    draw(ctx, w, h, v, t, c, target, view) {
      const s = space(ctx, view, w / 2, h / 2, h * 0.56), n = v.n, phi = v.phi / 100, r = radiusFor(1 - phi) / n, corners = [];
      for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) corners.push([x, y, z]);
      for (let i = 0; i < n ** 3; i++) s.ball([((i % n) + 0.5) / n - 0.5, ((Math.floor(i / n) % n) + 0.5) / n - 0.5, (Math.floor(i / n / n) + 0.5) / n - 0.5], r, rockColour, 1, corners);
      s.box([-0.5, -0.5, -0.5], [0.5, 0.5, 0.5], oilColour, { alpha: 0.13, edge: c.ink });
      s.render(c.bg);
      const d = 1e-3 / n, k = (phi ** 3 * d * d) / (180 * (1 - phi) ** 2) / 9.87e-13;
      return `Kozeny–Carman: k ≈ ${k >= 1 ? +k.toPrecision(2) + ' darcy' : Math.round(+(k * 1000).toPrecision(2)) + ' mD'}`;
    },
  };

  addLesson({
    id: 'rock-tubes',
    group: 'Porous media',
    title: 'Permeability',
    blocks: [
      { heading: 'The idea' },
      { text: 'In <a href="#darcy">Darcy’s law</a> the permeability $k$ simply appeared. Darcy measured it, and it was the number that made his equation fit. But why is it large in one rock and tiny in another? We can find out, because we already know exactly how fluid moves through one thin <a href="#pipe-flow">pipe</a>. So let us build a pretend rock out of thin pipes and see what we get.' },
      { build: {
        figure: model,
        steps: [
          { maths: tex`q_1 = \frac{\pi r^4\,\Delta P}{8\mu L}`, why: 'One thin tube through the rock. This is <a href="#pipe-flow">Poiseuille’s law</a>.', set: { many: 0, open: 0 } },
          { maths: tex`q = N\,\frac{\pi r^4\,\Delta P}{8\mu L}`, why: 'Now $N$ equal tubes. Their flows add up.', set: { many: 1, open: 0 } },
          { maths: tex`N\,\pi r^2 = \phi A`, why: 'The open area of all the tubes is a share $\\phi$ of the whole face. That share is the porosity.', set: { many: 1, open: 1 } },
          { maths: tex`q = \frac{\phi r^2}{8}\,\frac{A\,\Delta P}{\mu L}`, why: 'Split $r^4$ into $r^2 \\times r^2$ and swap $N\\pi r^2$ for $\\phi A$.', set: { many: 1, open: 1 } },
          { maths: tex`k = \frac{\phi\, r^2}{8}`, why: 'Compare it with Darcy’s law, $q = kA\\Delta P/(\\mu L)$. They are the same equation, and here is $k$. It depends only on the rock: how much space there is, and how wide the pores are.', set: { many: 1, open: 1 } },
        ],
      } },
      { text: 'Look at what happened. We started with ordinary friction in ordinary pipes, and Darcy’s law came out by itself. There is no mystery in it. It is just the rubbing in thousands of tiny pipes, all added together. It also explains the strange unit. $k$ is measured in square metres because it is a radius multiplied by itself.' },

      { heading: 'Same porosity, different rock' },
      { guess: {
        question: 'Guess first: two rocks have the same porosity, but the pores in one are 10 times narrower. How much smaller is its permeability?',
        options: ['The same', '10 times', '100 times'],
        right: 2,
        explain: '$k$ grows with $r^2$, and $10^2 = 100$.',
      } },
      { figure: cut },
      { text: 'This is something people often get wrong, so let us say it clearly: a rock with a lot of empty space is not always a good rock. Clay can be half empty and still let almost nothing through, because each of its pores is unbelievably small. <strong>Porosity tells you how much fluid is inside. Permeability tells you whether you can get it out.</strong>' },

      { heading: 'Winding paths' },
      { text: 'Our pretend rock had straight pipes. In a real rock the fluid has to walk around every grain, a bit like finding your way through a crowded market. This longer way slows it down twice. First, the same push has to be spread over a longer path. Second, the fluid simply has further to go.' },
      { figure: winding },
      { equation: tex`k = \frac{\phi\, r^2}{8\, T^2}`, note: '$T$ is the length of the real path divided by the length of the rock. It is often called tortuosity, but books define that word in slightly different ways.' },

      { heading: 'From tubes to grains' },
      { text: 'There is still a practical problem: how do you measure the size of a pore? It is not easy. But you can take some sand, put it through sieves, and measure the size of the <strong>grains</strong>. So it would help to have an equation that uses grains and not pores. For a channel that is not round, there is a handy way to say how wide it is: compare the space inside with the wall around it. Lots of space and little wall means the fluid can run easily.' },
      { steps: [
        { maths: tex`D_h = \frac{4 \times \text{pore volume}}{\text{surface of the grains}}`, why: 'The same idea works for the space between grains: lots of space and little wall means easy flow.' },
        { maths: tex`\frac{\text{surface}}{\text{volume of grain}} = \frac{\pi d^2}{\pi d^3/6} = \frac{6}{d}`, why: 'For round grains of diameter $d$. Small grains have much more surface for the same amount of rock.' },
        { maths: tex`D_h = \frac{4\,\phi}{(1-\phi)\,6/d} = \frac{2\,\phi\, d}{3\,(1-\phi)}`, why: 'In 1 m³ of rock there is $\\phi$ of pore space and $(1-\\phi)$ of grain.' },
        { maths: tex`k \approx \frac{\phi^3\, d^2}{180\,(1-\phi)^2}`, why: 'Put this width into the tube model. The number 180 comes from experiments, because it also covers the winding paths. This is the Kozeny–Carman equation.' },
      ] },
      { figure: grains },
      { text: 'This gives a good first guess for clean sand with grains of about the same size. Real rock often has clay and natural cement in its pores, so it is usually less permeable than this equation says.' },

      { heading: 'Practice' },
      { check: [
        { question: 'A rock has a porosity of 0.2 and straight tubes with a radius of 2 µm. What is its permeability?', answer: '$k = \\phi r^2/8 = 0.2 \\times (2\\times10^{-6})^2/8 = 10^{-13}\\ \\text{m}^2$, which is about 100 mD.' },
        { question: 'You use a thicker oil in the same rock. Does $k$ change?', answer: 'No. $k$ belongs to the rock. The thickness of the fluid is already in $\\mu$.' },
        { question: 'The grains of a sand become twice as big, with the same porosity. What happens to $k$?', answer: 'It becomes four times larger, because $k$ grows with $d^2$.' },
      ] },
    ],
  });
}
