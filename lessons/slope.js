{
  const tex = String.raw;
  const hill = x => 0.5 + 0.32 * Math.sin(1.35 * x - 0.6) + 0.08 * x; // height of the curve
  const steep = x => 0.32 * 1.35 * Math.cos(1.35 * x - 0.6) + 0.08;

  // ---------- From a big step to a tiny step, driven by the derivation (2-D) ----------
  const shrink = {
    caption: 'The curve could be anything that changes: a height, a pressure, a price.',
    smooth: true,
    draw(ctx, w, h, v, t, c, target) {
      const small = w < 500, X = x => w * 0.06 + (x / 4) * w * 0.88, Y = y => h * (0.98 - 0.86 * y);
      ctx.font = 'italic ' + ctx.font.replace('16px', small ? '16px' : '20px');
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = c.second;
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.beginPath(); for (let i = 0; i <= 100; i++) ctx.lineTo(X(i / 25), Y(hill(i / 25))); ctx.stroke();
      const x = 0.55, dx = v.dx, y = hill(x), y2 = hill(x + dx), m = (y2 - y) / dx;
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.beginPath(); const far = Math.max(1.2, dx + 0.4); ctx.moveTo(X(x - 0.45), Y(y - 0.45 * m)); ctx.lineTo(X(x + far), Y(y + far * m)); ctx.stroke();
      if (dx > 0.12) {
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(X(x), Y(y)); ctx.lineTo(X(x + dx), Y(y)); ctx.lineTo(X(x + dx), Y(y2)); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = c.ink;
        ctx.textAlign = 'center';
        if (dx > 0.3) ctx.fillText('Δx', (X(x) + X(x + dx)) / 2, Y(y) + 16);
        ctx.textAlign = 'left';
        if (dx > 0.3) ctx.fillText('Δy', X(x + dx) + 9, (Y(y) + Y(y2)) / 2);
      }
      ctx.fillStyle = c.accent;
      for (const q of [x, x + dx]) { ctx.beginPath(); ctx.arc(X(q), Y(hill(q)), 7, 0, 2 * Math.PI); ctx.fill(); }
      return `Slope of the red line: ${m.toFixed(2)}`;
    },
  };

  // ---------- Walking along the curve (2-D) ----------
  const walk = {
    caption: 'Top: a curve. Bottom: its slope at every place. The red line touches the curve and shows how steep it is.',
    smooth: true,
    controls: [{ id: 'x', label: 'Where you are', min: 0, max: 4, step: 0.05, value: 0.4, unit: '' }],
    draw(ctx, w, h, v, t, c, target) {
      const small = w < 500, X = x => w * 0.07 + (x / 4) * w * 0.88, Y = y => h * (0.56 - 0.5 * y) + h * 0.02, zero = h * 0.83, Z = m => zero - m * h * 0.25;
      ctx.font = ctx.font.replace('16px', small ? '12px' : '15px');
      ctx.textBaseline = 'middle';
      const m = steep(v.x), y = hill(v.x);
      ctx.fillStyle = c.accent;
      ctx.globalAlpha = 0.22;
      ctx.beginPath(); ctx.moveTo(X(0), zero);
      for (let i = 0; i <= 80; i++) { const q = (v.x * i) / 80; ctx.lineTo(X(q), Z(steep(q))); }
      ctx.lineTo(X(v.x), zero); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineJoin = 'round';
      const curve = (f, colour, width, to) => { ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.beginPath(); for (let i = 0; i <= 100; i++) ctx.lineTo(X((to * i) / 100), f((to * i) / 100)); ctx.stroke(); };
      curve(x => Y(hill(x)), c.second, 5, 4);
      curve(x => Z(steep(x)), c.line, 3, 4);
      curve(x => Z(steep(x)), c.accent, 4, Math.max(0.01, v.x));
      ctx.fillStyle = c.ink;
      ctx.fillRect(X(0), zero, X(4) - X(0), 2);
      ctx.textAlign = 'left';
      ctx.fillText('the curve', X(0) + 4, h * 0.05);
      ctx.fillText('its slope', X(0) + 4, h * 0.64);
      ctx.textAlign = 'right';
      ctx.fillText('0', X(0) - 5, zero);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(X(v.x - 0.45), Y(y - 0.45 * m)); ctx.lineTo(X(v.x + 0.45), Y(y + 0.45 * m)); ctx.stroke();
      ctx.fillStyle = c.accent;
      for (const q of [Y(y), Z(m)]) { ctx.beginPath(); ctx.arc(X(v.x), q, 7, 0, 2 * Math.PI); ctx.fill(); }
      const now = steep(target.x);
      return Math.abs(now) < 0.03 ? 'Flat here: the slope is about 0' : now > 0 ? `Going up: the slope is +${now.toFixed(2)}` : `Going down: the slope is −${Math.abs(now).toFixed(2)}`;
    },
  };

  // ---------- A square that grows a little, driven by the derivation (2-D) ----------
  const square = {
    caption: 'A square with the side x. Its area is x².',
    smooth: true,
    draw(ctx, w, h, v, t, c, target) {
      const size = h * 0.62, d = size * v.dx, left = w / 2 - (size + d) / 2, bottom = h * 0.9;
      ctx.font = 'italic ' + ctx.font.replace('16px', w < 500 ? '16px' : '20px');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.second;
      ctx.globalAlpha = 0.45;
      ctx.fillRect(left, bottom - size, size, size);
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = '#f7c600';
      ctx.fillRect(left, bottom - size - d, size, d);
      ctx.fillRect(left + size, bottom - size, d, size);
      ctx.globalAlpha = 1;
      ctx.fillStyle = c.accent;
      ctx.fillRect(left + size, bottom - size - d, d, d);
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(left, bottom - size - d, size + d, size + d);
      ctx.fillStyle = c.ink;
      ctx.fillText('x²', left + size / 2, bottom - size / 2);
      ctx.fillText('x', left - 14, bottom - size / 2);
      ctx.fillText('x', left + size / 2, bottom + 13);
      if (v.dx > 0.09) {
        ctx.fillText('x·dx', left + size / 2, bottom - size - d / 2);
        ctx.save(); ctx.translate(left + size + d / 2, bottom - size / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('x·dx', 0, 0); ctx.restore();
      }
    },
  };

  addLesson({
    id: 'slope',
    group: 'Maths',
    title: 'Derivative',
    needs: ['proportion'],
    blocks: [
      { heading: 'The idea' },
      { text: 'You are cycling up a hill. Some parts are easy, some are so steep that you have to get off and push. If someone asks “how steep is this hill?”, there is no single answer. It depends on where you are. The <strong>derivative</strong> is the answer for one exact spot. It tells you how quickly something is changing, right here.' },
      { text: 'You already know one derivative from daily life: the speed on the dashboard of a car. It does not tell you how far you have driven. It tells you how fast that distance is changing at this very moment.' },

      { heading: 'Building it' },
      { text: 'Steepness is easy to measure if you take a big step: see how far you went up, and divide by how far you went forward. The problem is that the hill may bend in between. So we make the step smaller and smaller.' },
      { build: {
        figure: shrink,
        steps: [
          { maths: tex`\text{slope} = \frac{\Delta y}{\Delta x}`, why: 'Take two points. $\\Delta y$ is how much you went up, and $\\Delta x$ is how much you went forward. The triangle sign $\\Delta$ (“delta”) means “change in”.', set: { dx: 2.4 } },
          { maths: tex`\Delta x \text{ smaller}`, why: 'Move the second point closer. The red line begins to follow the curve better.', set: { dx: 1.1 } },
          { maths: tex`\Delta x \text{ smaller still}`, why: 'Closer again. The number for the slope changes less and less each time.', set: { dx: 0.4 } },
          { maths: tex`\frac{dy}{dx}`, why: 'When the step is so small that the number does not change any more, we write $d$ and not $\\Delta$. This is the derivative: the slope at one single point.', set: { dx: 0.02 } },
        ],
      } },
      { text: 'So $dy/dx$ looks like a fraction, and you can also think of it as one: a tiny change in $y$ divided by the tiny change in $x$ that caused it.' },

      { heading: 'Plus and minus' },
      { text: 'Walk along the curve and watch the lower graph. When the curve goes up, the slope is positive. When it goes down, the slope is negative. At the top of a hill it is exactly zero, because there you go neither up nor down.' },
      { figure: walk },
      { text: 'The minus sign is important in <a href="#darcy">Darcy’s law</a>. If the pressure goes down along the way, the slope is negative, and that is the direction in which the fluid runs.' },

      { heading: 'A few rules' },
      { text: 'Nobody shrinks steps by hand every time. For common curves there are ready answers. Here is where the most famous one comes from: the derivative of $x^2$.' },
      { build: {
        figure: square,
        steps: [
          { maths: tex`y = x^2`, why: 'Think of $x^2$ as a real square. Its sides are $x$ long.', set: { dx: 0.001 } },
          { maths: tex`x \rightarrow x + dx`, why: 'Make the side a little longer. The square gets two yellow strips and one red corner.', set: { dx: 0.22 } },
          { maths: tex`dy = 2x\,dx + (dx)^2`, why: 'Each strip is $x$ long and $dx$ wide, so together they are $2x\\,dx$. The corner is $dx$ by $dx$.', set: { dx: 0.22 } },
          { maths: tex`\frac{dy}{dx} = 2x`, why: 'Now make $dx$ very small. The strips get thin, but the corner almost disappears. So we can forget it, and divide by $dx$.', set: { dx: 0.045 } },
        ],
      } },
      { steps: [
        { maths: tex`y = \text{constant} \;\Rightarrow\; \frac{dy}{dx} = 0`, why: 'A flat road has no slope.' },
        { maths: tex`y = k\,x \;\Rightarrow\; \frac{dy}{dx} = k`, why: 'A straight line has the same slope everywhere.' },
        { maths: tex`y = x^2 \;\Rightarrow\; \frac{dy}{dx} = 2x`, why: 'The further you go, the steeper it gets.' },
        { maths: tex`y = \ln x \;\Rightarrow\; \frac{dy}{dx} = \frac{1}{x}`, why: 'Steep at first, and then flatter and flatter. See <a href="#logarithm">logarithm</a>.' },
      ] },
      { guess: {
        question: 'Guess first: a car’s distance is written as a curve over time. The curve is a straight line. What is the car doing?',
        options: ['It is standing still', 'It drives at a steady speed', 'It is speeding up'],
        right: 1,
        explain: 'A straight line has the same slope everywhere, and the slope of distance over time is the speed. If the car stood still, the line would be flat.',
      } },

      { heading: 'Practice' },
      { check: [
        { question: 'The pressure falls from 200 bar to 180 bar over 100 m of rock. What is the average slope?', answer: '$\\Delta P/\\Delta x = (180 - 200)/100 = -0.2$ bar per metre. It is negative because the pressure goes down.' },
        { question: 'What is the slope of $y = x^2$ at $x = 3$?', answer: '$dy/dx = 2x = 6$.' },
        { question: 'What do you know about a curve at a place where its derivative is zero?', answer: 'It is flat there. It could be the top of a hill or the bottom of a valley.' },
      ] },
    ],
  });
}
