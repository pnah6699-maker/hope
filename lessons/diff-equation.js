{
  const tex = String.raw;

  // ---------- A leaking tank and its graph (3-D tank beside a graph) ----------
  const step = stopwatch();
  let time = 0;
  const leak = {
    caption: 'A tank with a hole in the bottom. The fuller it is, the faster it leaks.',
    animate: true,
    turn: { yaw: 0.4, pitch: 0.25 },
    controls: [
      { id: 'k', label: 'Size of the hole', min: 1, max: 5, step: 1, value: 2, unit: '' },
      { id: 'start', label: 'Level at the start', min: 40, max: 100, step: 10, value: 100, unit: 'cm' },
    ],
    draw(ctx, w, h, v, t, c, target, view) {
      time = (time + step(t).dt) % 9;
      const k = v.k * 0.16, now = v.start * Math.exp(-k * time), small = w < 500;
      const s = space(ctx, view, w * 0.21, h * 0.5, Math.min(h * 0.4, w * 0.17)), low = -0.8, tall = 1.75;
      s.tube(0, 0, low, low + tall, 0.62, { level: low + (tall * now) / 105, fill: c.second, edge: c.ink, width: 2 });
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w * 0.42, h); ctx.clip();
      s.render(c.bg);
      const out = s.at([0, 0, low]);
      ctx.fillStyle = c.second;
      const pace = 0.4 + now / 60;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(out.x, out.y + 10 + ((time * pace + i / 4) % 1) * h * 0.1, 2 + now / 40, 0, 2 * Math.PI); ctx.fill(); }
      ctx.restore();
      const left = w * 0.52, right = w * 0.96, base = h * 0.86, top = h * 0.1, X = q => left + (q / 9) * (right - left), Y = q => base - (q / 105) * (base - top);
      ctx.font = ctx.font.replace('16px', small ? '12px' : '15px');
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = c.line; ctx.lineWidth = 3;
      ctx.beginPath(); for (let i = 0; i <= 80; i++) ctx.lineTo(X((9 * i) / 80), Y(v.start * Math.exp((-k * 9 * i) / 80))); ctx.stroke();
      ctx.strokeStyle = c.second; ctx.lineWidth = 5;
      ctx.beginPath(); for (let i = 0; i <= 80; i++) ctx.lineTo(X((time * i) / 80), Y(v.start * Math.exp((-k * time * i) / 80))); ctx.stroke();
      const slope = -k * now, reach = 1.1;
      ctx.strokeStyle = c.accent; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(X(time), Y(now)); ctx.lineTo(X(Math.min(9, time + reach)), Y(Math.max(0, now + slope * Math.min(reach, 9 - time)))); ctx.stroke();
      ctx.fillStyle = c.accent;
      ctx.beginPath(); ctx.arc(X(time), Y(now), 7, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = c.ink;
      ctx.fillRect(left, base, right - left, 2); ctx.fillRect(left, top, 2, base - top);
      ctx.textAlign = 'left'; ctx.fillText('level', left + 7, top);
      ctx.textAlign = 'right'; ctx.fillText('time', right, base + 14);
      return `Level ${now.toFixed(0)} cm: it is falling by ${(k * now).toFixed(1)} cm every second`;
    },
  };

  // ---------- Solving it with small steps (2-D) ----------
  const steps = {
    caption: 'Grey: the true curve. Red: our guess. In each step we go straight ahead in the direction the rule gives us, and then look again.',
    controls: [{ id: 'n', label: 'Number of steps', min: 1, max: 30, step: 1, value: 4 }],
    draw(ctx, w, h, v, t, c) {
      const left = w * 0.08, right = w * 0.95, base = h * 0.87, top = h * 0.09, end = 3, X = q => left + (q / end) * (right - left), Y = q => base - (q / 105) * (base - top);
      ctx.strokeStyle = c.line; ctx.lineWidth = 7; ctx.lineJoin = 'round';
      ctx.beginPath(); for (let i = 0; i <= 100; i++) ctx.lineTo(X((end * i) / 100), Y(100 * Math.exp((-0.9 * end * i) / 100))); ctx.stroke();
      const dt = end / v.n, points = [[0, 100]];
      for (let i = 0; i < v.n; i++) { const [q, y] = points[i]; points.push([q + dt, y - 0.9 * y * dt]); }
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, base + 2); ctx.clip();
      ctx.strokeStyle = c.accent; ctx.lineWidth = 3.5;
      ctx.beginPath(); points.forEach(([q, y]) => ctx.lineTo(X(q), Y(y))); ctx.stroke();
      ctx.fillStyle = c.accent;
      for (const [q, y] of points) { ctx.beginPath(); ctx.arc(X(q), Y(y), v.n > 15 ? 4 : 6, 0, 2 * Math.PI); ctx.fill(); }
      ctx.restore();
      ctx.fillStyle = c.ink;
      ctx.fillRect(left, base, right - left, 2); ctx.fillRect(left, top, 2, base - top);
      ctx.font = ctx.font.replace('16px', w < 500 ? '13px' : '16px');
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left'; ctx.fillText('level', left + 8, top);
      ctx.textAlign = 'right'; ctx.fillText('time', right, base + 15);
      const last = points[v.n][1], real = 100 * Math.exp(-0.9 * end);
      return v.n < 3 ? 'The steps are far too big. The guess falls right through the floor.' : `At the end our guess is ${last.toFixed(1)} cm. The true level is ${real.toFixed(1)} cm.`;
    },
  };

  addLesson({
    id: 'diff-equation',
    group: 'Maths',
    title: 'Differential equation',
    needs: ['slope', 'integral'],
    blocks: [
      { heading: 'The idea' },
      { text: 'In a normal equation you look for a number. For example, $x + 3 = 5$, so $x$ is 2. In a <strong>differential equation</strong> you look for a whole curve. The equation does not tell you what the curve is. It only tells you a rule for how the curve <strong>changes</strong>, and you have to find out where that leads.' },
      { text: 'Here is a rule like that. A tank has a hole in it. When it is full, the water shoots out. When it is almost empty, it only drips. In one sentence: <strong>the higher the level, the faster it falls</strong>.' },
      { figure: leak },
      { text: 'Watch the red line on the graph. It shows how fast the level is falling right now. It is steep in the beginning and gets flatter and flatter, because there is less and less water to push.' },

      { heading: 'Writing the rule' },
      { equation: tex`\frac{dh}{dt} = -k\,h`, note: 'On the left is how fast the level $h$ changes. On the right is the rule: it depends on $h$ itself, and the minus sign says that the level goes down. $k$ tells you how big the hole is. (For a real hole the rule is slightly different, but this simple one is found everywhere in nature.)' },
      { text: 'A differential equation is just that: an equation with a <a href="#slope">derivative</a> in it.' },

      { heading: 'Solving it by walking' },
      { text: 'How do you get from the rule to the curve? You can do it like a walker with a compass. You know where you start. The rule tells you the direction. Take a small step that way. Now you are at a new place, so ask the rule again, and take the next step. Computers solve the hardest equations in the world in exactly this way.' },
      { figure: steps },
      { text: 'With small steps you stay very close to the true curve. For simple rules like ours, somebody has already found the exact answer:' },
      { equation: tex`h = h_0\,e^{-k\,t}`, note: '$h_0$ is the level at the start. $e$ is the same special number as in the <a href="#logarithm">logarithm</a> lesson. The curve loses the same <strong>share</strong> of its height in every second.' },

      { heading: 'Start and edges' },
      { text: 'Go back to the tank and change the level at the start. The rule is the same, but the curve is different. So the rule alone is not enough. You also have to say where you begin. This is called the <strong>initial condition</strong>.' },
      { text: 'In a reservoir the pressure depends on time and also on place. Then you need one more piece of information: what happens at the edges. Is the rock closed there, or does water come in? These are the <strong>boundary conditions</strong>. The same <a href="#diffusivity">diffusivity equation</a> gives a different answer for a closed reservoir than for an open one.' },
      { guess: {
        question: 'Guess first: two tanks have the same hole, but one starts twice as full. When is it down to half of its starting level?',
        options: ['At the same time as the other', 'Twice as late', 'Four times as late'],
        right: 0,
        explain: 'The fuller tank has more to lose, but it also loses it faster. With this rule, both need the same time to fall to half.',
      } },

      { heading: 'Practice' },
      { check: [
        { question: 'What is the difference between a normal equation and a differential equation?', answer: 'In a normal equation you look for a number. In a differential equation you look for a curve, and you know only how it changes.' },
        { question: 'What does the rule $dy/dt = 5$ describe?', answer: 'Something that grows by 5 every second, all the time. The curve is a straight line.' },
        { question: 'What does the rule $dP/dt = 0$ describe?', answer: 'Something that does not change. This is steady state.' },
      ] },
    ],
  });
}
