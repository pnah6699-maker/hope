{
  const tex = String.raw;
  const g = 9.81;

  // ---------- Three kinds of energy along a pipe (2-D) ----------
  const ease = x => { const f = Math.min(1, Math.max(0, x)); return f * f * (3 - 2 * f); };
  const radius = x => 0.085 - 0.037 * ease((x - 0.22) / 0.13) + 0.037 * ease((x - 0.5) / 0.13);
  const centre = x => 0.14 + 0.3 * ease((x - 0.6) / 0.25);
  const heads = {
    caption: 'Water flows from left to right. Each colour is one kind of energy, drawn as a height.',
    smooth: true,
    controls: [
      { id: 'x', label: 'Where you look', min: 4, max: 96, step: 2, value: 12, unit: '%' },
      { id: 'loss', label: 'Friction', value: 0, options: [{ value: 0, label: 'No friction' }, { value: 1, label: 'With friction' }] },
    ],
    draw(ctx, w, h, v, t, c, target) {
      const small = w < 500, X = x => x * w, Y = z => h * (0.95 - 0.85 * z);
      const total = (x, loss) => 0.98 - 0.2 * loss * x, speed = x => 0.045 * (0.085 / radius(x)) ** 4;
      ctx.fillStyle = c.second;
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) ctx.lineTo(X(i / 80), Y(centre(i / 80) + radius(i / 80)));
      for (let i = 80; i >= 0; i--) ctx.lineTo(X(i / 80), Y(centre(i / 80) - radius(i / 80)));
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 3;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) ctx.lineTo(X(i / 80), Y(centre(i / 80) + side * radius(i / 80)));
        ctx.stroke();
      }
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.moveTo(0, Y(total(0, v.loss))); ctx.lineTo(w, Y(total(1, v.loss))); ctx.stroke();
      ctx.setLineDash([]);
      const x = v.x / 100, z = centre(x), top = total(x, v.loss), fast = speed(x), bar = w * 0.045;
      const parts = [['Height', 0, z, c.soft], ['Pressure', z, top - fast, c.second], ['Motion', top - fast, top, c.accent]];
      ctx.font = ctx.font.replace('16px', small ? '13px' : '16px');
      ctx.textBaseline = 'middle';
      const right = x < 0.62;
      ctx.textAlign = right ? 'left' : 'right';
      for (const [name, from, to, colour] of parts) {
        ctx.fillStyle = colour;
        ctx.fillRect(X(x) - bar / 2, Y(to), bar, Y(from) - Y(to));
        ctx.lineWidth = 4;
        ctx.strokeStyle = c.bg;
        const tx = X(x) + (right ? 1 : -1) * (bar / 2 + 8), ty = (Y(from) + Y(to)) / 2;
        ctx.strokeText(name, tx, ty);
        ctx.fillText(name, tx, ty);
      }
      ctx.fillStyle = c.ink;
      ctx.textAlign = 'right';
      ctx.fillText('Total', w - 8, Y(total(1, v.loss)) - 13);
      const at = target.x / 100;
      if (at > 0.3 && at < 0.55) return 'In the narrow part: more motion, so less pressure.';
      return target.loss ? 'Friction turns some of the energy into heat, so the total keeps falling.' : at > 0.8 ? 'Higher up: more height, so less pressure.' : 'The three parts always add up to the same total.';
    },
  };

  // ---------- Two tanks joined by a tilted block of sand (3-D) ----------
  const step = stopwatch();
  const beads = Array.from({ length: 46 }, (_, i) => [(i * 0.8192) % 1, ((i * 0.671) % 1) - 0.5, ((i * 0.5497) % 1) - 0.5]);
  const tilted = {
    caption: 'Two glass tanks joined by a block of sand. The right end of the sand is 40 cm lower than the left end. The level on the right stays at 90 cm.',
    animate: true,
    smooth: true,
    turn: { yaw: 0.3, pitch: 0.2 },
    controls: [{ id: 'left', label: 'Water level on the left', min: 60, max: 130, step: 5, value: 110, unit: 'cm' }],
    draw(ctx, w, h, v, t, c, target, view) {
      const { dt } = step(t), unit = 1.5 / 100, floor = -0.95, Z = cm => floor + cm * unit;
      const s = space(ctx, view, w / 2, h * 0.52, Math.min(h * 0.38, w * 0.2)), a = 1.05, r = 0.3, thick = 0.16, deep = 0.2;
      const base = x => Z(40) + ((x + a) / (2 * a)) * (Z(0) - Z(40)); // bottom of the sand, sloping down to the right
      const p = (x, y, up) => [x, y, base(x) + 0.05 + up * thick * 2];
      const side = (...points) => s.face(points, rockColour, { alpha: 0.6, edge: c.ink });
      side(p(-a, -deep, 0), p(a, -deep, 0), p(a, -deep, 1), p(-a, -deep, 1));
      side(p(-a, deep, 0), p(a, deep, 0), p(a, deep, 1), p(-a, deep, 1));
      side(p(-a, -deep, 1), p(a, -deep, 1), p(a, deep, 1), p(-a, deep, 1));
      side(p(-a, -deep, 0), p(a, -deep, 0), p(a, deep, 0), p(-a, deep, 0));
      s.tube(-a - r, 0, Z(40), Z(140), r, { level: Z(v.left), fill: c.second, edge: c.ink, width: 2 });
      s.tube(a + r, 0, Z(0), Z(140), r, { level: Z(90), fill: c.second, edge: c.ink, width: 2 });
      const push = (v.left - 90) / 40;
      for (const b of beads) {
        b[0] = (((b[0] + push * dt * 0.14) % 1) + 1) % 1;
        const x = (2 * b[0] - 1) * a;
        s.ball(p(x, b[1] * 1.7 * deep, 0.5 + b[2] * 0.8), 0.03, c.second);
      }
      if (Math.abs(push) > 0.05) {
        const long = 0.55 * push, mid = up => [up, 0, base(up) + 0.62];
        s.arrow(mid(-long), mid(long), c.accent, 7);
      }
      s.line([-a - 2 * r, 0, Z(90)], [a + 2 * r, 0, Z(90)], c.soft, 1.5, [6, 5]);
      ctx.font = ctx.font.replace('16px', w < 500 ? '13px' : '16px');
      const kPa = cm => ((1000 * g * cm) / 100 / 1000).toFixed(1) + ' kPa';
      s.text(kPa(target.left - 40), [-a - r, 0, Z(40)], c.ink, 0, 16);
      s.text(kPa(90), [a + r, 0, Z(0)], c.ink, 0, 16);
      s.render(c.bg);
      if (target.left === 90) return 'Equal levels: no flow, although the two pressures are different.';
      return target.left > 90 ? `Pressure ${kPa(target.left - 40)} → ${kPa(90)}: the water flows ${target.left - 40 < 90 ? 'towards the higher pressure' : 'to the right'}!` : 'The level on the right is higher now, so the water flows up the slope to the left.';
    },
  };

  addLesson({
    id: 'energy',
    group: 'Fluid mechanics',
    title: 'What really drives a fluid?',
    summary: 'Not pressure alone: fluid moves from high energy to low energy.',
    blocks: [
      { heading: 'A puzzle' },
      { text: 'We often say that fluid flows from high pressure to low pressure. But the water at the bottom of a glass has a higher pressure than the water at the top, and it does not shoot upwards. So pressure cannot be the whole story.' },

      { heading: 'Three kinds of energy' },
      { text: 'Take one cubic metre of fluid and ask how much energy it carries.' },
      { steps: [
        { maths: tex`P`, why: '<strong>Pressure.</strong> Fluid under pressure can push things, like water in a hose. Pressure is energy for each cubic metre: 1 Pa is the same as 1 joule per m³.' },
        { maths: tex`\rho g z`, why: '<strong>Height.</strong> Fluid higher up can fall. $z$ is the height, and $\\rho$ is the mass of our cubic metre.' },
        { maths: tex`\tfrac{1}{2}\rho U^2`, why: '<strong>Motion.</strong> Moving fluid carries energy, like a rolling ball.' },
        { maths: tex`P + \rho g z + \tfrac{1}{2}\rho U^2 = \text{constant}`, why: 'With no friction, energy only changes from one kind to another, so the total stays the same. This is the Bernoulli equation.' },
      ] },
      { text: 'Divide everything by $\\rho g$ and each part becomes a height in metres, which is easy to draw. That height is called the <strong>head</strong>.' },
      { figure: heads },
      { text: 'Real fluids have friction, so the total falls along the way. The part that is lost is called head loss, and it is why pipelines need pumps.' },

      { heading: 'In rock, one part disappears' },
      { guess: {
        question: 'Guess first: water moves through rock at about 1 metre per day. How high could the energy of its motion lift it?',
        options: ['About 1 metre', 'About 1 millimetre', 'Far less than the size of an atom'],
        right: 2,
        explain: '1 m per day is about $0.00001\\ \\text{m/s}$. So $U^2/2g \\approx 5 \\times 10^{-12}\\ \\text{m}$. An atom is about 20 times bigger.',
      } },
      { text: 'So in rock we can forget the motion part. Only pressure and height are left:' },
      { equation: tex`\Phi = P + \rho g z`, note: '$\\Phi$ (“phi”, capital) is called the potential. <strong>Fluid flows from high potential to low potential.</strong>' },
      { text: 'Try to break the old rule. Set the left level to 110 cm and compare the two pressures under the tanks.' },
      { figure: tilted },
      { text: 'The water flows towards the <strong>higher</strong> pressure, because it is going downhill. The level of the water shows the potential, and that is what decides the direction.' },

      { heading: 'A better Darcy’s law' },
      { equation: tex`\begin{aligned} U &= -\frac{k}{\mu}\,\frac{\partial \Phi}{\partial s} \\ &= -\frac{k}{\mu}\left(\frac{\partial P}{\partial s} + \rho g\,\frac{\partial z}{\partial s}\right) \end{aligned}`, note: '$s$ is the distance along the flow, in any direction. If the flow is flat, $z$ does not change and we are back at the simple version.' },
      { text: 'For flow straight up, $\\partial z/\\partial s = 1$, and you get the $\\rho g$ term from the <a href="#darcy">Darcy lesson</a>. It was never an extra rule. It was the height energy all along.' },

      { heading: 'Check yourself' },
      { check: [
        { question: 'In still water, how does the potential change with depth?', answer: 'It does not change. The pressure goes up by $\\rho g$ for each metre, and the height part goes down by the same amount. That is why still water stays still.' },
        { question: 'Water speeds up in a narrow part of a level pipe. What happens to its pressure?', answer: 'It falls. The energy for the extra motion comes from the pressure.' },
        { question: 'A reservoir layer is tilted. Can you compare only the pressures of two wells to know which way the oil flows?', answer: 'No. You must also count the difference in height, so compare $P + \\rho g z$.' },
      ] },
    ],
  });
}
