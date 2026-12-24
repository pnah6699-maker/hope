{
  const dot = (ctx, x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
  };
  const kg = n => n.toLocaleString('en', { maximumFractionDigits: 2 });

  // ---------- One litre of different materials on a kitchen scale ----------
  const materials = [
    { value: 0.55, label: 'Pine wood', colour: '#c99a5b' },
    { value: 0.92, label: 'Ice', colour: '#cdeaf4' },
    { value: 2.7, label: 'Aluminium', colour: '#c3c8ce' },
    { value: 7.86, label: 'Iron', colour: '#7d828a' },
    { value: 19.3, label: 'Gold', colour: '#e3b122' },
  ];
  const scale = {
    caption: 'Every block is exactly the same size: 1 litre, a cube 10 cm on each side.',
    smooth: true,
    controls: [{ id: 'mass', label: 'Material', value: 0.55, options: materials }],
    draw(ctx, w, h, v, t, c, target) {
      const material = materials.find(m => m.value === target.mass);
      const cube = h * 0.26, base = h * 0.95, plate = h * 0.36 + h * 0.05 * (v.mass / 20);
      const x = w / 2, dial = h * 0.215, dy = h * 0.69;

      // Scale: stem, plate, body and dial.
      ctx.fillStyle = c.soft;
      ctx.fillRect(x - h * 0.03, plate, h * 0.06, h * 0.12);
      ctx.fillStyle = c.ink;
      ctx.fillRect(x - h * 0.27, plate, h * 0.54, h * 0.025);
      ctx.fillStyle = c.second;
      ctx.beginPath();
      ctx.moveTo(x - h * 0.24, h * 0.445);
      ctx.lineTo(x + h * 0.24, h * 0.445);
      ctx.lineTo(x + h * 0.33, base);
      ctx.lineTo(x - h * 0.33, base);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = c.bg;
      dot(ctx, x, dy, dial);

      const turn = n => Math.PI * (0.75 + 1.5 * (n / 20));
      ctx.font = ctx.font.replace('16px', h < 300 ? '11px' : '16px');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ctx.strokeStyle = c.ink;
      ctx.lineWidth = 2;
      for (let n = 0; n <= 20; n += 2.5) {
        const cos = Math.cos(turn(n)), sin = Math.sin(turn(n));
        ctx.beginPath();
        ctx.moveTo(x + cos * dial * 0.86, dy + sin * dial * 0.86);
        ctx.lineTo(x + cos * dial * 0.96, dy + sin * dial * 0.96);
        ctx.stroke();
        if (n % 5 === 0) ctx.fillText(n, x + cos * dial * 0.68, dy + sin * dial * 0.68);
      }
      ctx.fillText('kg', x, dy + dial * 0.66);
      const a = turn(v.mass);
      arrow(ctx, x, dy, x + Math.cos(a) * dial * 0.8, dy + Math.sin(a) * dial * 0.8, c.accent, 3.5);
      ctx.fillStyle = c.ink;
      dot(ctx, x, dy, 5);

      // The cube, drawn with a little depth.
      const left = x - cube / 2, top = plate - cube, d = cube * 0.18;
      const face = (shade, points) => {
        ctx.beginPath();
        points.forEach(p => ctx.lineTo(...p));
        ctx.closePath();
        ctx.fillStyle = material.colour;
        ctx.fill();
        ctx.fillStyle = shade;
        ctx.fill();
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 1.5;
        ctx.lineJoin = 'round';
        ctx.stroke();
      };
      face('rgba(0,0,0,0)', [[left, top], [left + cube, top], [left + cube, plate], [left, plate]]);
      face('rgba(255,255,255,.35)', [[left, top], [left + d, top - d], [left + cube + d, top - d], [left + cube, top]]);
      face('rgba(0,0,0,.22)', [[left + cube, top], [left + cube + d, top - d], [left + cube + d, plate - d], [left + cube, plate]]);
      return `1 litre of ${material.label.toLowerCase()} has a mass of ${kg(target.mass)} kg`;
    },
  };

  // ---------- Mass in a space, driven by the derivation ----------
  // At V = 1 the space is 4 squares wide and at V = 2 it is 8. Each of the 8 narrow columns gets the
  // same number of dots, so every square always holds exactly the same number.
  const matter = [];
  for (let extra = 0; extra < 2; extra++) {
    for (let col = 0; col < 8; col++) {
      for (let row = 0; row < 3; row++) {
        const side = (col + row + extra) % 2, nudge = ((col * 5 + row * 3 + extra * 4) % 7) / 6 - 0.5;
        matter.push({ x: (col + (side ? 0.7 : 0.3)) / 8, y: row + (extra ? 0.73 : 0.27) + nudge * 0.2, extra });
      }
    }
  }
  const crowd = {
    caption: 'Dots are mass. All the squares are the same size, so the dots in one square show the density.',
    smooth: true,
    draw(ctx, w, h, v, t, c, target) {
      ctx.font = 'italic ' + ctx.font.replace('16px', '20px');
      const s = Math.min((w * 0.92) / 8, (h * 0.68) / 3);
      const width = 4 * s * v.volume, height = 3 * s, x0 = (w - width) / 2, y0 = (h - height) / 2;
      const label = (n, letter) => (n === 1 ? '' : n) + letter;

      ctx.fillStyle = c.field;
      ctx.fillRect(x0, y0, width, height);
      ctx.fillStyle = c.yel;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x0, y0, s, s);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.line;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = s; x < width - 1; x += s) { ctx.moveTo(x0 + x, y0); ctx.lineTo(x0 + x, y0 + height); }
      for (let y = s; y < height - 1; y += s) { ctx.moveTo(x0, y0 + y); ctx.lineTo(x0 + width, y0 + y); }
      ctx.stroke();

      ctx.fillStyle = c.second;
      for (const m of matter) {
        ctx.globalAlpha = m.extra ? Math.min(1, Math.max(0, v.mass - 1)) : 1;
        dot(ctx, x0 + m.x * width, y0 + m.y * s, s * 0.09);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 3;
      ctx.strokeRect(x0, y0, width, height);

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = c.accent;
      ctx.fillText(label(target.mass / target.volume, 'ρ'), x0 + 2, y0 - 16);
      ctx.textAlign = 'right';
      ctx.fillStyle = c.second;
      ctx.fillText(label(target.mass, 'm'), x0 + width - 2, y0 - 16);
      // The width of the space, marked underneath.
      const y = y0 + height + 18, gap = 22;
      arrow(ctx, w / 2 - gap, y, x0, y, c.ink, 2);
      arrow(ctx, w / 2 + gap, y, x0 + width, y, c.ink, 2);
      ctx.fillStyle = c.ink;
      ctx.textAlign = 'center';
      ctx.fillText(label(target.volume, 'V'), w / 2, y);
    },
  };

  // ---------- Cutting a block: mass and volume shrink, density does not ----------
  const cutting = {
    caption: 'A 1 litre block of iron. The bars show what happens to its mass, volume and density.',
    smooth: true,
    controls: [{ id: 'keep', label: 'How much of the block you keep', min: 10, max: 100, step: 10, value: 100, unit: '%' }],
    draw(ctx, w, h, v, t, c, target) {
      const part = v.keep / 100, size = Math.min(w * 0.3, h * 0.5), left = w * 0.06, base = h * 0.82;
      ctx.strokeStyle = c.soft;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.strokeRect(left, base - size, size, size);
      ctx.setLineDash([]);
      ctx.fillStyle = '#7d828a';
      ctx.fillRect(left, base - size, size * part, size);
      ctx.strokeStyle = c.ink;
      ctx.strokeRect(left, base - size, size * part, size);

      const from = w * 0.44, room = w * 0.54, full = h * 0.64, small = w < 500;
      ctx.font = ctx.font.replace('16px', small ? '13px' : '16px');
      ctx.fillStyle = c.ink;
      ctx.fillRect(from, base, room, 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const now = target.keep / 100;
      [['Mass', part, c.second, kg(7.86 * now) + ' kg'], ['Volume', part, c.second, now + ' L'], ['Density', 1, c.accent, '7.86 kg/L']]
        .forEach(([name, share, colour, amount], i) => {
          const x = from + ((i + 0.5) / 3) * room, bar = room * 0.17;
          ctx.fillStyle = colour;
          ctx.fillRect(x - bar / 2, base - full * share, bar, full * share);
          ctx.fillStyle = c.ink;
          ctx.fillText(amount, x, base - full * share - 13);
          ctx.fillText(name, x, base + 18);
        });
      return `Density = ${kg(7.86 * now)} kg ÷ ${now} L = 7.86 kg/L`;
    },
  };

  // ---------- Solid, liquid and gas in the same space ----------
  // Lengths are in molecule widths. The box is 13 wide and 7.9 high.
  const boxW = 13, boxH = 7.9;
  const solid = [];
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < (row % 2 ? 12 : 13); col++) solid.push({ x: 0.5 + col + (row % 2) / 2, y: 0.5 + row * 0.8625, seed: (row * 13 + col) * 2.4 });
  }
  const liquid = Array.from({ length: 98 }, (_, i) => ({ x: ((i * 0.618) % 1) * boxW, y: ((i * 0.755) % 1) * boxH, a: i * 2.4 }));
  const gas = Array.from({ length: 5 }, (_, i) => ({ x: 1 + i * 2.6, y: 1 + ((i * 3.1) % 6), vx: 3.2 * Math.cos(i * 2.4 + 0.7), vy: 3.2 * Math.sin(i * 2.4 + 0.7) }));
  // Pushes overlapping molecules apart and keeps them all inside the box.
  function separate(list) {
    for (let i = 0; i < list.length; i++) {
      for (let j = 0; j < i; j++) {
        const p = list[i], q = list[j], dx = p.x - q.x, dy = p.y - q.y, gap = Math.hypot(dx, dy);
        if (gap >= 0.98 || !gap) continue;
        const push = (0.98 - gap) / 2 / gap;
        p.x += dx * push; p.y += dy * push;
        q.x -= dx * push; q.y -= dy * push;
      }
    }
    for (const p of list) {
      p.x = Math.min(boxW - 0.5, Math.max(0.5, p.x));
      p.y = Math.min(boxH - 0.5, Math.max(0.5, p.y));
    }
  }
  for (let i = 0; i < 150; i++) separate(liquid);
  let stateSeconds = 0;
  const states = {
    caption: 'The same small space, filled in three ways. Circles are molecules or atoms. A real gas is even emptier than this.',
    animate: true,
    controls: [{ id: 'state', label: 'State', value: 2, options: [{ value: 0, label: 'Solid' }, { value: 1, label: 'Liquid' }, { value: 2, label: 'Gas' }] }],
    draw(ctx, w, h, v, t, c) {
      const dt = Math.min(Math.max(t - stateSeconds, 0), 0.05);
      stateSeconds = t;
      const s = Math.min((w * 0.9) / boxW, (h * 0.9) / boxH), x0 = (w - boxW * s) / 2, y0 = (h - boxH * s) / 2;
      let shown = [];
      if (v.state === 0) {
        shown = solid.map(m => ({ x: m.x + 0.035 * Math.sin(t * 17 + m.seed), y: m.y + 0.035 * Math.cos(t * 19 + m.seed * 2) }));
      } else if (v.state === 1) {
        if (dt) {
          liquid.forEach((m, i) => {
            m.a += dt * 2.5 * Math.sin(t * 0.9 + i * 1.7); // each one keeps changing direction
            m.x += 1.5 * dt * Math.cos(m.a);
            m.y += 1.5 * dt * Math.sin(m.a);
          });
          for (let i = 0; i < 6; i++) separate(liquid);
        }
        shown = liquid;
      } else {
        for (const m of gas) {
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          if (m.x < 0.5 || m.x > boxW - 0.5) { m.vx = Math.abs(m.vx) * (m.x < 1 ? 1 : -1); }
          if (m.y < 0.5 || m.y > boxH - 0.5) { m.vy = Math.abs(m.vy) * (m.y < 1 ? 1 : -1); }
        }
        shown = gas;
      }
      ctx.fillStyle = c.field;
      ctx.fillRect(x0, y0, boxW * s, boxH * s);
      ctx.fillStyle = c.second;
      for (const m of shown) dot(ctx, x0 + m.x * s, y0 + m.y * s, s * 0.46);
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 4;
      ctx.strokeRect(x0 - 2, y0 - 2, boxW * s + 4, boxH * s + 4);
      return [
        'Solid: packed tightly in place. Aluminium is 2700 kg/m³.',
        'Liquid: still packed, but sliding past each other. Water is about 1000 kg/m³.',
        'Gas: mostly empty space. Air is only about 1.2 kg/m³.',
      ][v.state];
    },
  };

  // ---------- Squeezing air and water with the same pressure ----------
  const air = Array.from({ length: 36 }, (_, i) => {
    const angle = i * 2.4 + 0.5;
    return { x: (i * 0.618 + 0.3) % 1, y: (i * 0.755 + 0.2) % 1, vx: Math.cos(angle), vy: Math.sin(angle) };
  });
  let airSeconds = 0;
  const squeeze = {
    caption: 'Both pistons are pushed with the same pressure, and nothing leaks out. The temperature stays the same.',
    animate: true,
    smooth: true,
    controls: [{ id: 'p', label: 'Pressure', min: 1, max: 10, step: 1, value: 1, unit: 'bar' }],
    draw(ctx, w, h, v, t, c, target) {
      const dt = Math.min(Math.max(t - airSeconds, 0), 0.1);
      airSeconds = t;
      const width = Math.min(w * 0.36, h * 0.6), full = h * 0.52, base = h * 0.88, top = base - full;
      const tank = (x, name, level, fill) => {
        const height = full * level, y = base - height, push = h * (0.05 + 0.012 * v.p);
        fill(x, y, height);
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x - 2, top - h * 0.1);
        ctx.lineTo(x - 2, base + 2);
        ctx.lineTo(x + width + 2, base + 2);
        ctx.lineTo(x + width + 2, top - h * 0.1);
        ctx.stroke();
        ctx.fillStyle = c.soft;
        ctx.fillRect(x + 1, y - h * 0.035, width - 2, h * 0.035);
        for (const at of [0.25, 0.5, 0.75]) arrow(ctx, x + width * at, y - h * 0.045 - push, x + width * at, y - h * 0.045, c.accent, 3);
        ctx.fillStyle = c.ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(name, x + width / 2, base + h * 0.06);
      };
      tank(w * 0.27 - width / 2, 'Air', 1 / v.p, (x, y, height) => {
        const r = Math.max(2.5, h * 0.011), step = dt * h * 0.3, iw = width - 2 * r, ih = Math.max(1, height - 2 * r);
        ctx.fillStyle = c.field;
        ctx.fillRect(x, y, width, height);
        ctx.fillStyle = c.second;
        for (const m of air) {
          m.x += (m.vx * step) / iw;
          m.y += (m.vy * step) / ih;
          if (m.x < 0 || m.x > 1) { m.vx = Math.abs(m.vx) * (m.x < 0 ? 1 : -1); m.x = Math.min(1, Math.max(0, m.x)); }
          if (m.y < 0 || m.y > 1) { m.vy = Math.abs(m.vy) * (m.y < 0 ? 1 : -1); m.y = Math.min(1, Math.max(0, m.y)); }
          dot(ctx, x + r + m.x * iw, y + r + m.y * ih, r);
        }
      });
      // Water at 20 °C: 998 kg/m³ at 1 bar and about 1003 at 100 bar.
      const water = p => 998 + (5 / 99) * (p - 1);
      tank(w * 0.73 - width / 2, 'Water', 998 / water(v.p), (x, y, height) => {
        ctx.fillStyle = c.second;
        ctx.globalAlpha = 0.6;
        ctx.fillRect(x, y, width, height);
        ctx.globalAlpha = 1;
      });
      return `Air: ${(1.2 * target.p).toFixed(1)} kg/m³. Water: ${water(target.p).toFixed(1)} kg/m³.`;
    },
  };

  // ---------- Float or sink ----------
  const floating = {
    caption: 'A solid block in water. Water has a density of about 1000 kg/m³.',
    smooth: true,
    controls: [{ id: 'density', label: 'Density of the block', min: 100, max: 2000, step: 50, value: 550, unit: 'kg/m³' }],
    draw(ctx, w, h, v, t, c, target) {
      const surface = h * 0.38, floor = h * 0.93, size = h * 0.27;
      // Floating: the share under water is density ÷ 1000. Just above 1000 it goes all the way down.
      const fall = Math.min(1, Math.max(0, (v.density - 1000) / 50));
      const bottom = surface + size * Math.min(1, v.density / 1000) + (floor - surface - size) * fall ** 2;
      const left = w / 2 - size / 2;

      ctx.fillStyle = '#c99a5b';
      ctx.fillRect(left, bottom - size, size, size);
      ctx.fillStyle = `rgba(20,20,25,${0.75 * Math.min(1, v.density / 2000)})`; // darker means denser
      ctx.fillRect(left, bottom - size, size, size);
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(left, bottom - size, size, size);
      ctx.fillStyle = c.second;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(0, surface, w, floor - surface);
      ctx.globalAlpha = 1;
      ctx.fillRect(0, surface - 1, w, 3);
      ctx.fillStyle = c.soft;
      ctx.fillRect(0, floor, w, h - floor);
      ctx.fillStyle = c.ink;
      ctx.textBaseline = 'top';
      ctx.fillText('Water', 16, surface + 10);

      const d = target.density;
      if (d < 1000) return `Less dense than water: it floats, with ${Math.round(d / 10)}% of it under the surface.`;
      if (d > 1000) return 'Denser than water: it sinks.';
      return 'The same density as water: it neither rises nor sinks.';
    },
  };

  addLesson({
    id: 'density',
    group: 'Fluid mechanics',
    title: 'What is density?',
    summary: 'Density tells you how much mass is packed into each bit of space.',
    blocks: [
      { heading: 'Same size, different mass' },
      { text: 'Imagine two blocks that look the same size. One is wood and one is iron. You can lift the wood easily, but the iron surprises your arm. The iron has much more mass packed into the same space.' },
      { text: '<strong>Mass</strong> is how much matter there is in total. <strong>Density</strong> is how much of it sits in each bit of space.' },
      { figure: scale },

      { heading: 'Build the equation' },
      { text: 'Here $m$ is mass, $V$ is volume (the space it fills) and $\\rho$ is density. That letter is the Greek “rho”, not a p. Press <strong>Next step</strong> and watch the yellow square.' },
      { build: {
        figure: crowd,
        steps: [
          { maths: 'm\\ \\text{in}\\ V\\ \\text{gives}\\ \\rho', why: 'Start with some mass spread evenly through a space. Each square holds 2 dots.', set: { mass: 1, volume: 1 } },
          { maths: '\\rho \\propto m', why: 'Double the mass in the same space. Now each square holds 4 dots, so density grows in step with mass.', set: { mass: 2, volume: 1 } },
          { maths: '\\rho \\propto \\frac{1}{V}', why: 'Now double the space. The same mass spreads out, and each square is back to 2 dots. Twice the volume, half the density.', set: { mass: 2, volume: 2 } },
          { maths: '\\rho = \\frac{m}{V}', why: 'Put both together. No extra number is needed, because density is defined as exactly this.', set: { mass: 2, volume: 2 } },
          { maths: 'm = \\rho\\,V', why: 'Multiply both sides by $V$. In the picture: dots per square, times the number of squares, gives all the dots.', set: { mass: 2, volume: 2 } },
        ],
      } },
      { text: 'It is the same idea as pressure. Pressure is force shared over an area, and density is mass shared over a volume. If the mass is not spread evenly, $m/V$ gives the average density.' },

      { heading: 'The units' },
      { equation: '\\text{unit of density} = \\frac{\\text{kg}}{\\text{m}^3}', note: 'A cubic metre is a big box, a little taller than a kitchen table. Filled with water, it holds about 1000 kg, as much as a small car.' },
      { text: 'For small things, grams and cubic centimetres are easier. Here is how the two units connect.' },
      { steps: [
        { maths: '1\\ \\text{m} = 100\\ \\text{cm}', why: 'Start with one side of the box.' },
        { maths: '1\\ \\text{m}^3 = 100^3 = 1\\,000\\,000\\ \\text{cm}^3', why: 'A volume has three sides, so multiply by 100 three times.' },
        { maths: '1\\,000\\,000\\ \\text{g} = 1000\\ \\text{kg}', why: 'Put 1 gram in every small cube and add them all up.' },
        { maths: '1\\ \\frac{\\text{g}}{\\text{cm}^3} = 1000\\ \\frac{\\text{kg}}{\\text{m}^3}', why: 'So the two numbers always differ by 1000. Water is about 1 in the first unit and 1000 in the second.' },
      ] },

      { heading: 'Does the amount matter?' },
      { guess: {
        question: 'Guess first: you cut a block of iron in half. What is the density of one half?',
        options: ['Half as much', 'The same', 'Twice as much'],
        right: 1,
        explain: 'Half the block has half the mass, but it also fills half the space. The two halves cancel in $m/V$. Move the slider below to see it.',
      } },
      { figure: cutting },
      { text: 'So density belongs to the <strong>material</strong>, not to the piece you are holding. A drop of water and a full swimming pool have the same density, as long as they are equally warm.' },

      { heading: 'Try it with real numbers' },
      { guess: {
        question: 'Guess first: how much mass does the air in a normal room have? The room is 5 m long, 4 m wide and 2.5 m high.',
        options: ['About 60 g', 'About 6 kg', 'About 60 kg'],
        right: 2,
        explain: 'The volume is $V = 5 \\times 4 \\times 2.5 = 50\\ \\text{m}^3$, and air has a density of about $1.2\\ \\text{kg/m}^3$. So $m = \\rho V = 1.2 \\times 50 = 60\\ \\text{kg}$, as much as a person.',
      } },
      { text: 'Air has a very low density, but a room holds a lot of it.' },

      { heading: 'Why are some things denser?' },
      { text: 'There are two reasons. The first is how closely the molecules are packed.' },
      { figure: states },
      { text: 'The second is how heavy each one is. Gold and aluminium pack their atoms almost equally closely, but one gold atom is about 7 times heavier. That is why gold is about 7 times denser.' },

      { heading: 'Can density change?' },
      { text: 'Yes, if the same mass is made to fill a different space. Squeeze some air and some water equally hard and compare them.' },
      { figure: squeeze },
      { text: 'A gas is mostly empty space, so its molecules are easy to push closer together. In a liquid they already touch, so there is almost no space left to squeeze out. That is why we usually treat the density of a liquid as constant.' },
      { text: 'Temperature matters too. Most things spread out when they are heated, so their density drops. Water goes from about 998 kg/m³ at 20 °C to about 975 kg/m³ at 75 °C. A gas changes much more.' },

      { heading: 'Float or sink?' },
      { text: 'To know if a solid block floats in water, you do not need its size or its mass. You only need to compare the two densities. Move the slider past 1000 and see.' },
      { figure: floating },
      { text: 'Ice is about 917 kg/m³, so about nine tenths of it stays under the water. This is why most of an iceberg is hidden.' },
      { text: 'Comparing with water is so useful that it has its own name, <strong>specific gravity</strong>.' },
      { equation: '\\text{SG} = \\frac{\\rho}{\\rho_{\\text{water}}}', note: 'It has no unit, because it is one density divided by another. In water, below 1 floats and above 1 sinks.' },

      { heading: 'Check yourself' },
      { check: [
        { question: 'A block has a mass of 540 kg and a volume of 0.2 m³. What is its density?', answer: '$\\rho = m/V = 540/0.2 = 2700\\ \\text{kg/m}^3$. That matches aluminium.' },
        { question: 'You drink half of a bottle of water. What happens to the density of the water that is left?', answer: 'Nothing. Half the mass is left, and it fills half the space.' },
        { question: 'Iron is almost 8 times denser than water. How can an iron ship float?', answer: 'A ship is mostly air inside. Its total mass divided by its total volume, air included, is less than the density of water.' },
        { question: 'You push the piston of a closed syringe full of air. What happens to the density of the air?', answer: 'It rises. The mass is the same, but it fills a smaller volume.' },
      ] },
    ],
  });
}
