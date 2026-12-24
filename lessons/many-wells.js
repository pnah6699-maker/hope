{
  const tex = String.raw;

  // ---------- Flow through all six sides of a cube, driven by the derivation (3-D) ----------
  const six = {
    caption: 'A small cube of rock. Fluid can cross all six of its sides.',
    smooth: true,
    turn: { yaw: 0.5, pitch: 0.35 },
    draw(ctx, w, h, v, t, c, target, view) {
      ctx.font = 'italic ' + ctx.font.replace('16px', w < 500 ? '15px' : '19px');
      const s = space(ctx, view, w / 2, h * 0.5, h * 0.36), r = 0.45;
      s.box([-r, -r, -r], [r, r, r], rockColour, { alpha: 0.45, edge: c.ink });
      const colours = [c.accent, c.second, c.ink], names = ['Ux', 'Uy', 'Uz'];
      [v.x, v.y, v.z].forEach((on, axis) => {
        if (on < 0.02) return;
        const point = d => [0, 1, 2].map(i => (i === axis ? d : 0));
        const less = [0.45, 0.7, 0.62][axis], more = [0.75, 0.5, 0.42][axis];
        s.arrow(point(-r - 0.05 - less * on), point(-r - 0.05), colours[axis], 5);
        s.arrow(point(r + 0.05), point(r + 0.05 + more * on), colours[axis], 5);
        if ([target.x, target.y, target.z][axis]) s.text(names[axis], point(r + 0.2 + more), colours[axis], axis === 2 ? 0 : 12, axis === 2 ? -10 : 0);
      });
      s.keep([1.35, 0, 0], [-1.35, 0, 0], [0, 0, 1.05], [0, 0, -1.15], [0, 1.2, 0], [0, -1.2, 0]);
      s.render(c.bg);
    },
  };

  // ---------- Pressure around several wells: add up the effect of each one ----------
  // In units of the picture height. Each well adds strength × ln(distance); strength > 0 takes fluid out.
  const cases = [
    { value: 0, label: 'One well', wells: () => [[0, 0, 1]] },
    { value: 1, label: 'Push and pull', wells: d => [[-d, 0, -1], [d, 0, 1]] },
    { value: 2, label: 'Two producers', wells: d => [[-d, 0, 1], [d, 0, 1]] },
  ];
  const controls = [
    { id: 'kind', label: 'Wells', value: 1, options: cases },
    { id: 'apart', label: 'Distance between the wells', min: 40, max: 120, step: 10, value: 80, unit: '%' },
  ];
  const pressure = (wells, x, y) => wells.reduce((sum, [a, b, q]) => sum + q * 0.5 * Math.log((x - a) ** 2 + (y - b) ** 2 + 0.0012), 0);
  const velocity = (wells, x, y) => wells.reduce(([u, v], [a, b, q]) => {
    const d = (x - a) ** 2 + (y - b) ** 2 + 0.0004;
    return [u - (q * (x - a)) / d, v - (q * (y - b)) / d];
  }, [0, 0]);

  const step = stopwatch();
  const drops = Array.from({ length: 240 }, (_, i) => ({ x: ((i * 0.7549) % 1) * 1.9 - 0.95, y: ((i * 0.5698) % 1) - 0.5, age: (i * 0.37) % 1 }));
  const map = {
    caption: 'A map of the reservoir from above. Dark is low pressure and light is high pressure. The dots are fluid, and each tail points back to where the fluid came from. White wells push fluid in and black wells take it out.',
    animate: true,
    smooth: true,
    controls,
    draw(ctx, w, h, v, t, c, target) {
      const wells = cases[target.kind].wells(v.apart / 200), X = x => w / 2 + x * h, Y = y => h / 2 + y * h, half = w / h / 2;
      const nx = 64, ny = Math.round((nx * h) / w), cw = w / nx, ch = h / ny;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const p = pressure(wells, ((i + 0.5) * cw - w / 2) / h, ((j + 0.5) * ch - h / 2) / h);
        const level = Math.min(1, Math.max(0, target.kind === 1 ? 0.5 + p * 0.19 : 1 + (p - 0.2 * wells.length) * 0.24));
        ctx.fillStyle = `hsl(190 48% ${Math.round(26 + Math.round(level * 14) * 4.2)}%)`; // steps of colour show the lines of equal pressure
        ctx.fillRect(i * cw, j * ch, cw + 1, ch + 1);
      }
      const { dt } = step(t);
      ctx.fillStyle = ctx.strokeStyle = '#b01624';
      ctx.lineWidth = Math.max(1.5, h * 0.004);
      for (const d of drops) {
        const [u, k] = velocity(wells, d.x, d.y), fast = Math.hypot(u, k), pace = Math.min(0.5, 0.045 * fast) / (fast || 1);
        d.x += u * pace * dt; d.y += k * pace * dt; d.age += dt * 0.16;
        const eaten = wells.some(([a, b, q]) => q > 0 && Math.hypot(d.x - a, d.y - b) < 0.03);
        if (eaten || d.age > 1 || Math.abs(d.x) > half + 0.1 || Math.abs(d.y) > 0.6) {
          d.age = 0;
          const source = wells.find(q => q[2] < 0), turn = (d.x * 91.7 + d.y * 53.1 + 100) % (2 * Math.PI);
          if (source && Math.sin(d.x * 77) > -0.6) { d.x = source[0] + 0.035 * Math.cos(turn); d.y = source[1] + 0.035 * Math.sin(turn); }
          else { d.x = half * Math.sin(turn * 5.3 + 1); d.y = 0.5 * Math.sin(turn * 3.1); }
        }
        const [a, b] = velocity(wells, d.x, d.y), size = Math.hypot(a, b) || 1, tail = Math.min(0.06, 0.012 * size) / size;
        ctx.beginPath(); ctx.arc(X(d.x), Y(d.y), Math.max(2, h * 0.006), 0, 2 * Math.PI); ctx.fill();
        ctx.beginPath(); ctx.moveTo(X(d.x), Y(d.y)); ctx.lineTo(X(d.x - a * tail), Y(d.y - b * tail)); ctx.stroke(); // where it came from
      }
      for (const [a, b, q] of wells) {
        ctx.beginPath(); ctx.arc(X(a), Y(b), Math.max(7, h * 0.022), 0, 2 * Math.PI);
        ctx.fillStyle = q > 0 ? '#111' : '#fff';
        ctx.fill();
        ctx.strokeStyle = q > 0 ? '#fff' : '#111';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      if (target.kind === 2) {
        ctx.setLineDash([8, 6]);
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();
        ctx.setLineDash([]);
      }
      return [
        'One well: the fluid comes straight in from every side.',
        'One well pushes water in and the other takes fluid out. The paths curve from one to the other.',
        'Two wells share the fluid. Nothing crosses the dashed line in the middle.',
      ][target.kind];
    },
  };

  const sheet = {
    caption: 'The same map as a landscape: the height of the sheet is the pressure.',
    smooth: true,
    turn: { yaw: 0.35, pitch: 0.5 },
    controls,
    draw(ctx, w, h, v, t, c, target, view) {
      const wells = cases[target.kind].wells(v.apart / 200);
      const s = space(ctx, view, w / 2, h * 0.5, Math.min(h * 0.72, w * 0.42)), nx = 34, ny = 20, mid = target.kind === 1 ? 0 : -0.25 * wells.length;
      const z = (x, y) => Math.max(-0.52, Math.min(0.52, 0.17 * (pressure(wells, x, y) - mid)));
      const at = (i, j) => { const x = -0.95 + (1.9 * i) / nx, y = -0.56 + (1.12 * j) / ny; return [x, y, z(x, y)]; };
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const points = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], level = points.reduce((sum, p) => sum + p[2], 0) / 4;
        s.face(points, `hsl(190 48% ${Math.round(50 + 55 * Math.max(-0.45, Math.min(0.6, level)))}%)`, { edge: 'rgba(0,0,0,.28)', width: 0.7 });
      }
      for (const [a, b, q] of wells) {
        s.line([a, b, q > 0 ? -0.4 : 0.42], [a, b, 0.72], q > 0 ? c.ink : c.accent, 4);
        s.text(q > 0 ? 'out' : 'in', [a, b, 0.72], q > 0 ? c.ink : c.accent, 0, -11);
      }
      s.keep([0, 0, 0.75]);
      s.render(c.bg, { surface: true });
      return ['A single funnel.', 'A hill where fluid is pushed in, and a funnel where it is taken out.', 'Two funnels. The ridge between them is where the flow splits.'][target.kind];
    },
  };

  // ---------- A sealed fault and its image well (2-D) ----------
  const turnstile = stopwatch(), grains = Array.from({ length: 220 }, (_, i) => ({ x: ((i * 0.7549) % 1) * 1.1 - 0.95, y: ((i * 0.5698) % 1) - 0.5, age: (i * 0.37) % 1 }));
  const fault = {
    caption: 'A map from above. Black: a real well that takes oil out. The thick line is a wall in the rock that nothing can cross.',
    animate: true,
    smooth: true,
    controls: [
      { id: 'far', label: 'Distance from the well to the wall', min: 10, max: 60, step: 5, value: 30, unit: '%' },
      { id: 'show', label: 'Picture', value: 0, options: [{ value: 0, label: 'The real rock' }, { value: 1, label: 'With the image well' }] },
    ],
    draw(ctx, w, h, v, t, c, target) {
      const d = v.far / 100, wall = 0.18, wells = [[wall - d, 0, 1], [wall + d, 0, 1]], X = x => w / 2 + x * h, Y = y => h / 2 + y * h, half = w / h / 2, nx = 64, ny = Math.round((nx * h) / w), cw = w / nx, ch = h / ny;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x = ((i + 0.5) * cw - w / 2) / h, hidden = !target.show && x > wall, p = pressure(wells, x, ((j + 0.5) * ch - h / 2) / h);
        ctx.fillStyle = hidden ? '#8d8268' : `hsl(${target.show && x > wall ? 30 : 190} ${target.show && x > wall ? 30 : 48}% ${Math.round(26 + Math.round(Math.min(1, Math.max(0, 1 + (p - 0.3) * 0.24)) * 14) * 4.2)}%)`;
        ctx.fillRect(i * cw, j * ch, cw + 1, ch + 1);
      }
      const { dt } = turnstile(t); ctx.fillStyle = ctx.strokeStyle = '#b01624'; ctx.lineWidth = Math.max(1.5, h * 0.004);
      for (const q of grains) {
        const [a, b] = velocity(wells, q.x, q.y), size = Math.hypot(a, b) || 1, pace = Math.min(0.5, 0.05 * size) / size, tail = Math.min(0.06, 0.012 * size) / size;
        q.x += a * pace * dt; q.y += b * pace * dt; q.age += dt * 0.16;
        if (q.age > 1 || Math.hypot(q.x - wells[0][0], q.y) < 0.03 || q.x > wall || Math.abs(q.y) > 0.6 || q.x < -half - 0.1) { q.age = 0; q.x = -half + ((q.x * 7.31 + q.y * 3.7 + 9.13) % 1) * (wall + half); q.y = ((q.y * 5.17 + q.x * 2.9 + 7.77) % 1) - 0.5; }
        ctx.globalAlpha = Math.min(1, 5 * Math.min(q.age, 1 - q.age));
        for (const side of target.show ? [1, -1] : [1]) { const x = side > 0 ? q.x : 2 * wall - q.x, u = side * a; ctx.beginPath(); ctx.arc(X(x), Y(q.y), Math.max(2, h * 0.006), 0, 2 * Math.PI); ctx.fill(); ctx.beginPath(); ctx.moveTo(X(x), Y(q.y)); ctx.lineTo(X(x - u * tail), Y(q.y - b * tail)); ctx.stroke(); }
      }
      ctx.globalAlpha = 1; ctx.strokeStyle = '#111'; ctx.lineWidth = target.show ? 3 : 9; ctx.setLineDash(target.show ? [9, 7] : []); ctx.beginPath(); ctx.moveTo(X(wall), 0); ctx.lineTo(X(wall), h); ctx.stroke(); ctx.setLineDash([]);
      wells.slice(0, target.show ? 2 : 1).forEach(([x], i) => { ctx.beginPath(); ctx.arc(X(x), Y(0), Math.max(8, h * 0.024), 0, 2 * Math.PI); ctx.fillStyle = i ? '#fff' : '#111'; ctx.fill(); ctx.strokeStyle = i ? '#111' : '#fff'; ctx.lineWidth = 3; ctx.stroke(); });
      return target.show ? 'The wall is gone, but an equal image well pulls from the other side. On the left, nothing has changed.' : 'The oil cannot come through the wall, so it has to come from the other sides.';
    },
  };

  addLesson({
    id: 'many-wells',
    group: 'Advanced',
    title: 'Many wells',
    needs: ['derivative', 'gradient', 'integral'],
    blocks: [
      { heading: 'The idea' },
      { text: 'In <a href="#mass-balance">mass balance</a> we stood at a slice of rock and counted what came in on the left and went out on the right. In a real reservoir, fluid can also come from the front, the back, above and below. That sounds more complicated, but the idea is the same as before. We just have to watch six doors, not two.' },
      { build: {
        figure: six,
        steps: [
          { maths: tex`\frac{\partial U_x}{\partial x}`, why: 'Along $x$: how much more leaves on the right than enters on the left, for each cubic metre.', set: { x: 1, y: 0, z: 0 } },
          { maths: tex`\frac{\partial U_x}{\partial x} + \frac{\partial U_y}{\partial y} + \frac{\partial U_z}{\partial z}`, why: 'Do the same for $y$ and $z$ and add them up. This sum is called the divergence: the total extra outflow.', set: { x: 1, y: 1, z: 1 } },
          { maths: tex`\frac{\partial U_x}{\partial x} + \frac{\partial U_y}{\partial y} + \frac{\partial U_z}{\partial z} = 0`, why: 'In steady flow of a liquid nothing piles up, so the total must be zero. If more leaves along $x$, less must leave along $y$ or $z$.', set: { x: 1, y: 1, z: 1 } },
          { maths: tex`\frac{\partial^2 P}{\partial x^2} + \frac{\partial^2 P}{\partial y^2} + \frac{\partial^2 P}{\partial z^2} = 0`, why: 'Put in <a href="#darcy">Darcy’s law</a> for each velocity. If the rock is the same everywhere, $k$ and $\\mu$ cancel. This is the <strong>Laplace equation</strong>.', set: { x: 1, y: 1, z: 1 } },
        ],
      } },
      { text: 'What does this last line want to tell us? Picture the pressure as a landscape. If it bends upwards from left to right, it must bend downwards from front to back, by the same amount. The seat of a saddle has this shape. The equation is the calm version of the <a href="#diffusivity">diffusivity equation</a>, for the time when nothing changes any more.' },

      { heading: 'Adding wells together' },
      { text: 'Now comes one of the nicest tricks in the whole subject. In this equation the pressure is never squared and never multiplied by itself. Because of that, answers can be added. If you know the pressure around one well, and you know the pressure around another well, then the pressure with both wells is simply the two effects added together. You solve an easy problem twice, and get the answer to a hard one for free. This is called <strong>superposition</strong>.' },
      { equation: tex`\begin{aligned} P = P_0 &+ \frac{q_1\mu}{2\pi k h}\ln r_1 \\ &+ \frac{q_2\mu}{2\pi k h}\ln r_2 + \dots \end{aligned}`, note: 'Each well adds its own logarithm from the <a href="#well">well lesson</a>. $r_1$ is the distance to well 1, and so on. $q$ is positive for a well that takes fluid out and negative for a well that pushes fluid in. $P_0$ is a constant.' },
      { figure: map },
      { text: 'Look at the paths of the fluid. At every place it runs down the steepest way, just as rain runs down a hillside. That is why its path always crosses the lines of equal pressure at a right angle. Here is the same map again, this time as a real landscape.' },
      { figure: sheet },

      { heading: 'Faults' },
      { guess: {
        question: 'Guess first: choose “Two producers”. How much fluid crosses the line exactly in the middle?',
        options: ['None', 'Half of it', 'All of it'],
        right: 0,
        explain: 'Both wells pull equally hard from both sides, so the fluid there cannot choose. It slides along the line, but it never crosses it.',
      } },
      { text: 'We can use this in a clever way. Sometimes the rock is broken and there is a wall, called a sealed fault, that no fluid can cross. How do you calculate the pressure near such a wall? You forget the wall and imagine a second, equal well on the other side, like your reflection in a mirror. Between the two wells there is a line that no fluid crosses, and it behaves exactly like the wall. Engineers call this imaginary partner an <strong>image well</strong>.' },
      { figure: fault },

      { heading: 'Practice' },
      { check: [
        { question: 'Two wells lower the pressure at one place by 3 bar and 5 bar when each works alone. What is the drop when both work?', answer: 'They simply add up: $3 + 5 = 8$ bar.' },
        { question: 'Why does oil sometimes stay behind in the corners when water is pushed from one well to another?', answer: 'Most of the fluid takes the short, fast paths between the wells. Far from that line the pressure is almost flat, so the fluid there hardly moves.' },
        { question: 'Can you add the solutions for gas in the same simple way?', answer: 'Not with $P$, because the gas equation contains $P$ times its slope. For a simple gas in steady flow it works if you use $P^2$ instead.' },
      ] },
    ],
  });
}
