{
  const tex = String.raw;

  // ---------- Four ways one thing can follow another (2-D) ----------
  const ways = [
    { value: 0, label: 'y ∝ x', f: x => x, words: k => `x is ${k} times bigger, so y is ${k} times bigger` },
    { value: 1, label: 'y ∝ 1/x', f: x => 1 / x, words: k => `x is ${k} times bigger, so y is ${k} times smaller` },
    { value: 2, label: 'y ∝ x²', f: x => x * x, words: k => `x is ${k} times bigger, so y is ${k} × ${k} = ${+(k * k).toFixed(2)} times bigger` },
  ];
  const follow = {
    caption: 'The two bars show x and y. Both start at 1.',
    smooth: true,
    controls: [
      { id: 'way', label: 'Kind', value: 0, options: ways },
      { id: 'x', label: 'x', min: 1, max: 4, step: 0.5, value: 2, unit: '' },
    ],
    draw(ctx, w, h, v, t, c, target) {
      const way = ways[target.way], y = way.f(v.x), small = w < 500, base = h * 0.86, top = h * 0.12;
      const high = target.way === 2 ? 16 : 4, unit = (base - top) / high, bw = w * 0.1;
      ctx.font = ctx.font.replace('16px', small ? '14px' : '18px');
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      [['x', v.x, c.second, target.x], ['y', y, c.accent, way.f(target.x)]].forEach(([name, size, colour, number], i) => {
        const x = w * (0.13 + i * 0.16);
        ctx.fillStyle = colour;
        ctx.fillRect(x - bw / 2, base - size * unit, bw, size * unit);
        ctx.fillStyle = c.ink;
        ctx.fillText(name, x, base + 16);
        ctx.fillText(+number.toFixed(2), x, base - size * unit - 14);
      });
      const gl = w * 0.48, gr = w * 0.95, X = x => gl + (x / 4.3) * (gr - gl), Y = q => base - q * unit;
      ctx.fillStyle = c.ink;
      ctx.fillRect(w * 0.04, base, w * 0.33, 2);
      ctx.fillRect(gl, base, gr - gl, 2);
      ctx.fillRect(gl, top - 8, 2, base - top + 8);
      ctx.fillText('x', gr, base + 16);
      ctx.fillText('y', gl - 12, top);
      ctx.strokeStyle = c.line;
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) { const x = 0.25 + (i / 80) * 3.85, q = way.f(x); if (q <= high * 1.02) ctx.lineTo(X(x), Y(q)); }
      ctx.stroke();
      ctx.fillStyle = c.accent;
      ctx.beginPath(); ctx.arc(X(v.x), Y(y), 7, 0, 2 * Math.PI); ctx.fill();
      return target.x === 1 ? 'Both are 1. Move x and watch y.' : way.words(target.x);
    },
  };

  // ---------- Length, area and volume of a growing cube (3-D) ----------
  const cube = {
    caption: 'A big cube built from small ones.',
    turn: { yaw: 0.5, pitch: 0.4 },
    controls: [{ id: 'n', label: 'Length of one side', min: 1, max: 5, step: 1, value: 2, unit: '' }],
    draw(ctx, w, h, v, t, c, target, view) {
      const n = v.n, s = space(ctx, view, w / 2, h / 2, h * 0.115), half = n / 2;
      s.box([-half, -half, -half], [half, half, half], c.second, { edge: c.ink });
      const lines = (point, a, b) => { for (let i = 1; i < n; i++) { s.line(point(i - half, a), point(i - half, b), c.ink, 1); } };
      const { x: fx, y: fy } = s.front, out = half + 0.004;
      lines((p, q) => [p, out * fy, q], -half, half); lines((p, q) => [q, out * fy, p], -half, half);
      lines((p, q) => [out * fx, p, q], -half, half); lines((p, q) => [out * fx, q, p], -half, half);
      lines((p, q) => [p, q, out], -half, half); lines((p, q) => [q, p, out], -half, half);
      s.render(c.bg);
      return `Side ${n}: one face has ${n} × ${n} = ${n * n} squares, and the cube has ${n} × ${n} × ${n} = ${n ** 3} small cubes`;
    },
  };

  addLesson({
    id: 'proportion',
    group: 'Maths',
    title: 'Proportion',
    blocks: [
      { heading: 'The idea' },
      { text: 'One bag of apples costs 3 euros. Two bags cost 6, and ten bags cost 30. You did not need a formula for that. You simply felt that the price goes along with the number of bags. In maths we say that the price is <strong>proportional</strong> to the number of bags.' },
      { text: 'Almost every equation on this website starts like this. We change one thing, look at what happens to another thing, and ask: does it grow with it, or does it shrink? The sign for it is $\\propto$. So $y \\propto x$ is read as “y is proportional to x”.' },
      { figure: follow },

      { heading: 'Three kinds' },
      { steps: [
        { maths: tex`y \propto x`, why: 'Twice as much of one gives twice as much of the other. Twice the push gives twice the flow.' },
        { maths: tex`y \propto \frac{1}{x}`, why: 'Twice as much of one gives half of the other. If twice as many friends share a pizza, everybody gets half as much.' },
        { maths: tex`y \propto x^2`, why: 'Twice as much of one gives four times as much of the other. This happens with areas, because an area grows in two directions at once.' },
      ] },
      { text: 'The cube below shows why areas and volumes grow so fast. Make its side two times longer, and count.' },
      { figure: cube },

      { heading: 'From ∝ to =' },
      { text: 'The sign $\\propto$ tells you how things change, but it does not give you a number. To get a real equation, you need one more thing: a fixed number that connects the two sides. With the apples it is the price of one bag.' },
      { equation: tex`y \propto x \quad\Rightarrow\quad y = k\,x`, note: 'The number $k$ is called the constant. In physics it is often the most interesting part, because it belongs to the material. In <a href="#viscosity">viscosity</a> it is the thickness of the fluid. In <a href="#darcy">Darcy’s law</a> it is the permeability of the rock.' },
      { text: 'If something depends on several things, you find out about each one separately and then put them all together. Suppose you found that $y \\propto a$, $y \\propto b$ and $y \\propto 1/c$. Then:' },
      { equation: tex`y = k\,\frac{a\,b}{c}`, note: 'Things that make it bigger go on top. Things that make it smaller go at the bottom.' },
      { guess: {
        question: 'Guess first: a pizza with twice the diameter, how much more pizza is it?',
        options: ['Twice as much', 'Three times as much', 'Four times as much'],
        right: 2,
        explain: 'Pizza is an area, and area grows with the square: $2 \\times 2 = 4$. So one large pizza is often a better deal than two small ones.',
      } },

      { heading: 'Practice' },
      { check: [
        { question: '$y \\propto x$, and $y = 10$ when $x = 2$. What is $y$ when $x = 6$?', answer: '$x$ became 3 times bigger, so $y$ does too: $y = 30$.' },
        { question: '$y \\propto 1/x$, and $y = 12$ when $x = 1$. What is $y$ when $x = 4$?', answer: '$x$ became 4 times bigger, so $y$ becomes 4 times smaller: $y = 3$.' },
        { question: '$q = kA\\,\\Delta P/(\\mu L)$. You double $A$ and also double $L$. What happens to $q$?', answer: 'Nothing. $A$ is on top and doubles it, $L$ is at the bottom and halves it.' },
      ] },
    ],
  });
}
