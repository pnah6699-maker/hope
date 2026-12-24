{
  const tex = String.raw;
  const whole = n => Math.round(n).toLocaleString('en');

  // ---------- 64 grains, packed loosely or tightly (3-D) ----------
  const packing = {
    caption: 'The same 64 round grains. The outline is the rock; everything inside it that is not grain is pore space.',
    smooth: true,
    turn: { yaw: 0.45, pitch: 0.35 },
    controls: [
      { id: 'tight', label: 'How tightly the grains are packed', min: 0, max: 100, step: 5, value: 0, unit: '%' },
      { id: 'filled', label: 'Pores', value: 0, options: [{ value: 0, label: 'Empty pores' }, { value: 1, label: 'Oil in the pores' }] },
    ],
    draw(ctx, w, h, v, t, c, target, view) {
      // Leaning the rows from 90° to 60° goes from the loosest to the tightest regular packing.
      const lean = tight => {
        const angle = ((90 - 0.3 * tight) * Math.PI) / 180, cos = Math.cos(angle), sin = Math.sin(angle);
        const y3 = (cos - cos * cos) / sin, z3 = Math.sqrt(1 - cos * cos - y3 * y3);
        return { a: [1, 0, 0], b: [cos, sin, 0], d: [cos, y3, z3], porosity: 1 - Math.PI / 6 / (sin * z3) };
      };
      const { a, b, d } = lean(v.tight), n = 4;
      const s = space(ctx, view, w / 2, h / 2, Math.min(h * 0.15, w * 0.115));
      const at = (i, j, k) => [0, 1, 2].map(m => (i - n / 2) * a[m] + (j - n / 2) * b[m] + (k - n / 2) * d[m]);
      const corners = [];
      for (const i of [0, n]) for (const j of [0, n]) for (const k of [0, n]) corners.push(at(i, j, k));
      for (let i = 0; i < 64; i++) s.ball(at((i % 4) + 0.5, (Math.floor(i / 4) % 4) + 0.5, Math.floor(i / 16) + 0.5), 0.5, rockColour, 1, corners);
      const sides = [
        [[0, 0, 0], [n, 0, 0], [n, n, 0], [0, n, 0]], [[0, 0, n], [n, 0, n], [n, n, n], [0, n, n]],
        [[0, 0, 0], [n, 0, 0], [n, 0, n], [0, 0, n]], [[0, n, 0], [n, n, 0], [n, n, n], [0, n, n]],
        [[0, 0, 0], [0, n, 0], [0, n, n], [0, 0, n]], [[n, 0, 0], [n, n, 0], [n, n, n], [n, 0, n]],
      ];
      for (const side of sides) s.face(side.map(p => at(...p)), v.filled > 0.01 ? oilColour : null, { alpha: 0.3 * v.filled, edge: c.ink });
      s.render(c.bg);
      return `Porosity: ${(100 * lean(target.tight).porosity).toFixed(0)}% of this rock is pore space`;
    },
  };

  // ---------- Big or small grains in the same box (3-D) ----------
  const grainSize = {
    caption: 'The box stays the same size. Only the grains change.',
    turn: { yaw: 0.45, pitch: 0.35 },
    controls: [{ id: 'n', label: 'Grains', value: 2, options: [{ value: 2, label: '8 big grains' }, { value: 3, label: '27 medium grains' }, { value: 5, label: '125 small grains' }] }],
    draw(ctx, w, h, v, t, c, target, view) {
      const s = space(ctx, view, w / 2, h / 2, h * 0.58), n = v.n, r = 0.5 / n;
      const corners = [];
      for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) corners.push([x, y, z]);
      for (let i = 0; i < n ** 3; i++) s.ball([(i % n) / n - 0.5 + r, (Math.floor(i / n) % n) / n - 0.5 + r, Math.floor(i / n / n) / n - 0.5 + r], r, rockColour, 1, corners);
      s.box([-0.5, -0.5, -0.5], [0.5, 0.5, 0.5], null, { edge: c.ink });
      s.render(c.bg);
      const solid = (n ** 3 * 4 * Math.PI * r ** 3) / 3;
      return `${n ** 3} grains fill ${(100 * solid).toFixed(0)}% of the box, so the porosity is ${(100 * (1 - solid)).toFixed(0)}%`;
    },
  };

  // ---------- A block of 100 squares, sorted by the derivation (2-D) ----------
  const squares = [];
  {
    const order = Array.from({ length: 100 }, (_, i) => i);
    let seed = 7;
    for (let i = 99; i > 0; i--) { // a fixed shuffle, so the rock always looks the same
      seed = (seed * 1103 + 12345) % 65536;
      const j = seed % (i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    const pores = order.slice(0, 20).sort((p, q) => p % 10 - q % 10 || p - q);
    const grains = order.slice(20).sort((p, q) => p % 10 - q % 10 || p - q);
    pores.forEach((cell, i) => squares.push({ pore: true, x: cell % 10, y: Math.floor(cell / 10), toX: Math.floor(i / 2), toY: i % 2 }));
    grains.forEach((cell, i) => squares.push({ x: cell % 10, y: Math.floor(cell / 10), toX: Math.floor(i / 8), toY: 2 + (i % 8) }));
  }
  const sorting = {
    caption: 'A slice of rock cut into 100 equal squares. Green squares are pores, the others are grain.',
    smooth: true,
    draw(ctx, w, h, v, t, c, target) {
      ctx.font = 'italic ' + ctx.font.replace('16px', w < 500 ? '17px' : '21px');
      const ch = (h * 0.8) / 10, cw = Math.min(ch * 1.7, (w * 0.62) / 10), left = (w - cw * 10) / 2, top = h * 0.1;
      for (const q of squares) {
        ctx.fillStyle = q.pore ? oilColour : rockColour;
        ctx.fillRect(left + (q.x + (q.toX - q.x) * v.sorted) * cw + 1, top + (q.y + (q.toY - q.y) * v.sorted) * ch + 1, cw - 2, ch - 2);
      }
      ctx.textBaseline = 'middle';
      const mark = (x, from, to, words, colour, align) => {
        ctx.strokeStyle = ctx.fillStyle = colour;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, from); ctx.lineTo(x, to);
        for (const y of [from, to]) { ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y); }
        ctx.stroke();
        ctx.textAlign = align;
        ctx.fillText(words, x + (align === 'left' ? 10 : -10), (from + to) / 2);
      };
      mark(left - 12, top, top + ch * 10, 'Vb', c.ink, 'right');
      ctx.globalAlpha = v.sorted;
      mark(left + cw * 10 + 12, top + 2, top + ch * 2 - 2, 'Vp', oilColour, 'left');
      mark(left + cw * 10 + 12, top + ch * 2 + 2, top + ch * 10, 'Vg', c.soft, 'left');
      ctx.globalAlpha = 1;
    },
  };

  // ---------- How much oil a piece of reservoir can hold (3-D) ----------
  const slab = {
    caption: 'A piece of reservoir, 100 m by 100 m. The rock is drawn as if all its pore space were pushed to the top.',
    smooth: true,
    turn: { yaw: 0.6, pitch: 0.42 },
    controls: [
      { id: 'porosity', label: 'Porosity', min: 5, max: 35, step: 5, value: 20, unit: '%' },
      { id: 'thick', label: 'Thickness', min: 5, max: 30, step: 5, value: 10, unit: 'm' },
    ],
    draw(ctx, w, h, v, t, c, target, view) {
      const s = space(ctx, view, w / 2, h * 0.5, Math.min(h * 0.72, w * 0.5) / 100), tall = v.thick * 1.6, rock = tall * (1 - v.porosity / 100);
      s.box([-50, -50, -tall / 2], [50, 50, rock - tall / 2], rockColour, { edge: c.ink });
      s.box([-50, -50, rock - tall / 2], [50, 50, tall / 2], oilColour, { edge: c.ink });
      ctx.font = ctx.font.replace('16px', w < 500 ? '13px' : '16px');
      // Labels sit beside the sides that face the reader, whichever those are.
      const { x: fx, y: fy } = s.front, outwards = p => (s.at(p).x > s.at([0, 0, 0]).x ? 1 : -1);
      for (const p of [[0, 50 * fy, -tall / 2], [50 * fx, 0, -tall / 2]]) s.text('100 m', p, c.ink, 22 * outwards(p), 15);
      const corner = outwards([-50 * fx, 50 * fy, 0]) > 0 ? [-50 * fx, 50 * fy, 0] : [50 * fx, -50 * fy, 0];
      s.text(target.thick + ' m', corner, c.ink, 8, 0, 'left');
      s.render(c.bg);
      const bulk = 10000 * target.thick;
      return `Pore volume = ${(target.porosity / 100).toFixed(2)} × ${whole(bulk)} m³ = ${whole((bulk * target.porosity) / 100)} m³`;
    },
  };

  addLesson({
    id: 'porosity',
    group: 'Porous media',
    title: 'Porosity',
    needs: ['proportion'],
    blocks: [
      { heading: 'The idea' },
      { text: 'When people hear that there is oil underground, many imagine a big dark lake in a cave. It is nothing like that. Take a bucket of dry sand and slowly pour water into it. The water disappears, because it goes into the small gaps between the grains. Oil sits in rock in exactly the same way.' },
      { text: 'These small gaps are called <strong>pores</strong>. Below is a tiny piece of rock, made very big. Turn it around and look between the grains. Then push the grains closer together and see how the gaps get smaller.' },
      { figure: packing },
      { text: 'If all grains are round and equally big, between 26% and 48% of the space stays empty, depending on how they are stacked. Real rock usually has less, often 10% to 30%. Small grains fall into the gaps between the large ones, and over time minerals grow between them like glue.' },

      { heading: 'Equation' },
      { text: 'We want one number that tells us how much of a rock is empty. To get it, imagine cutting the rock into 100 equal little squares and counting how many of them are empty. Press <strong>Next step</strong> and watch the green ones.' },
      { build: {
        figure: sorting,
        steps: [
          { maths: tex`V_b = V_g + V_p`, why: 'The whole block is called the bulk volume, $V_b$. It is made of grains, $V_g$, and pores, $V_p$.', set: { sorted: 0 } },
          { maths: tex`\phi = \frac{V_p}{V_b}`, why: 'Slide all the pores to the top. Their share of the block is the porosity, written with the Greek letter $\\phi$ (“phi”). Here 20 of the 100 squares are pores, so $\\phi = 0.20$.', set: { sorted: 1 } },
          { maths: tex`V_p = \phi\, V_b`, why: 'Turn it around. If you know the porosity, you know how much room there is for fluid.', set: { sorted: 1 } },
          { maths: tex`V_p = \phi\, A\, dx`, why: 'Now take a thin slice of rock with a face area $A$ and a thickness $dx$. Its bulk volume is $A\\,dx$, so this is its pore volume. We will need this line later.', set: { sorted: 0 } },
        ],
      } },
      { text: 'Because we divide one volume by another, the units disappear and porosity is just a plain number. A porosity of 0.20 means that 20% of the rock is empty space. The other 80% is solid grain.' },

      { heading: 'Size of the grains' },
      { guess: {
        question: 'Guess first: you swap big round grains for small ones and stack them the same way. What happens to the porosity?',
        options: ['It goes down', 'It stays the same', 'It goes up'],
        right: 1,
        explain: 'The gaps get smaller, but there are many more of them. The two effects cancel exactly.',
      } },
      { figure: grainSize },
      { text: 'So with grains of one size, it makes no difference whether they are as small as flour or as big as footballs. What does make a difference is <strong>mixing</strong> sizes. Fill a bucket with stones and it looks full, but you can still pour a lot of sand into it. The sand uses the gaps that the stones left, and less empty space remains.' },

      { heading: 'Example' },
      { text: 'Twenty percent may not sound like much. But a reservoir is big, and even a small share of something big is a lot. Change the numbers and see how much room there is.' },
      { figure: slab },
      { text: 'One more thing. Some pores are closed on all sides, like a bubble in a piece of cheese. There may be oil in them, but it can never get out. That is why engineers often count only the pores that are connected to each other. They call this the effective porosity.' },

      { heading: 'Practice' },
      { check: [
        { question: 'A rock sample has a volume of 50 cm³ and holds 9 cm³ of water when it is full. What is its porosity?', answer: '$\\phi = V_p/V_b = 9/50 = 0.18$, or 18%.' },
        { question: 'A slice of rock has a face of 2 m², a thickness of 0.1 m and a porosity of 0.25. How much fluid does it hold?', answer: '$V_p = \\phi A\\,dx = 0.25 \\times 2 \\times 0.1 = 0.05\\ \\text{m}^3$, which is 50 litres.' },
        { question: 'Two rocks have the same porosity. Must fluid flow through them equally easily?', answer: 'No. Many tiny pores can hold as much as a few large ones, but fluid has a much harder time getting through tiny pores. That is a different property, called permeability.' },
      ] },
    ],
  });
}
