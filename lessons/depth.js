{
  const g = 9.81;
  const dot = (ctx, x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
  };
  const textSize = (ctx, w, small, large) => { ctx.font = ctx.font.replace('16px', (w < 500 ? small : large) + 'px'); };
  const kPa = pascals => {
    const n = pascals / 1000;
    return n.toFixed(n < 10 ? 1 : 0) + ' kPa';
  };

  // ---------- Layers of water stacked in a tank (3-D) ----------
  const layers = {
    caption: 'Every layer rests on the one below. Each red arrow is the weight of one layer. The deeper the layer, the more arrows it has to carry.',
    smooth: true,
    turn: { yaw: 0.45, pitch: 0.24 },
    controls: [{ id: 'count', label: 'Layers of water', min: 1, max: 6, step: 1, value: 4 }],
    draw(ctx, w, h, v, t, c, target, view) {
      const s = space(ctx, view, w * 0.47, h * 0.52, Math.min(h * 0.4, w * 0.27)), r = 0.72, thick = 0.29, low = -0.95, all = Math.ceil(v.count - 0.01);
      s.box([-r, -r, low], [r, r, low + 6.2 * thick], null, { edge: c.ink, width: 2 });
      ctx.font = ctx.font.replace('16px', w < 500 ? '13px' : '16px');
      for (let i = 0; i < all; i++) {
        const part = Math.min(1, v.count - i), z = low + i * thick + (1 - part) ** 2 * 0.8, above = target.count - 1 - i;
        s.box([-r, -r, z + 0.01], [r, r, z + thick - 0.01], '#2f93a3', { alpha: (0.25 + 0.09 * Math.max(0, above)) * part, edge: c.second, width: 1 });
        for (let k = 0; k < above; k++) { const x = ((k + 0.5) / above) * 2 * r - r; s.arrow([x, 0, z + thick * 0.92], [x, 0, z + thick * 0.2], c.accent, 4); }
        if (above >= 0) s.text(`carries ${above}`, [r, r * s.front.y, z + thick / 2], c.ink, 12, 0, 'left');
      }
      for (let k = 0; k < target.count; k++) { const x = ((k + 0.5) / target.count) * 2 * r - r; s.arrow([x, r * s.front.y, low - 0.03], [x, r * s.front.y, low - 0.24], '#e0a400', 4); }
      s.keep([0, r * s.front.y, low - 0.26]);
      s.render(c.bg);
      return `The floor carries ${target.count} layer${target.count > 1 ? 's' : ''}.`;
    },
  };

  // ---------- A column of water, driven by the derivation (3-D) ----------
  const specks = Array.from({ length: 60 }, (_, i) => [(i * 0.8192) % 1, (i * 0.671) % 1, (i * 0.5497) % 1]);
  const column = {
    caption: 'One column of still water inside a larger tank. Its bottom is at the depth h.',
    smooth: true,
    turn: { yaw: 0.45, pitch: 0.22 },
    draw(ctx, w, h, v, t, c, target, view) {
      ctx.font = 'italic ' + ctx.font.replace('16px', w < 500 ? '17px' : '20px');
      const s = space(ctx, view, w / 2, h * 0.5, Math.min(h * 0.4, w * 0.25)), half = 0.3 * v.area, deep = 0.3, top = 0.95, low = -0.45;
      s.box([-1.5, -0.85, -1.05], [1.5, 0.85, top], c.second, { alpha: 0.1, edge: c.second, width: 1 });
      s.box([-half, -deep, low], [half, deep, top], '#2f93a3', { alpha: 0.32, edge: c.ink });
      if (v.mass > 0.02) for (const [x, y, z] of specks) s.ball([(2 * x - 1) * half * 0.92, (2 * y - 1) * deep * 0.92, low + 0.05 + z * (top - low - 0.1)], 0.03, c.second, v.mass);
      if (v.weight > 0.02) s.arrow([0, 0, 0.7], [0, 0, 0.7 - 0.45 * v.area * v.weight], c.ink, 8);
      if (v.press > 0.02) for (let i = 0; i < 2 * target.area; i++) for (const y of [-0.15, 0.15]) { const x = ((i + 0.5) / (2 * target.area)) * 2 * half - half; s.arrow([x, y, low - 0.03], [x, y, low - 0.03 - 0.42 * v.press], c.accent, 4); }
      const edge = -half - 0.16;
      s.line([edge, 0, top], [edge, 0, low], c.ink, 2); s.line([edge - 0.06, 0, top], [edge + 0.06, 0, top], c.ink, 2); s.line([edge - 0.06, 0, low], [edge + 0.06, 0, low], c.ink, 2);
      s.text('h', [edge, 0, (top + low) / 2], c.ink, -13);
      s.text(target.area === 1 ? 'A' : '2A', [half, 0, low], c.ink, 18, 0);
      if (target.weight) s.text(target.area === 1 ? 'mg' : '2mg', [0, 0, 0.5], c.ink, 15, 0, 'left');
      if (target.press) s.text('P', [half, 0, low - 0.3], c.accent, 20, 0);
      s.render(c.bg);
    },
  };

  // ---------- A diver in the sea ----------
  const sea = 1025, airPressure = 101000;
  const diver = {
    caption: 'The arrows show the total pressure on the diver. The bar shows how much comes from the air and how much from the sea water (1025 kg/m³).',
    animate: true,
    smooth: true,
    controls: [{ id: 'depth', label: 'Depth of the diver', min: 0, max: 40, step: 1, value: 5, unit: 'm' }],
    draw(ctx, w, h, v, t, c, target) {
      const surface = h * 0.16, metre = (h * 0.76 - surface) / 40; // leaves room for the arrows at 40 m
      const seaW = w * 0.68, x = seaW * 0.52, y = surface + v.depth * metre, u = h * 0.042;
      ctx.fillStyle = c.second;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(0, surface, seaW, h - surface);
      ctx.globalAlpha = 1;
      ctx.fillRect(0, surface - 1, seaW, 3);
      textSize(ctx, w, 13, 16);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = c.ink;
      for (let d = 0; d <= 40; d += 10) {
        ctx.fillRect(0, surface + d * metre - 1, 10, 2);
        ctx.fillText(d + ' m', 15, surface + d * metre + (d ? 0 : -10));
      }

      // Bubbles, then the diver.
      ctx.strokeStyle = c.second;
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        const up = (t * 0.22 + i / 4) % 1;
        if (v.depth < 3) break;
        ctx.beginPath();
        ctx.arc(x + u * 2 + 4 * Math.sin(t * 3 + i * 2), y - u - up * (y - u - surface), 2 + 3 * up, 0, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = c.ink;
      ctx.beginPath();
      ctx.ellipse(0, 0, u * 1.25, u * 0.45, 0, 0, 2 * Math.PI);
      ctx.fill();
      dot(ctx, u * 1.65, -u * 0.1, u * 0.48);
      ctx.strokeStyle = c.ink;
      ctx.lineCap = 'round';
      ctx.lineWidth = u * 0.28;
      for (const side of [-1, 1]) {
        const kick = side * u * 0.35 * Math.sin(t * 4);
        ctx.beginPath();
        ctx.moveTo(-u, 0);
        ctx.lineTo(-u * 2.1, kick);
        ctx.lineTo(-u * 2.8, kick * 1.6);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
      const water = sea * g * v.depth, total = airPressure + water, long = h * 0.17 * (total / 503000);
      for (let i = 0; i < 8; i++) {
        const cos = Math.cos((i * Math.PI) / 4), sin = Math.sin((i * Math.PI) / 4);
        const ex = cos * u * 3.2, ey = sin * u * 1.5;
        arrow(ctx, ex + cos * long, ey + sin * long, ex, ey, c.accent, 3);
      }
      ctx.restore();

      // Bar of the total pressure.
      const base = h * 0.88, full = h * 0.72, bx = w * 0.755, bar = w * 0.075;
      const airH = full * (airPressure / 503000), waterH = full * (water / 503000);
      ctx.fillStyle = c.soft;
      ctx.fillRect(bx, base - airH, bar, airH);
      ctx.fillStyle = c.second;
      ctx.fillRect(bx, base - airH - waterH, bar, waterH);
      ctx.fillStyle = c.ink;
      ctx.fillRect(bx - 6, base, bar + 12, 2);
      ctx.fillText('Air', bx + bar + 8, base - airH / 2);
      if (waterH > 14) ctx.fillText('Water', bx + bar + 8, base - airH - waterH / 2);
      ctx.textAlign = 'center';
      ctx.fillText(kPa(airPressure + sea * g * target.depth), bx + bar / 2, base - airH - waterH - 14);
      const fromWater = sea * g * target.depth;
      return `Air ${kPa(airPressure)} + water ${target.depth ? kPa(fromWater) : '0 kPa'} = ${kPa(airPressure + fromWater)}`;
    },
  };

  // ---------- Four connected vessels ----------
  // Each gives its middle line and half width at height s (0 = bottom, 1 = top), in units of a tenth of the picture width.
  const vessels = [
    { mid: () => 0, half: () => 0.45 },
    { mid: () => 0, half: s => 0.9 - 0.65 * s },
    { mid: s => 0.38 * Math.sin(2 * Math.PI * s), half: () => 0.3 },
    { mid: () => 0, half: s => 0.25 + 0.65 * s },
  ];
  const connected = {
    caption: 'Four vessels joined by a tube at the bottom. The red arrows show the water pressure at the bottom of each one.',
    smooth: true,
    controls: [{ id: 'level', label: 'Depth of the water', min: 10, max: 100, step: 5, value: 50, unit: 'cm' }],
    draw(ctx, w, h, v, t, c, target) {
      const base = h * 0.68, top = h * 0.08, unit = w * 0.1, level = v.level / 100, tube = h * 0.05;
      const Y = s => base - s * (base - top) * 0.94;
      const xs = [0.14, 0.38, 0.62, 0.86].map(n => n * w);
      const outline = (vessel, x, from, to, side) => {
        const points = [];
        for (let i = 0; i <= 30; i++) {
          const s = from + ((to - from) * i) / 30;
          points.push([x + (vessel.mid(s) + side * vessel.half(s)) * unit, Y(s)]);
        }
        return points;
      };
      ctx.fillStyle = c.second;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(xs[0] - 0.45 * unit, base, xs[3] - xs[0] + 0.7 * unit, tube);
      vessels.forEach((vessel, i) => {
        ctx.beginPath();
        for (const p of outline(vessel, xs[i], 0, level, -1)) ctx.lineTo(...p);
        for (const p of outline(vessel, xs[i], level, 0, 1)) ctx.lineTo(...p);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      const wall = points => {
        ctx.beginPath();
        for (const p of points) ctx.lineTo(...p);
        ctx.stroke();
      };
      // One wall runs down the right of each vessel, along the tube and up the left of the next.
      vessels.slice(0, 3).forEach((vessel, i) => wall([...outline(vessel, xs[i], 1, 0, 1), ...outline(vessels[i + 1], xs[i + 1], 0, 1, -1)]));
      wall([...outline(vessels[0], xs[0], 1, 0, -1), [xs[0] - 0.45 * unit, base + tube], [xs[3] + 0.25 * unit, base + tube], ...outline(vessels[3], xs[3], 0, 1, 1)]);

      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = c.soft;
      wall([[0, Y(level)], [w, Y(level)]]);
      ctx.setLineDash([]);
      for (const x of xs) arrow(ctx, x, base + tube + 5, x, base + tube + 5 + h * 0.2 * Math.max(0.12, level), c.accent, 4);
      return `Under every vessel: P = 1000 × 9.81 × ${(target.level / 100).toFixed(2)} = ${kPa(1000 * g * target.level / 100)}`;
    },
  };

  // ---------- Pressure against depth for different liquids ----------
  const liquids = [
    { value: 920, label: 'Cooking oil', colour: '#d8b13c' },
    { value: 1000, label: 'Water', colour: '#2f93a3' },
    { value: 1420, label: 'Honey', colour: '#c0741a' },
  ];
  const graph = {
    caption: 'The graph starts at 0 because it shows only the pressure from the liquid. Depth goes down, just as it does in the tank.',
    smooth: true,
    controls: [
      { id: 'density', label: 'Liquid', value: 1000, options: liquids },
      { id: 'depth', label: 'Depth', min: 0, max: 10, step: 0.5, value: 4, unit: 'm' },
    ],
    draw(ctx, w, h, v, t, c, target) {
      const small = w < 500, liquid = liquids.find(l => l.value === target.density);
      const top = h * 0.19, bottom = h * 0.93, Y = d => top + (d / 10) * (bottom - top);
      const tankL = w * 0.04, tankR = w * 0.27, gl = w * 0.39, gr = w * 0.95;
      const X = p => gl + (p / 150000) * (gr - gl);
      textSize(ctx, w, 12, 16);
      ctx.textBaseline = 'middle';

      ctx.fillStyle = liquid.colour;
      ctx.globalAlpha = 0.6;
      ctx.fillRect(tankL, top, tankR - tankL, bottom - top);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tankL, top - 14);
      ctx.lineTo(tankL, bottom);
      ctx.lineTo(tankR, bottom);
      ctx.lineTo(tankR, top - 14);
      ctx.stroke();

      // Axes and grid.
      ctx.fillStyle = c.ink;
      ctx.lineWidth = 1;
      for (let p = 0; p <= 150; p += 50) {
        ctx.fillStyle = c.line;
        ctx.fillRect(X(p * 1000), top, 1, bottom - top);
        ctx.fillStyle = c.ink;
        ctx.textAlign = 'center';
        ctx.fillText(p, X(p * 1000), top - 12);
      }
      for (let d = 0; d <= 10; d += 5) {
        ctx.fillStyle = c.line;
        ctx.fillRect(gl, Y(d), gr - gl, 1);
        ctx.fillStyle = c.ink;
        ctx.textAlign = 'right';
        ctx.fillText(d + ' m', gl - 7, Y(d));
      }
      ctx.textAlign = 'center';
      ctx.fillText('Pressure from the liquid (kPa)', (gl + gr) / 2, top - (small ? 30 : 38));
      ctx.fillRect(gl - 1, top, 2, bottom - top);
      ctx.fillRect(gl, top - 1, gr - gl, 2);

      const line = (density, colour, width) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(X(0), Y(0));
        ctx.lineTo(X(density * g * 10), Y(10));
        ctx.stroke();
      };
      for (const l of liquids) line(l.value, c.line, 2);
      line(v.density, liquid.colour, 5);

      // The probe in the tank points across to the graph.
      const y = Y(v.depth), px = (tankL + tankR) / 2, gx = X(v.density * g * v.depth);
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, top - 14);
      ctx.lineTo(px, y);
      ctx.stroke();
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(px, y);
      ctx.lineTo(gx, y);
      ctx.lineTo(gx, top);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = c.accent;
      dot(ctx, px, y, 7);
      dot(ctx, gx, y, 7);
      return `P = ${target.density} × 9.81 × ${target.depth} = ${kPa(target.density * g * target.depth)}`;
    },
  };

  addLesson({
    id: 'depth',
    group: 'Fluid mechanics',
    title: 'Pressure and depth',
    blocks: [
      { heading: 'The idea' },
      { text: 'If you have ever dived to the bottom of a deep pool, you know the feeling: your ears start to hurt. Near the surface everything was fine. The water down there is the same water. So why does it press harder?' },
      { text: 'Imagine that the water is made of layers, like a pile of books. The top book carries nothing. The second one carries one book. The book at the very bottom carries the whole pile. Water works in the same way. Every layer has weight, and it rests on the layer below it.' },
      { figure: layers },
      { text: 'That is really the whole idea. The deeper you go, the more water there is above your head, and all of it has to be held up. More water above means more pressure.' },

      { heading: 'Equation' },
      { text: 'Now let us find out exactly how much. Choose one column of still water, like an invisible glass of water standing inside the pool. Its bottom has an area $A$, and it reaches down to a depth $h$. We will find its weight, and then share that weight over the bottom. You already know both tools: $m = \\rho V$ from <a href="#density">density</a> and $P = F/A$ from <a href="#pressure">pressure</a>.' },
      { build: {
        figure: column,
        steps: [
          { maths: 'V = A\\,h', why: 'The volume of the column is its base area times its height.', set: { area: 1, mass: 0, weight: 0, press: 0 } },
          { maths: 'm = \\rho V = \\rho A h', why: 'Density turns volume into mass.', set: { area: 1, mass: 1, weight: 0, press: 0 } },
          { maths: 'F = m g = \\rho A h\\, g', why: 'Gravity pulls each kilogram down with $g = 9.81$ newtons. The water is still, so whatever is below must hold up this whole weight.', set: { area: 1, mass: 1, weight: 1, press: 0 } },
          { maths: 'P = \\frac{F}{A} = \\frac{\\rho A h\\, g}{A}', why: 'Pressure is that weight shared over the base area.', set: { area: 1, mass: 1, weight: 1, press: 1 } },
          { maths: 'P = \\rho g h', why: 'The $A$ cancels. In the picture: a column twice as wide weighs twice as much, but it also stands on twice the area. The red arrows stay the same length.', set: { area: 2, mass: 1, weight: 1, press: 1 } },
        ],
      } },
      { text: 'You may ask: what about the water around the column? It does push on it, but only from the sides. A push from the side cannot carry any weight. So all of it rests on the bottom.' },
      { text: 'We also used one single density for the whole column. For liquids this is fine, because they are so hard to squeeze that the water at the bottom is almost exactly as dense as the water at the top.' },

      { equation: '\\frac{\\text{kg}}{\\text{m}^3} \\times \\frac{\\text{N}}{\\text{kg}} \\times \\text{m} = \\frac{\\text{N}}{\\text{m}^2} = \\text{Pa}', note: 'The kilograms cancel, and one of the three metres cancels. What is left is force over area, which is pressure.' },

      { heading: 'Adding the air' },
      { text: 'There is one thing we have left out. Above the water there is air, many kilometres of it, and air has weight too. It rests on the surface of the water, and the water passes this push on to everything below. So a diver feels two things at once: the air and the water.' },
      { equation: 'P = P_0 + \\rho g h', note: '$P_0$ is the pressure at the surface. At sea level the air gives about 101 kPa.' },
      { guess: {
        question: 'Guess first: how deep must a diver go for the pressure to be twice what it is at the surface?',
        options: ['About 1 m', 'About 10 m', 'About 100 m'],
        right: 1,
        explain: 'The water has to add another 101 kPa. In the sea, $h = P/(\\rho g) = 101\\,000/(1025 \\times 9.81) \\approx 10\\ \\text{m}$. So 10 m of water pushes about as hard as all the air above you.',
      } },
      { figure: diver },
      { text: 'So every 10 metres of sea water adds about as much pressure as all the air in the sky. The arrows around the diver come from every side, because a fluid at rest pushes in all directions. The diver is not pushed down. They are squeezed.' },

      { heading: 'Shape of the container' },
      { guess: {
        question: 'Guess first: these vessels are filled to the same height. Where is the pressure at the bottom highest?',
        options: ['Under the one with the wide bottom', 'Under the one with the wide top', 'It is the same under all of them'],
        right: 2,
        explain: 'Look at $P = \\rho g h$. It has the density, gravity and the depth, but nothing about the width or the shape.',
      } },
      { figure: connected },
      { text: 'Most people expect the vessel with the most water to push the hardest. Here is a way to see why it does not. The four vessels are joined at the bottom. Suppose the pressure under one of them really was higher. Then it would push water through the tube into the others, and the levels would start to move. But they stand still. So the pressure under all four must be the same.' },
      { text: 'And what about the extra water in the vessel with the wide top? It is held up by the sloping walls, not by the bottom. Only the water straight above the bottom counts.' },

      { heading: 'Other liquids' },
      { text: 'The kind of liquid does make a difference. In a denser liquid every layer is heavier, so the pressure climbs faster as you go down. Change the liquid below and watch how the line leans.' },
      { figure: graph },
      { text: 'Why is the line perfectly straight? Because each extra metre of depth adds the same amount again: $\\rho g$. In water that is about 9.8 kPa for every metre, whether it is the first metre or the hundredth. The line for honey leans more, which simply means that every metre of honey is heavier.' },

      { heading: 'Practice' },
      { check: [
        { question: 'What pressure does the water alone add at the bottom of a pool 3 m deep?', answer: '$P = \\rho g h = 1000 \\times 9.81 \\times 3 = 29\\,430\\ \\text{Pa}$, or about 29 kPa.' },
        { question: 'You are 2 m under the surface, first in a small pool and then in a huge lake. Both have fresh water. Where is the pressure higher?', answer: 'It is the same. Only the depth counts, not how much water there is around you.' },
        { question: 'Why are dams built thicker at the bottom?', answer: 'The water is deepest there, so it pushes hardest on the lowest part of the wall.' },
        { question: 'Why can you not use $\\rho g h$ for all the air above you, from the ground to space?', answer: 'The equation needs one density. Air is easy to squeeze, so it is much denser near the ground than high up.' },
      ] },
    ],
  });
}
