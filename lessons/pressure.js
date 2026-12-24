{
  // Draws a block pressed into the ground. Arrows below it: length = pressure, one per 10 cm²,
  // so all of them together always add up to the force.
  function drawBlock(ctx, w, h, c, { force, area, maxForce, maxPressure, forceLabel, areaLabel, pressureLabel }) {
    const share = force / area / maxPressure;
    const ground = h * 0.52, sink = share * h * 0.13, blockH = h * 0.2;
    const blockW = (area / 200) * w * 0.72, left = (w - blockW) / 2;
    const bottom = ground + sink, top = bottom - blockH;

    ctx.fillStyle = c.field;
    ctx.fillRect(0, ground, w, h - ground);
    ctx.fillStyle = c.soft;
    ctx.fillRect(0, ground - 1, w, 2);
    ctx.fillStyle = c.second;
    ctx.fillRect(left, top, blockW, blockH);
    ctx.fillStyle = c.bg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(areaLabel, w / 2, top + blockH / 2);

    const pushLength = (force / maxForce) * h * 0.2;
    arrow(ctx, w / 2, top - pushLength, w / 2, top - 2, c.ink, 5);
    ctx.fillStyle = c.ink;
    ctx.textAlign = 'left';
    ctx.fillText(forceLabel, w / 2 + 16, top - pushLength / 2);

    const count = Math.round(area / 10), length = share * h * 0.29;
    for (let i = 0; i < count; i++) {
      const x = left + ((i + 0.5) / count) * blockW;
      arrow(ctx, x, bottom + 2, x, bottom + 2 + length, c.accent, 2.5);
    }
    if (pressureLabel) {
      ctx.fillStyle = c.accent;
      ctx.fillText(pressureLabel, left + blockW + 10, bottom + 4 + length / 2);
    }
  }

  // ---------- The same push on a small or a large area ----------
  const pushOnGround = {
    caption: 'Each red arrow is the push on one small patch of ground. Longer arrows mean more pressure.',
    smooth: true,
    controls: [
      { id: 'force', label: 'Force pushing down', min: 200, max: 600, step: 50, value: 400, unit: 'N' },
      { id: 'area', label: 'Area touching the ground', min: 50, max: 200, step: 10, value: 100, unit: 'cm²' },
    ],
    draw(ctx, w, h, v, t, c, target) {
      drawBlock(ctx, w, h, c, {
        ...v, maxForce: 600, maxPressure: 600 / 50,
        forceLabel: target.force + ' N', areaLabel: target.area + ' cm²',
      });
      const m2 = target.area / 10000;
      return `Pressure = ${target.force} N ÷ ${m2.toFixed(3)} m² = ${(target.force / m2 / 1000).toFixed(1)} kPa`;
    },
  };

  // ---------- The same block, driven by the derivation ----------
  const derivationBlock = {
    caption: 'Watch the length of the red arrows. That is the pressure.',
    smooth: true,
    draw(ctx, w, h, v, t, c, target) {
      ctx.font = 'italic ' + ctx.font.replace('16px', '20px');
      const f = target.force / 200, a = target.area / 100, p = f / a;
      const label = (n, letter) => (n === 1 ? '' : n) + letter;
      drawBlock(ctx, w, h, c, {
        ...v, maxForce: 400, maxPressure: 400 / 100,
        forceLabel: label(f, 'F'), areaLabel: label(a, 'A'), pressureLabel: label(p, 'P'),
      });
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

  // ---------- Molecules hitting the walls, with a gauge driven by the hits ----------
  const molecules = Array.from({ length: 80 }, (_, i) => {
    const angle = i * 2.4 + 0.5; // spread the directions evenly
    return { x: (i * 0.618 + 0.3) % 1, y: (i * 0.755 + 0.2) % 1, vx: Math.cos(angle), vy: Math.sin(angle) };
  });
  let hits = [], lastSeconds = 0, reading = 1;
  const box = {
    caption: 'Dots are gas molecules. Each red arrow is one hit on a wall, and the hits move the needle. It trembles because there are only a few molecules here; real gas has so many that the needle looks still.',
    animate: true,
    controls: [
      { id: 'number', label: 'Number of molecules', min: 10, max: 80, step: 10, value: 40 },
      { id: 'speed', label: 'Their speed', min: 0.5, max: 2, step: 0.5, value: 1, unit: '× starting speed' },
    ],
    draw(ctx, w, h, v, t, c) {
      const dt = Math.min(Math.max(t - lastSeconds, 0), 0.1);
      if (t < lastSeconds) { hits = []; reading = 1; } // the lesson was opened again
      lastSeconds = t;
      const pad = 34, r = 5, dial = Math.min(w * 0.3, 230);
      const x0 = pad + r, y0 = pad + r, bw = w - dial - 2 * x0, bh = h - 2 * y0;
      const perSecond = v.speed * h * 0.4, step = dt * perSecond;
      const moving = molecules.slice(0, v.number);

      // Push of each hit, spread over the walls it can land on, averaged over the two directions.
      let push = 0;
      const hit = (x, y, dx, dy) => {
        hits.push({ x, y, dx, dy, t });
      };
      for (const m of moving) {
        m.x += (m.vx * step) / bw;
        m.y += (m.vy * step) / bh;
        if (m.x < 0 || m.x > 1) {
          const side = m.x < 0 ? 0 : 1;
          m.x = side ? 2 - m.x : -m.x;
          m.vx = -m.vx;
          push += (Math.abs(m.vx) * perSecond) / bh / 2;
          hit(side, m.y, side ? 1 : -1, 0);
        }
        if (m.y < 0 || m.y > 1) {
          const side = m.y < 0 ? 0 : 1;
          m.y = side ? 2 - m.y : -m.y;
          m.vy = -m.vy;
          push += (Math.abs(m.vy) * perSecond) / bw / 2;
          hit(m.x, side, 0, side ? 1 : -1);
        }
      }
      if (dt) {
        const starting = (40 * (h * 0.4) ** 2) / (2 * bw * bh);
        const memory = 2; // seconds of hits the needle averages over
        reading = reading * Math.exp(-dt / memory) + push / starting / memory;
      }
      hits = hits.filter(k => t - k.t < 0.4);

      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 4;
      ctx.strokeRect(pad - 2, pad - 2, bw + 2 * r + 4, bh + 2 * r + 4);
      ctx.fillStyle = c.second;
      for (const m of moving) {
        ctx.beginPath();
        ctx.arc(x0 + m.x * bw, y0 + m.y * bh, r, 0, 2 * Math.PI);
        ctx.fill();
      }
      for (const k of hits) {
        const x = x0 + k.x * bw + k.dx * (r + 5), y = y0 + k.y * bh + k.dy * (r + 5);
        const length = 10 + 6 * v.speed;
        ctx.globalAlpha = 1 - (t - k.t) / 0.4;
        arrow(ctx, x, y, x + k.dx * length, y + k.dy * length, c.accent, 3);
      }
      ctx.globalAlpha = 1;

      // Gauge from 0 to 8 times the starting pressure.
      const gx = w - dial / 2 - 4, gy = h * 0.47, gr = dial * 0.34;
      const turn = n => Math.PI * (0.75 + 1.5 * Math.min(n / 8, 1.04));
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, turn(0), turn(8));
      ctx.stroke();
      ctx.font = ctx.font.replace('16px', dial < 150 ? '13px' : '16px');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.ink;
      ctx.lineWidth = 2;
      for (let n = 0; n <= 8; n++) {
        const cos = Math.cos(turn(n)), sin = Math.sin(turn(n)), inner = gr * (n % 2 ? 0.9 : 0.82);
        ctx.beginPath();
        ctx.moveTo(gx + cos * inner, gy + sin * inner);
        ctx.lineTo(gx + cos * gr, gy + sin * gr);
        ctx.stroke();
        if (n % 2 === 0) ctx.fillText(n, gx + cos * (gr + 13), gy + sin * (gr + 13));
      }
      const a = turn(reading);
      arrow(ctx, gx, gy, gx + Math.cos(a) * gr * 0.78, gy + Math.sin(a) * gr * 0.78, c.accent, 4);
      ctx.beginPath();
      ctx.arc(gx, gy, 6, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = c.ink;
      ctx.fillText('Pressure', gx, gy + gr + 30);

      const settles = (v.number / 40) * v.speed ** 2; // ideal gas: number × speed²
      return settles === 1
        ? 'The needle settles around 1, the starting pressure.'
        : `The needle settles around ${+settles.toFixed(2)} times the starting pressure.`;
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
    needs: ['proportion'],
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
