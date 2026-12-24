{
  // A block pressed into soft ground (3-D). One red arrow for every 10 cm², so all arrows together are the force.
  function drawBlock(ctx, w, h, c, view, { force, area, maxForce, maxPressure, forceLabel, areaLabel, pressureLabel }) {
    const share = force / area / maxPressure, half = 0.75 * Math.sqrt(area / 200), sink = 0.2 * share, tall = 0.42;
    const s = space(ctx, view, w / 2, h * 0.54, Math.min(h * 0.42, w * 0.24));
    s.box([-1.55, -1.05, -0.95], [1.55, 1.05, 0], rockColour, { alpha: 0.32, edge: c.soft, width: 1 });
    s.face([[-half, -half, -sink], [half, -half, -sink], [half, half, -sink], [-half, half, -sink]], c.accent, { alpha: 0.25 + 0.6 * share });
    s.box([-half, -half, -sink], [half, half, tall - sink], '#2f93a3', { edge: c.ink });
    const push = 0.25 + 0.6 * (force / maxForce);
    s.arrow([0, 0, tall - sink + push], [0, 0, tall - sink + 0.02], c.ink, 8);
    const count = Math.round(area / 10), across = Math.ceil(Math.sqrt(count)), rows = Math.ceil(count / across);
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / across), inRow = Math.min(across, count - row * across);
      const x = (((i % across) + 0.5) / inRow) * 2 * half - half, y = ((row + 0.5) / rows) * 2 * half - half;
      s.arrow([x, y, -sink - 0.02], [x, y, -sink - 0.06 - 0.62 * share], c.accent, 3);
    }
    s.text(forceLabel, [0, 0, tall - sink + push * 0.75], c.ink, 16, 0, 'left');
    s.text(areaLabel, [half * s.front.x, 0, tall - sink], c.ink, 0, 0);
    if (pressureLabel) s.text(pressureLabel, [half, 0, -sink - 0.3], c.accent, 20, 0);
    s.keep([0, 0, 1.25]);
    s.render(c.bg);
  }

  // ---------- The same push on a small or a large area ----------
  const pushOnGround = {
    caption: 'Each red arrow is the push on one small patch of ground. Longer arrows and a deeper red mean more pressure.',
    smooth: true,
    turn: { yaw: 0.5, pitch: 0.26 },
    controls: [
      { id: 'force', label: 'Force pushing down', min: 200, max: 600, step: 50, value: 400, unit: 'N' },
      { id: 'area', label: 'Area touching the ground', min: 50, max: 200, step: 10, value: 100, unit: 'cm²' },
    ],
    draw(ctx, w, h, v, t, c, target, view) {
      ctx.font = ctx.font.replace('16px', w < 500 ? '14px' : '17px');
      drawBlock(ctx, w, h, c, view, { ...v, maxForce: 600, maxPressure: 600 / 50, forceLabel: target.force + ' N', areaLabel: target.area + ' cm²' });
      const m2 = target.area / 10000;
      return `Pressure = ${target.force} N ÷ ${m2.toFixed(3)} m² = ${(target.force / m2 / 1000).toFixed(1)} kPa`;
    },
  };

  // ---------- The same block, driven by the derivation ----------
  const derivationBlock = {
    caption: 'Watch the length of the red arrows. That is the pressure.',
    smooth: true,
    turn: { yaw: 0.5, pitch: 0.26 },
    draw(ctx, w, h, v, t, c, target, view) {
      ctx.font = 'italic ' + ctx.font.replace('16px', '20px');
      const f = target.force / 200, a = target.area / 100, p = f / a, label = (n, letter) => (n === 1 ? '' : n) + letter;
      drawBlock(ctx, w, h, c, view, { ...v, maxForce: 400, maxPressure: 400 / 100, forceLabel: label(f, 'F'), areaLabel: label(a, 'A'), pressureLabel: label(p, 'P') });
    },
  };

  // ---------- Real pressures on one long scale (2-D) ----------
  const places = [['a coin lying on a table', 100], ['an apple in your hand', 700], ['a book on a table', 1500], ['water, 1 m deep', 9810], ['the air around you', 101300], ['the air in a car tyre', 330000], ['a diver at 40 m', 503000], ['water from a pressure washer', 1.2e7], ['an oil reservoir, 3 km deep', 3e7]];
  const units = [['Pa', 1], ['kPa', 1e3], ['bar', 1e5], ['psi', 6895]];
  const scaleOfPressure = {
    caption: 'Every step to the right is ten times more pressure. Typical values; the air in the tyre, at the diver and in the reservoir includes the air pressure around us.',
    smooth: true,
    controls: [
      { id: 'i', label: 'Example', min: 0, max: places.length - 1, step: 1, value: 4, unit: '' },
      { id: 'unit', label: 'Unit', value: 1, options: units.map(([label], value) => ({ value, label })) },
    ],
    draw(ctx, w, h, v, t, c, target) {
      const left = w * 0.06, right = w * 0.95, y = h * 0.62, X = p => left + ((Math.log10(p) - 1.6) / 6.4) * (right - left), small = w < 500;
      const a = places[Math.floor(v.i)][1], b = places[Math.min(places.length - 1, Math.ceil(v.i))][1], now = a * (b / a) ** (v.i % 1);
      const shade = ctx.createLinearGradient(left, 0, right, 0); shade.addColorStop(0, '#9fd3dc'); shade.addColorStop(0.55, '#f7c600'); shade.addColorStop(1, '#c8202f');
      ctx.fillStyle = shade; ctx.beginPath(); ctx.roundRect(left, y - h * 0.045, right - left, h * 0.09, 8); ctx.fill();
      ctx.fillStyle = c.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = ctx.font.replace('16px', small ? '11px' : '14px');
      const [name, size] = units[target.unit], write = p => { const n = p / size; return n >= 1000 ? Math.round(+n.toPrecision(3)).toLocaleString('en') : +n.toPrecision(2) + ''; };
      for (let q = 2; q <= 7; q++) { ctx.fillRect(X(10 ** q) - 1, y + h * 0.045, 2, 8); ctx.fillText(write(10 ** q), X(10 ** q), y + h * 0.11); }
      ctx.fillText(name, right, y + h * 0.18);
      places.forEach(([, p], i) => { ctx.beginPath(); ctx.arc(X(p), y, i === target.i ? 9 : 5, 0, 2 * Math.PI); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#1b1a17'; ctx.lineWidth = 2; ctx.stroke(); });
      arrow(ctx, X(now), h * 0.36, X(now), y - h * 0.06, c.accent, 6);
      ctx.font = 'bold ' + ctx.font.replace(/\d+px/, small ? '15px' : '22px'); ctx.fillStyle = c.ink;
      const words = places[target.i][0], half = ctx.measureText(words).width / 2 + 8;
      ctx.fillText(words, Math.min(w - half, Math.max(half, X(now))), h * 0.27);
      return `${words[0].toUpperCase() + words.slice(1)}: about ${write(places[target.i][1])} ${name}`;
    },
  };

  // ---------- Flat shoes or narrow heels ----------
  const weight = 60 * 9.81;
  const shoes = {
    caption: 'One of the two shoes is shown. The dents and arrows are not to scale: the real difference is far bigger.',
    smooth: true,
    controls: [
      { id: 'heels', label: 'Shoes', value: 0, options: [{ value: 0, label: 'Flat shoes' }, { value: 1, label: 'Narrow heels' }] },
    ],
    draw(ctx, w, h, v, t, c, target) {
      const s = v.heels, unit = Math.min(w * 0.42, h * 0.5), floor = h * 0.68;
      const x0 = w / 2 - unit * 0.4, depth = h * (0.012 + 0.11 * s);
      // Part of the floor in contact: the whole sole, or only the heel tip.
      const from = x0 + unit * 0.03 * s, to = x0 + unit * (1 - 0.89 * s);

      const shape = (alpha, path) => {
        if (alpha <= 0.01) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x0, floor + depth);
        ctx.scale(unit, unit);
        path();
        ctx.restore();
      };
      const leg = ankle => {
        ctx.fillStyle = c.soft;
        ctx.fillRect(0.02, -2, 0.3, 2 + ankle);
      };
      shape(1 - s, () => {
        leg(-0.4);
        ctx.fillStyle = c.second;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(1, 0);
        ctx.quadraticCurveTo(1.03, -0.17, 0.8, -0.2);
        ctx.quadraticCurveTo(0.5, -0.25, 0.36, -0.46);
        ctx.lineTo(-0.02, -0.46);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c.ink;
        ctx.fillRect(0, -0.05, 1, 0.05);
      });
      shape(s, () => {
        leg(-0.88);
        ctx.fillStyle = c.second;
        ctx.beginPath();
        ctx.moveTo(-0.02, -0.94);
        ctx.lineTo(0.36, -0.94);
        ctx.quadraticCurveTo(0.5, -0.66, 0.8, -0.56);
        ctx.quadraticCurveTo(1.04, -0.5, 1.02, -0.4);
        ctx.lineTo(0.74, -0.38);
        ctx.quadraticCurveTo(0.45, -0.42, 0.2, -0.64);
        ctx.lineTo(0, -0.64);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c.ink;
        ctx.beginPath();
        ctx.moveTo(0, -0.66);
        ctx.lineTo(0.2, -0.66);
        ctx.lineTo(0.11, 0);
        ctx.lineTo(0.03, 0);
        ctx.closePath();
        ctx.fill();
      });

      // The floor, dented under the contact patch.
      const slope = 6 + 16 * s;
      ctx.beginPath();
      ctx.moveTo(-4, h + 4);
      ctx.lineTo(-4, floor);
      ctx.lineTo(from - slope, floor);
      ctx.quadraticCurveTo(from - 2, floor, from, floor + depth);
      ctx.lineTo(to, floor + depth);
      ctx.quadraticCurveTo(to + 2, floor, to + slope, floor);
      ctx.lineTo(w + 4, floor);
      ctx.lineTo(w + 4, h + 4);
      ctx.closePath();
      ctx.fillStyle = c.yel;
      ctx.fill();
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 2;
      ctx.stroke();

      const count = Math.max(1, Math.round(9 * (1 - s)));
      for (let i = 0; i < count; i++) {
        const x = from + ((i + 0.5) / count) * (to - from), y = floor + depth + 5;
        arrow(ctx, x, y, x, y + h * (0.045 + 0.09 * s), '#a3121f', 2.5 + 2.5 * s);
      }
      return target.heels
        ? `Pressure = 589 N ÷ 0.0002 m² ≈ ${Math.round(weight / 0.0002 / 1000).toLocaleString('en')} kPa. That is 150 times higher.`
        : `Pressure = 589 N ÷ 0.03 m² ≈ ${Math.round(weight / 0.03 / 1000)} kPa`;
    },
  };

  // ---------- Molecules hitting the walls of a box, with a gauge driven by the hits (3-D) ----------
  const molecules = Array.from({ length: 80 }, (_, i) => { // directions spread evenly over a ball
    const up = 1 - (2 * (i * 0.618 % 1)), round = Math.sqrt(1 - up * up), turn = i * 2.4;
    return { p: [(i * 0.8192) % 1, (i * 0.671) % 1, (i * 0.5497) % 1], d: [round * Math.cos(turn), round * Math.sin(turn), up] };
  });
  const tick = stopwatch(), sides = [1.7, 1.2, 1.2];
  let hits = [], reading = 1;
  const box = {
    caption: 'Dots are gas molecules. A red flash is one hit on a wall, and the hits move the needle. It trembles because there are only a few molecules here. Real gas has so many that the needle looks still.',
    animate: true,
    turn: { yaw: 0.45, pitch: 0.28 },
    controls: [
      { id: 'number', label: 'Number of molecules', min: 10, max: 80, step: 10, value: 40 },
      { id: 'speed', label: 'Their speed', min: 0.5, max: 2, step: 0.5, value: 1, unit: '× starting speed' },
    ],
    draw(ctx, w, h, v, t, c, target, view) {
      const { dt, again } = tick(t);
      if (again) { hits = []; reading = 1; }
      const pace = 1.1 * v.speed, moving = molecules.slice(0, v.number), volume = sides[0] * sides[1] * sides[2];
      let push = 0; // momentum given to the walls, for each unit of area, averaged over the three directions
      for (const m of moving) for (let k = 0; k < 3; k++) {
        m.p[k] += (m.d[k] * pace * dt) / sides[k];
        if (m.p[k] < 0 || m.p[k] > 1) {
          const wall = m.p[k] < 0 ? 0 : 1;
          m.p[k] = wall ? 2 - m.p[k] : -m.p[k]; m.d[k] = -m.d[k];
          push += (Math.abs(m.d[k]) * pace * sides[k]) / volume / 3;
          hits.push({ p: m.p.map((q, j) => (j === k ? wall : q)), k, t });
        }
      }
      if (dt) { const memory = 2, starting = (40 * 1.1 ** 2) / (3 * volume); reading = reading * Math.exp(-dt / memory) + push / starting / memory; }
      hits = hits.filter(q => t - q.t < 0.35);
      const s = space(ctx, view, w * 0.35, h * 0.5, Math.min(h * 0.46, w * 0.24)), at = p => p.map((q, k) => (q - 0.5) * sides[k]);
      s.box([-0.85, -0.6, -0.6], [0.85, 0.6, 0.6], c.second, { alpha: 0.06, edge: c.ink, width: 2 });
      for (const m of moving) s.ball(at(m.p.map(q => 0.03 + 0.94 * q)), 0.045, '#2f93a3');
      for (const q of hits) {
        const r = 0.05 + 0.28 * (t - q.t), [a, b] = [0, 1, 2].filter(k => k !== q.k), o = at(q.p);
        s.face(Array.from({ length: 10 }, (_, i) => { const n = o.slice(); n[a] += r * Math.cos((i * Math.PI) / 5); n[b] += r * Math.sin((i * Math.PI) / 5); return n; }), c.accent, { alpha: 0.75 * (1 - (t - q.t) / 0.35) });
      }
      s.render(c.bg);

      // Gauge from 0 to 8 times the starting pressure.
      const gx = w * 0.83, gy = h * 0.46, gr = Math.min(w * 0.115, h * 0.24), turn = n => Math.PI * (0.75 + 1.5 * Math.min(n / 8, 1.04));
      ctx.lineCap = 'butt';
      for (let n = 0; n < 8; n++) { ctx.strokeStyle = `hsl(${190 - 23 * n} 60% 48%)`; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(gx, gy, gr, turn(n), turn(n + 1)); ctx.stroke(); }
      ctx.font = ctx.font.replace('16px', w < 500 ? '12px' : '16px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = c.ink;
      for (let n = 0; n <= 8; n += 2) ctx.fillText(n, gx + Math.cos(turn(n)) * (gr + 15), gy + Math.sin(turn(n)) * (gr + 14));
      const a = turn(reading);
      arrow(ctx, gx, gy, gx + Math.cos(a) * gr * 0.8, gy + Math.sin(a) * gr * 0.8, c.accent, 5);
      ctx.fillStyle = c.ink; ctx.beginPath(); ctx.arc(gx, gy, 6, 0, 2 * Math.PI); ctx.fill();
      ctx.fillText('Pressure', gx, gy + gr + 28);
      const settles = (v.number / 40) * v.speed ** 2; // number × speed²
      return settles === 1 ? 'The needle settles around 1, the starting pressure.' : `The needle settles around ${+settles.toFixed(2)} times the starting pressure.`;
    },
  };

  // ---------- A blob of water pushed equally or unequally ----------
  let pushedSince = 0, lastPush = 0;
  const blob = {
    caption: 'The circle marks a small blob of water. The arrows are the pushes from the water around it.',
    animate: true,
    controls: [
      { id: 'uneven', label: 'Pushes on the blob', value: 0, options: [{ value: 0, label: 'Equal pushes' }, { value: 1, label: 'Harder from the left' }] },
    ],
    draw(ctx, w, h, v, t, c) {
      if (v.uneven !== lastPush || t < pushedSince) { pushedSince = t; lastPush = v.uneven; }
      const r = h * 0.12, length = h * 0.15, cycle = 2.6;
      const time = (t - pushedSince) % cycle;
      const start = v.uneven ? w * 0.36 : w * 0.5;
      const x = start + (v.uneven ? w * 0.36 * (time / cycle) ** 2 : 0), y = h * 0.5;

      ctx.globalAlpha = 0.18;
      ctx.fillStyle = c.second;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = v.uneven ? Math.min(1, (cycle - time) / 0.4) : 1; // fade, then start over
      ctx.fillStyle = c.second;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fill();
      for (let i = 0; i < 8; i++) {
        const cos = Math.cos((i * Math.PI) / 4), sin = Math.sin((i * Math.PI) / 4);
        const long = length * (1 + (v.uneven ? 0.9 * Math.max(0, -cos) : 0));
        arrow(ctx, x + cos * (r + 5 + long), y + sin * (r + 5 + long), x + cos * (r + 5), y + sin * (r + 5), c.accent, 3.5);
      }
      ctx.globalAlpha = 1;
      return v.uneven
        ? 'The push from the left wins, so the blob speeds up to the right. This water is not at rest.'
        : 'The pushes cancel out, so the blob stays where it is.';
    },
  };

  // ---------- A very small plate turned under water, seen through a magnifier ----------
  const turningPlate = {
    caption: 'A very small plate, seen through a magnifier. However you turn it, the arrows stay the same length and meet it at a right angle.',
    smooth: true,
    controls: [{ id: 'angle', label: 'Turn the plate', min: 0, max: 180, step: 5, value: 30, unit: '°' }],
    draw(ctx, w, h, v, t, c, target) {
      const surface = h * 0.1, turn = (-v.angle * Math.PI) / 180;
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = c.second;
      ctx.fillRect(0, surface, w, h - surface);
      ctx.globalAlpha = 1;
      ctx.fillStyle = c.second;
      ctx.fillRect(0, surface - 1, w, 3);
      ctx.fillStyle = c.ink;
      ctx.textBaseline = 'top';
      ctx.fillText('Still water', 16, surface + 10);

      const px = w * 0.17, lens = { x: w * 0.6, y: h * 0.56, r: h * 0.37 };
      ctx.strokeStyle = c.soft;
      ctx.lineWidth = 1.5;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(px, lens.y + side * 10);
        ctx.lineTo(lens.x, lens.y + side * lens.r);
        ctx.stroke();
      }
      const plate = (x, y, half, thick) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(turn);
        ctx.fillStyle = c.ink;
        ctx.fillRect(-half, -thick / 2, 2 * half, thick);
      };
      ctx.beginPath();
      ctx.arc(px, lens.y, 10, 0, 2 * Math.PI);
      ctx.stroke();
      plate(px, lens.y, 5, 2);
      ctx.restore();

      ctx.beginPath();
      ctx.arc(lens.x, lens.y, lens.r, 0, 2 * Math.PI);
      ctx.fillStyle = c.bg;
      ctx.fill();
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 4;
      ctx.stroke();
      const half = h * 0.17, length = h * 0.17;
      plate(lens.x, lens.y, half, 8);
      for (let i = 0; i < 5; i++) {
        const x = -half + ((i + 0.5) / 5) * 2 * half;
        arrow(ctx, x, -8 - length, x, -7, c.accent, 3);
        arrow(ctx, x, 8 + length, x, 7, c.accent, 3);
      }
      ctx.restore();
      return `Plate turned ${target.angle}°. The pressure on both faces has not changed.`;
    },
  };

  addLesson({
    id: 'pressure',
    group: 'Fluid mechanics',
    title: 'Pressure',
    blocks: [
      { heading: 'The idea' },
      { text: 'Press your palm flat on a table. Now push just as hard with only the tip of one finger. You are using the same strength, but your fingertip starts to hurt and your palm does not. Why? With your palm, the push is spread over a large area, so every small piece of skin takes only a little of it. With your fingertip, the whole push lands on one tiny spot.' },
      { text: 'So there are two different things here. <strong>Force</strong> is the whole push, all of it together. <strong>Pressure</strong> tells you how much of that push lands on each small piece of area. This is also why a sharp knife cuts better than a blunt one: the edge is so thin that even a gentle push becomes a very high pressure.' },
      { text: 'Try it below. Leave the force alone and make the area smaller. The block sinks deeper, even though nobody is pushing harder.' },
      { figure: pushOnGround },

      { heading: 'Equation' },
      { text: 'Let us write this down with letters. $P$ is the pressure, $F$ is the force, and $A$ is the area. You will also see the sign $\\propto$. It means “changes in step with”: if one doubles, the other doubles too. Press <strong>Next step</strong> and keep an eye on the red arrows.' },
      { build: {
        figure: derivationBlock,
        steps: [
          { maths: 'F\\ \\text{on}\\ A\\ \\text{gives}\\ P', why: 'Start with a force pushing on an area. Each patch of ground feels the pressure.', set: { force: 200, area: 100 } },
          { maths: 'P \\propto F', why: 'Double the force. Every arrow doubles, so pressure grows in step with force.', set: { force: 400, area: 100 } },
          { maths: 'P \\propto \\frac{1}{A}', why: 'Now double the area. The same push is shared by twice as many patches, so every arrow halves.', set: { force: 400, area: 200 } },
          { maths: 'P = \\frac{F}{A}', why: 'Put both together. No extra number is needed, because the unit of pressure is defined to make this exact.', set: { force: 400, area: 200 } },
          { maths: 'F = P\\,A', why: 'Multiply both sides by $A$. In the picture: add up all the red arrows and you get the whole force back.', set: { force: 400, area: 200 } },
        ],
      } },
      { text: 'In words: take the whole push and share it out over the area. A big push on a small area gives a high pressure. A small push on a big area gives a low one. If the push is not spread evenly, then $F/A$ gives you the average.' },

      { heading: 'Units' },
      { equation: '1\\ \\text{Pa} = 1\\ \\frac{\\text{N}}{\\text{m}^2}', note: 'One pascal is tiny: roughly a small apple’s weight spread over a table top. So larger units are common.' },
      { steps: [
        { maths: '1\\ \\text{kPa} = 1000\\ \\text{Pa}', why: 'Kilopascal.' },
        { maths: '1\\ \\text{bar} = 100\\,000\\ \\text{Pa}', why: 'Close to the pressure of the air around you at sea level.' },
        { maths: '1\\ \\text{psi} \\approx 6895\\ \\text{Pa}', why: 'Pounds per square inch. The air around you is about 14.7 psi.' },
      ] },

      { figure: scaleOfPressure },

      { heading: 'Example' },
      { text: 'Think of a person who weighs 60 kg. The floor has to carry their weight, which is $F = 60 \\times 9.81 \\approx 589\\ \\text{N}$. In flat shoes, about 300 cm² of shoe touches the floor. Standing only on two narrow heels, it is about 2 cm². The person has not become any heavier, but look what happens to the floor.' },
      { figure: shoes },

      { heading: 'Pressure in a gas and a liquid' },
      { text: 'Gases and liquids push too, even though they have no hands. A gas is made of a huge number of tiny molecules that fly around all the time. When one of them hits a wall, it bounces back and gives the wall a very small knock. One knock is nothing. But billions of billions of them arrive every second, and together they feel like one steady push. That steady push is the pressure of the gas.' },
      { guess: {
        question: 'Guess first: every molecule now moves twice as fast. What happens to the pressure?',
        options: ['It stays the same', 'It doubles', 'It becomes four times bigger'],
        right: 2,
        explain: 'Each molecule hits twice as hard, and it also comes back twice as often. Two times two is four. Set the speed to 2 below and wait a few seconds for the needle.',
      } },
      { figure: box },
      { text: 'The number of molecules works in a simpler way. If you put twice as many molecules in the same box, there are twice as many knocks, so the pressure doubles. This is what happens when you pump air into a tyre.' },
      { text: 'In a liquid the molecules are not flying around freely. They are packed close together, like people in a crowded bus, and each one leans on the ones next to it. The result is the same: the liquid pushes on everything it touches.' },

      { heading: 'Direction' },
      { text: 'Now a question that confuses many people: which way does pressure push? In a fluid that is not moving, it pushes equally in every direction: down, up and sideways. To see why, let us imagine that it did not, and see what goes wrong.' },
      { figure: blob },
      { text: 'If one side pushed harder, the little blob of water would start to move. But we said that the water is still. So the pushes from all sides must be equal. Now put a tiny plate into the same water and turn it any way you like.' },
      { figure: turningPlate },
      { text: 'The plate has to be very small for this to be exactly true. On a big plate that is tilted, the lower edge is deeper in the water, and the pressure is a little higher there.' },
      { text: 'So pressure itself does not point anywhere. It is just a number that belongs to each place in the fluid, like temperature. What does point somewhere is the <strong>force</strong> on a surface. It always pushes straight at the surface, whichever way that surface is facing.' },

      { heading: 'Practice' },
      { check: [
        { question: 'The force doubles and the area also doubles. What happens to the pressure?', answer: 'Nothing. Twice the push is spread over twice the area, so each bit of area feels the same as before.' },
        { question: 'A 200 N force pushes on 0.5 m². What is the pressure?', answer: '$P = F/A = 200/0.5 = 400\\ \\text{Pa}$.' },
        { question: 'Why does a sealed can of gas have a higher pressure when it is heated?', answer: 'Heating makes the molecules move faster. They hit the walls harder and more often, so the pressure rises.' },
      ] },
    ],
  });
}
