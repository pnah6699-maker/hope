{
  const tex = String.raw;

  // ---------- A tap that changes, and the water it gives (2-D) ----------
  const rate = x => 1.2 + 0.55 * x + 0.5 * Math.sin(1.3 * x); // litres per minute
  const total = x => 1.2 * x + 0.275 * x * x - (0.5 / 1.3) * Math.cos(1.3 * x);
  const strips = {
    caption: 'The curve shows how much water comes out of a tap. Someone is slowly opening it. Every strip is a short time in which we act as if the flow stayed the same.',
    controls: [{ id: 'n', label: 'Number of strips', min: 2, max: 60, step: 1, value: 5 }],
    draw(ctx, w, h, v, t, c) {
      const small = w < 500, end = 6, left = w * 0.09, right = w * 0.96, base = h * 0.87, X = x => left + (x / end) * (right - left), Y = y => base - (y / 5.4) * (base - h * 0.1);
      const dx = end / v.n;
      let sum = 0;
      for (let i = 0; i < v.n; i++) {
        const y = rate(i * dx);
        sum += y * dx;
        ctx.fillStyle = '#f7c600';
        ctx.fillRect(X(i * dx), Y(y), X(dx) - X(0), base - Y(y));
        ctx.strokeStyle = c.bg; ctx.lineWidth = v.n > 30 ? 1 : 2;
        ctx.strokeRect(X(i * dx), Y(y), X(dx) - X(0), base - Y(y));
      }
      ctx.strokeStyle = c.accent; ctx.lineWidth = 4; ctx.lineJoin = 'round';
      ctx.beginPath(); for (let i = 0; i <= 100; i++) ctx.lineTo(X((end * i) / 100), Y(rate((end * i) / 100))); ctx.stroke();
      ctx.fillStyle = c.ink;
      ctx.fillRect(left, base, right - left, 2); ctx.fillRect(left, h * 0.08, 2, base - h * 0.08);
      ctx.font = ctx.font.replace('16px', small ? '13px' : '16px');
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left'; ctx.fillText('litres per minute', left + 8, h * 0.08);
      ctx.textAlign = 'right'; ctx.fillText('6 minutes', right, base + 15);
      return `The strips add up to ${sum.toFixed(1)} litres. The true amount is ${(total(end) - total(0)).toFixed(1)} litres.`;
    },
  };

  // ---------- Stacking discs into a round hill (3-D) ----------
  const discs = {
    caption: 'A round hill, built from flat discs like a stack of coins. The box shows a full cylinder with the same width and height.',
    smooth: true,
    turn: { yaw: 0.5, pitch: 0.32 },
    controls: [{ id: 'n', label: 'Number of discs', min: 2, max: 30, step: 1, value: 5 }],
    draw(ctx, w, h, v, t, c, target, view) {
      const s = space(ctx, view, w / 2, h * 0.52, h * 0.42), n = target.n, low = -0.6, tall = 1.2;
      let volume = 0; // as a share of the full cylinder
      for (let i = 0; i < n; i++) {
        const middle = (i + 0.5) / n, r = Math.sqrt(1 - middle); // the hill is 1 − r² high, so r² = 1 − height
        volume += (r * r) / n;
        s.tube(0, 0, low + (tall * i) / n, low + (tall * (i + 1)) / n, r, { level: low + (tall * (i + 1)) / n, fill: i % 2 ? c.second : '#2f93a3', edge: n > 18 ? null : c.ink, width: 1 });
      }
      for (const z of [low, low + tall]) for (let i = 0; i < 48; i++) {
        const p = k => [Math.cos((k * Math.PI) / 24), Math.sin((k * Math.PI) / 24), z];
        s.line(p(i), p(i + 1), c.soft, 1.5);
      }
      for (let i = 0; i < 4; i++) s.line([Math.cos((i * Math.PI) / 2), Math.sin((i * Math.PI) / 2), low], [Math.cos((i * Math.PI) / 2), Math.sin((i * Math.PI) / 2), low + tall], c.soft, 1.5);
      s.render(c.bg);
      return `${n} discs together fill ${(100 * volume).toFixed(0)}% of the cylinder`;
    },
  };

  addLesson({
    id: 'integral',
    group: 'Maths',
    title: 'Integral',
    needs: ['slope'],
    blocks: [
      { heading: 'The idea' },
      { text: 'A tap gives 3 litres per minute. How much water do you have after 6 minutes? Easy: $3 \\times 6 = 18$ litres. But now a child keeps playing with the handle, so the flow goes up and down all the time. What do you multiply now?' },
      { text: 'Here is a way out. Cut the time into short pieces. In one short piece the flow hardly changes, so there you may multiply as usual. Then add all the pieces together. If the pieces are not short enough, make them shorter.' },
      { figure: strips },
      { text: 'With a few strips you are a bit wrong, because there are gaps under the curve. With many strips the gaps almost disappear. When the strips are as thin as you can imagine, the answer is exact. This is called an <strong>integral</strong>. It is just a very careful way of adding things up.' },

      { heading: 'How to read it' },
      { equation: tex`V = \int_0^6 q\,dt`, note: 'The long $\\int$ is an old letter S, for “sum”. $q\\,dt$ is one thin strip: its height $q$ times its width $dt$. The small numbers tell you where to start and where to stop.' },
      { text: 'So you can read the whole line as: “add up all the little pieces of $q$ times $dt$, from 0 to 6 minutes”.' },

      { heading: 'The opposite of a slope' },
      { text: 'There is a wonderful shortcut, and it is why we do not have to add thousands of strips by hand. A <a href="#slope">derivative</a> takes a total and tells you how fast it is growing. An integral takes how fast something is growing and gives you back the total. They undo each other, like locking and unlocking a door.' },
      { text: 'So to find an integral, you ask a question backwards: <strong>which curve has this slope?</strong>' },
      { steps: [
        { maths: tex`\int k\,dx = k\,x`, why: 'Because the slope of $kx$ is $k$.' },
        { maths: tex`\int 2x\,dx = x^2`, why: 'Because the slope of $x^2$ is $2x$.' },
        { maths: tex`\int \frac{1}{x}\,dx = \ln x`, why: 'Because the slope of $\\ln x$ is $1/x$. We need this one for <a href="#well">flow to a well</a>.' },
        { maths: tex`\int_a^b 2x\,dx = b^2 - a^2`, why: 'To go from $a$ to $b$, take the total at the end and subtract the total at the start.' },
      ] },

      { heading: 'Adding up a shape' },
      { text: 'You can add up other things than strips. A round shape can be cut into thin discs, like slices of a carrot. In <a href="#pipe-flow">pipe flow</a>, the speed of the fluid makes a round hill like the one below: fast in the middle and zero at the edge. How much fluid passes is the volume of this hill.' },
      { figure: discs },
      { text: 'The hill fills exactly half of the cylinder around it. That is the reason why the average speed in the pipe is half of the highest speed.' },
      { guess: {
        question: 'Guess first: you know the speed of a car at every moment of a trip. What do you get if you add up speed × time over the whole trip?',
        options: ['The distance', 'The average speed', 'The acceleration'],
        right: 0,
        explain: 'Each little piece of speed × time is a little piece of road. Together they make the whole distance.',
      } },

      { heading: 'Practice' },
      { check: [
        { question: 'Water flows at a steady 4 m³ per hour. What is $\\int_0^5 4\\,dt$?', answer: '$4 \\times 5 = 20\\ \\text{m}^3$. If nothing changes, an integral is just a multiplication.' },
        { question: 'What is $\\int_1^3 2x\\,dx$?', answer: '$3^2 - 1^2 = 9 - 1 = 8$.' },
        { question: 'Why does the answer get better when you use more strips?', answer: 'In a thinner strip the curve changes less, so the part you miss or add by mistake is smaller.' },
      ] },
    ],
  });
}
