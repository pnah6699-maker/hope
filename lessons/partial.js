{
  const tex = String.raw;
  const land = (x, y) => 0.55 * Math.exp(-((x - 0.25) ** 2) * 1.6 - (y + 0.15) ** 2 * 2.2) + 0.32 * Math.exp(-((x + 0.75) ** 2) * 5 - (y - 0.4) ** 2 * 4);

  // ---------- Cutting a landscape in one direction (3-D) ----------
  const cuts = [{ value: 0, label: 'Walk along x' }, { value: 1, label: 'Walk along y' }];
  const slices = {
    caption: 'A landscape. The red path is where you walk if you change only one of the two directions. The straight line shows how steep the path is at the dot.',
    smooth: true,
    turn: { yaw: 0.5, pitch: 0.55 },
    controls: [
      { id: 'way', label: 'Direction', value: 0, options: cuts },
      { id: 'x', label: 'Place, x', min: -1, max: 1, step: 0.1, value: -0.3, unit: '' },
      { id: 'y', label: 'Place, y', min: -0.7, max: 0.7, step: 0.1, value: -0.2, unit: '' },
    ],
    draw(ctx, w, h, v, t, c, target, view) {
      const s = space(ctx, view, w / 2, h * 0.58, Math.min(h * 0.52, w * 0.34)), nx = 26, ny = 18, alongX = target.way === 0;
      const at = (i, j) => { const x = -1.2 + (2.4 * i) / nx, y = -0.85 + (1.7 * j) / ny; return [x, y, land(x, y)]; };
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const points = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], level = points.reduce((q, p) => q + p[2], 0) / 4;
        // The path is drawn on the pieces of the landscape that it crosses.
        const f = alongX ? (v.y - points[0][1]) / (1.7 / ny) : (v.x - points[0][0]) / (2.4 / nx);
        const between = (p, q) => p.map((n, m) => n + (q[m] - n) * f);
        const mark = f >= 0 && f < 1 ? { colour: c.accent, width: 4, points: alongX ? [between(points[0], points[3]), between(points[1], points[2])] : [between(points[0], points[1]), between(points[3], points[2])] } : null;
        s.face(points, `hsl(190 46% ${Math.round(38 + 60 * level)}%)`, { edge: 'rgba(0,0,0,.2)', width: 0.7, mark });
      }
      const e = 1e-3, slopeOf = (x, y) => (alongX ? (land(x + e, y) - land(x - e, y)) / (2 * e) : (land(x, y + e) - land(x, y - e)) / (2 * e));
      const m = slopeOf(v.x, v.y), z = land(v.x, v.y), d = 0.42;
      const end = k => (alongX ? [v.x + k * d, v.y, z + k * d * m + 0.01] : [v.x, v.y + k * d, z + k * d * m + 0.01]);
      ctx.font = 'italic ' + ctx.font.replace('16px', w < 500 ? '15px' : '19px');
      s.text('x', [1.32, -0.85, 0], c.ink); s.text('y', [-1.2, 0.98, 0], c.ink);
      s.keep([0, 0, 0.75]);
      s.render(c.bg, { surface: true });
      const [p, q, here] = [end(-1), end(1), [v.x, v.y, z]].map(s.at);
      ctx.strokeStyle = '#1b1a17'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      ctx.fillStyle = '#f7c600'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(here.x, here.y, 7, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      const now = slopeOf(target.x, target.y), sign = now < 0 ? '−' : '+';
      return `${alongX ? '∂z/∂x' : '∂z/∂y'} = ${sign}${Math.abs(now).toFixed(2)}: ${Math.abs(now) < 0.04 ? 'flat' : now > 0 ? 'uphill' : 'downhill'} in this direction`;
    },
  };

  // ---------- Pressure that depends on place and time (2-D) ----------
  const step = stopwatch();
  let clock = 0;
  const pressure = (x, time) => 0.9 - 0.75 * Math.exp(-((x + 0.05) ** 2) / (0.02 + 0.07 * time)) * (time / (time + 0.35));
  const freeze = {
    caption: 'The pressure along a rock after a well on the left is opened. It depends on two things: the place and the time.',
    animate: true,
    controls: [
      { id: 'mode', label: 'What stays still', value: 0, options: [{ value: 0, label: 'Stop the clock' }, { value: 1, label: 'Stay in one place' }] },
      { id: 'x', label: 'Place', min: 10, max: 90, step: 5, value: 30, unit: 'm' },
    ],
    draw(ctx, w, h, v, t, c) {
      const { dt } = step(t);
      if (v.mode === 1) clock = (clock + dt * 0.55) % 5; else if (!clock) clock = 1.2;
      const small = w < 500, X = x => w * 0.07 + x * w * 0.88, Y = p => h * (0.95 - 0.87 * p), x = v.x / 100;
      ctx.font = ctx.font.replace('16px', small ? '13px' : '16px');
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      if (v.mode === 1) for (const old of [0.15, 0.5, 1.2, 2.4, 4]) {
        ctx.strokeStyle = c.line; ctx.lineWidth = 2;
        ctx.beginPath(); for (let i = 0; i <= 80; i++) ctx.lineTo(X(i / 80), Y(pressure(i / 80, old))); ctx.stroke();
      }
      ctx.strokeStyle = c.second;
      ctx.lineWidth = 5;
      ctx.beginPath(); for (let i = 0; i <= 80; i++) ctx.lineTo(X(i / 80), Y(pressure(i / 80, clock))); ctx.stroke();
      ctx.fillStyle = c.ink;
      ctx.fillRect(X(0), Y(0), X(1) - X(0), 2);
      ctx.fillRect(X(0), Y(1), 2, Y(0) - Y(1));
      ctx.textAlign = 'left'; ctx.fillText('Pressure', X(0) + 8, Y(1) + 4);
      ctx.textAlign = 'right'; ctx.fillText('Place, x', X(1), Y(0) - 13);
      const p = pressure(x, clock), e = 1e-3;
      if (v.mode === 0) {
        const m = (pressure(x + e, clock) - pressure(x - e, clock)) / (2 * e);
        ctx.strokeStyle = c.accent; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(X(x - 0.12), Y(p - 0.12 * m)); ctx.lineTo(X(x + 0.12), Y(p + 0.12 * m)); ctx.stroke();
      } else {
        ctx.setLineDash([5, 5]); ctx.strokeStyle = c.ink; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(X(x), Y(1)); ctx.lineTo(X(x), Y(0)); ctx.stroke(); ctx.setLineDash([]);
        const rate = (pressure(x, clock + e) - pressure(x, clock)) / e, long = rate * h * 0.75;
        if (Math.abs(long) > 4) arrow(ctx, X(x) + 14, Y(p), X(x) + 14, Y(p) - long, c.accent, 5);
      }
      ctx.fillStyle = c.accent;
      ctx.beginPath(); ctx.arc(X(x), Y(p), 7, 0, 2 * Math.PI); ctx.fill();
      return v.mode === 0 ? 'Time is frozen. ∂P/∂x is the slope of the line at this place.' : 'You stand still. ∂P/∂t is how fast the pressure changes while you wait.';
    },
  };

  addLesson({
    id: 'partial',
    group: 'Maths',
    title: 'Partial derivative',
    needs: ['slope'],
    blocks: [
      { heading: 'The idea' },
      { text: 'Stand on the side of a hill and ask: “How steep is it here?” Again there is no single answer. If you walk straight up, it is steep. If you walk along the side of the hill, it may be completely flat. The steepness depends on which way you go.' },
      { text: 'So we do something simple. We choose one direction, keep everything else still, and measure the slope only in that direction. That is all a <strong>partial derivative</strong> is. To show that we did this, we write a curly $\\partial$ in place of the normal $d$.' },
      { figure: slices },
      { equation: tex`\frac{\partial z}{\partial x}`, note: 'Read it like this: “How fast does $z$ change when I move along $x$ and touch nothing else?”' },

      { heading: 'Place and time' },
      { text: 'In a reservoir the pressure depends on <strong>where</strong> you are and on <strong>when</strong> you look. So there are two natural questions, and each has its own curly derivative.' },
      { figure: freeze },
      { steps: [
        { maths: tex`\frac{\partial P}{\partial x}`, why: 'Stop the clock and walk along the rock. It is like looking at a photo. This is the slope that makes the fluid move.' },
        { maths: tex`\frac{\partial P}{\partial t}`, why: 'Stand still at one place and look at your watch. It is like watching the needle of a pressure gauge.' },
      ] },
      { text: 'If you see $\\partial$ in an equation, do not be afraid of it. You calculate it exactly like a normal <a href="#slope">derivative</a>. All other letters are simply treated like fixed numbers for a moment.' },
      { guess: {
        question: 'Guess first: $z = x^2 + 5y$. What is $\\partial z/\\partial x$?',
        options: ['2x', '2x + 5', '5'],
        right: 0,
        explain: 'Only $x$ is moving. The part $5y$ stays still, so it does not change, and its slope is zero. What is left is the slope of $x^2$, which is $2x$.',
      } },

      { heading: 'Practice' },
      { check: [
        { question: '$z = x^2 + 5y$. What is $\\partial z/\\partial y$?', answer: '$5$. Now $x^2$ is the part that stands still.' },
        { question: 'What does $\\partial P/\\partial t = 0$ tell you?', answer: 'The pressure at that place does not change with time. This is called steady state.' },
        { question: 'You stand at the exact top of a hill. What are the two partial derivatives there?', answer: 'Both are zero. In whatever direction you begin to walk, the first step is flat.' },
      ] },
    ],
  });
}
