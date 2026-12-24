{
  const tex = String.raw;

  // ---------- Comparing a point with its neighbours (2-D) ----------
  const line = x => 0.5 + 0.3 * Math.sin(x * 1.55 + 0.2), bend = x => -0.3 * 1.55 ** 2 * Math.sin(x * 1.55 + 0.2);
  const neighbours = {
    caption: 'The white dot is the average of the two neighbours. Is it above or below the line?',
    smooth: true,
    controls: [{ id: 'x', label: 'Where you are', min: 0.6, max: 5.4, step: 0.1, value: 1, unit: '' }],
    draw(ctx, w, h, v, t, c, target) {
      const X = x => (x / 6) * w, Y = y => h * (0.96 - 0.92 * y), d = 0.55, x = v.x;
      ctx.strokeStyle = c.second; ctx.lineWidth = 5; ctx.lineJoin = 'round';
      ctx.beginPath(); for (let i = 0; i <= 120; i++) ctx.lineTo(X(i / 20), Y(line(i / 20))); ctx.stroke();
      const a = line(x - d), b = line(x + d), middle = (a + b) / 2, here = line(x);
      ctx.strokeStyle = c.ink; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(X(x - d), Y(a)); ctx.lineTo(X(x + d), Y(b)); ctx.stroke(); ctx.setLineDash([]);
      if (Math.abs(middle - here) * h > 9) arrow(ctx, X(x), Y(here), X(x), Y(middle), c.accent, 5);
      const spot = (px, py, fill) => { ctx.beginPath(); ctx.arc(X(px), Y(py), 7, 0, 2 * Math.PI); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = '#1b1a17'; ctx.lineWidth = 2; ctx.stroke(); };
      spot(x - d, a, c.second); spot(x + d, b, c.second); spot(x, middle, '#ffffff'); spot(x, here, c.accent);
      const now = bend(target.x);
      return Math.abs(now) < 0.09 ? 'Almost straight here: the second derivative is about 0' : now > 0 ? 'Bent like a bowl: the neighbours are higher. The second derivative is positive.' : 'Bent like a hill: the neighbours are lower. The second derivative is negative.';
    },
  };

  // ---------- The slope on each side of a point, driven by the derivation (2-D) ----------
  const twoSlopes = {
    caption: 'Three points on a line, all the same distance dx apart.',
    smooth: true,
    draw(ctx, w, h, v, t, c, target) {
      ctx.font = 'italic ' + ctx.font.replace('16px', w < 500 ? '15px' : '19px');
      ctx.textBaseline = 'middle';
      const xs = [0.22, 0.5, 0.78].map(f => f * w), ys = [0.3, 0.7, 0.42].map(f => f * h);
      ctx.strokeStyle = c.line; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(xs[0] - w * 0.1, h * 0.03); ctx.quadraticCurveTo(xs[0] + w * 0.13, h * 0.69, xs[1], ys[1]); ctx.quadraticCurveTo(xs[2] - w * 0.08, h * 0.7, xs[2] + w * 0.12, h * 0.12); ctx.stroke();
      const part = (i, colour, on, name, dx) => {
        if (on < 0.02) return;
        ctx.globalAlpha = on;
        ctx.strokeStyle = colour; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(xs[i], ys[i]); ctx.lineTo(xs[i + 1], ys[i + 1]); ctx.stroke();
        ctx.fillStyle = colour; ctx.textAlign = 'center';
        ctx.fillText(name, (xs[i] + xs[i + 1]) / 2 + dx, (ys[i] + ys[i + 1]) / 2 - 18);
        ctx.globalAlpha = 1;
      };
      part(0, c.second, v.left, 'slope before', w * 0.1);
      part(1, c.accent, v.right, 'slope after', -w * 0.09);
      ['P left', 'P', 'P right'].forEach((name, i) => {
        ctx.fillStyle = c.ink;
        ctx.beginPath(); ctx.arc(xs[i], ys[i], 8, 0, 2 * Math.PI); ctx.fill();
        ctx.textAlign = i === 0 ? 'right' : i === 2 ? 'left' : 'center';
        ctx.fillText(name, xs[i] + [-14, 0, 14][i], ys[i] + [0, 22, 0][i]);
      });
      ctx.textAlign = 'center';
      for (const i of [0, 1]) { arrow(ctx, (xs[i] + xs[i + 1]) / 2 - 18, h * 0.93, xs[i] + 4, h * 0.93, c.ink, 2); arrow(ctx, (xs[i] + xs[i + 1]) / 2 + 18, h * 0.93, xs[i + 1] - 4, h * 0.93, c.ink, 2); ctx.fillText('dx', (xs[i] + xs[i + 1]) / 2, h * 0.93); }
    },
  };

  addLesson({
    id: 'curvature',
    group: 'Maths',
    title: 'Second derivative',
    needs: ['slope', 'partial'],
    blocks: [
      { heading: 'The idea' },
      { text: 'In a car, the first derivative is your speed: it tells you how fast your place is changing. But your speed can change too. When you press the pedal, you feel yourself pushed into the seat. That is the <strong>second derivative</strong>: how fast the <strong>speed</strong> is changing. So a second derivative is simply the slope of a slope.' },
      { text: 'On a drawn line you can see it with your eyes. If the slope never changes, the line is straight. If the slope does change, the line is <strong>bent</strong>. So the second derivative tells you how much a line bends, and in which direction.' },
      { figure: neighbours },

      { heading: 'The easy way to see it' },
      { text: 'The picture above shows the best trick for understanding it. Look at one point and at its two neighbours, and take the average of the neighbours. Then ask: is my point lower or higher than this average?' },
      { steps: [
        { maths: tex`\frac{d^2P}{dx^2} > 0`, why: 'The point is <strong>lower</strong> than its neighbours’ average. The line is bent like a bowl.' },
        { maths: tex`\frac{d^2P}{dx^2} < 0`, why: 'The point is <strong>higher</strong> than the average. The line is bent like a hill.' },
        { maths: tex`\frac{d^2P}{dx^2} = 0`, why: 'The point is exactly at the average. The line is straight here.' },
      ] },

      { heading: 'Why neighbours?' },
      { text: 'It is not obvious that “the slope of the slope” has anything to do with neighbours. But if you write it out, you will see it.' },
      { build: {
        figure: twoSlopes,
        steps: [
          { maths: tex`\text{before} = \frac{P - P_{\text{left}}}{dx}`, why: 'The slope from the left neighbour to our point.', set: { left: 1, right: 0 } },
          { maths: tex`\text{after} = \frac{P_{\text{right}} - P}{dx}`, why: 'The slope from our point to the right neighbour.', set: { left: 1, right: 1 } },
          { maths: tex`\frac{\text{after} - \text{before}}{dx}`, why: 'How much did the slope change, for each bit of distance? That is the slope of the slope.', set: { left: 1, right: 1 } },
          { maths: tex`\frac{d^2P}{dx^2} = \frac{P_{\text{left}} + P_{\text{right}} - 2P}{dx^2}`, why: 'Put the two slopes in and tidy up. The two neighbours are added, and our own point is taken away twice. This is exactly the comparison with the average.', set: { left: 1, right: 1 } },
        ],
      } },
      { text: 'The notation $d^2P/dx^2$ looks strange. The little 2 does not mean that anything is squared. It means that you took the derivative two times. With curly letters, $\\partial^2 P/\\partial x^2$, it means the same, while everything else stands still.' },

      { heading: 'Where you meet it' },
      { text: 'Nature seems to like averages. If a place is colder than its surroundings, heat flows in and it gets warmer. If the pressure at a place is lower than around it, fluid flows in and the pressure rises. In both cases the place moves towards the average of its neighbours. That is why a second derivative sits in the <a href="#diffusivity">diffusivity equation</a>, and in the friction part of <a href="#navier-stokes">Navier–Stokes</a>.' },
      { guess: {
        question: 'Guess first: a line goes steeply upwards, but it is perfectly straight. What is its second derivative?',
        options: ['Large', 'Zero', 'Negative'],
        right: 1,
        explain: 'Steep is not the same as bent. The slope is large, but it never changes, so the slope of the slope is zero.',
      } },

      { heading: 'Practice' },
      { check: [
        { question: 'The pressures at three places are 100, 90 and 100 bar. Is the second derivative in the middle positive or negative?', answer: 'Positive. The neighbours’ average is 100, and the middle is lower. It is the bottom of a bowl.' },
        { question: 'What is the second derivative of $y = x^2$?', answer: 'The first derivative is $2x$, and the slope of $2x$ is 2. So it is 2 everywhere.' },
        { question: 'You drive at a steady 90 km/h. What is the second derivative of your distance?', answer: 'Zero. You are moving fast, but your speed does not change.' },
      ] },
    ],
  });
}
