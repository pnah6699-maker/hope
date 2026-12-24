{
  const tex = String.raw;
  const times = (n, letter) => (n === 1 ? '' : n === 0.5 ? '½' : n) + letter;

  // ---------- Fluid between two plates, driven by the derivation (3-D) ----------
  const step = stopwatch(), tock = stopwatch(), tock2 = stopwatch();
  let slid = 0, drift = 0, flowed = 0;
  const plates = {
    caption: 'Fluid between two plates. The bottom plate is fixed and the top one is pulled. The dots are the fluid.',
    animate: true,
    smooth: true,
    turn: { yaw: 0.35, pitch: 0.22 },
    draw(ctx, w, h, v, t, c, target, view) {
      slid += step(t).dt * 0.55 * v.speed;
      ctx.font = 'italic ' + ctx.font.replace('16px', w < 500 ? '16px' : '20px');
      const s = space(ctx, view, w * 0.47, h * 0.52, Math.min(h * 0.42, w * 0.17));
      const L = 1.4, deep = 0.45 * v.area, gap = 0.95 * v.gap, low = -0.5, high = low + gap, plate = 0.09;
      s.box([-L, -deep, low - plate], [L, deep, low], c.soft, { edge: c.ink });
      s.box([-L, -deep, high], [L, deep, high + plate], rockColour, { edge: c.ink });
      const across = Math.round(3 * v.area);
      for (let row = 0; row <= 5; row++) {
        const share = row / 5; // the velocity grows evenly from 0 at the bottom to V at the top
        for (let j = 0; j < across; j++) {
          for (let i = 0; i < 8; i++) {
            const x = (((i / 8 + (slid * share) / (2 * L)) % 1) + 1) % 1;
            s.ball([(2 * x - 1) * L, (((j + 0.5) / across) * 2 - 1) * deep, low + 0.05 + (gap - 0.1) * share], 0.045, v.mu > 1.5 ? '#c0741a' : c.second);
          }
        }
        const long = 0.8 * share * v.speed;
        if (long > 0.05) s.arrow([L + 0.12, 0, low + gap * share], [L + 0.12 + long, 0, low + gap * share], c.second, 2.5);
      }
      const pull = (v.speed * v.area * v.mu) / v.gap, pulled = (target.speed * target.area * target.mu) / target.gap;
      s.arrow([L * 0.2, 0, high + plate + 0.2], [L * 0.2 + 0.5 + 0.55 * pull, 0, high + plate + 0.2], c.accent, 5 + 2 * pull);
      s.text(times(pulled, 'F'), [L * 0.2 + 0.5 + 0.55 * pull, 0, high + plate + 0.2], c.accent, 18, 0, 'left');
      s.text(times(target.speed, 'V'), [L + 0.12 + 0.8 * v.speed, 0, high], c.second, 14, 0, 'left');
      s.text(times(target.gap, 'd'), [-L, deep * s.front.y, (low + high) / 2], c.ink, -18);
      s.text(times(target.area, 'A'), [-L * 0.55, 0, high + plate], c.ink);
      s.keep([L + 1.9, 0, low], [0, 0, 1.75]);
      s.render(c.bg);
    },
  };

  // ---------- A ball falling through three liquids (2-D) ----------
  const jars = [
    { name: 'Water', time: 0.8, colour: '#5cb3c4' },
    { name: 'Olive oil', time: 2.6, colour: '#b9b23c' },
    { name: 'Honey', time: 9, colour: '#cf8a2a' },
  ];
  const race = {
    caption: 'The same steel ball is dropped into three liquids. In real honey it would be slower still.',
    animate: true,
    draw(ctx, w, h, v, t, c) {
      const now = t % 11, wide = Math.min(w * 0.2, h * 0.42), top = h * 0.14, bottom = h * 0.84, r = h * 0.035;
      ctx.font = ctx.font.replace('16px', w < 500 ? '14px' : '18px');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      jars.forEach((jar, i) => {
        const x = w * (0.2 + 0.3 * i);
        ctx.fillStyle = jar.colour;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(x - wide / 2, top + h * 0.06, wide, bottom - top - h * 0.06);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - wide / 2, top); ctx.lineTo(x - wide / 2, bottom); ctx.lineTo(x + wide / 2, bottom); ctx.lineTo(x + wide / 2, top);
        ctx.stroke();
        const from = top + h * 0.06 + r, y = from + (bottom - r - from) * Math.min(1, now / jar.time);
        ctx.fillStyle = c.ink;
        ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
        ctx.fillText(jar.name, x, bottom + h * 0.075);
      });
      return now < 0.8 ? 'Go!' : now < 2.6 ? 'Water: done' : now < 9 ? 'Water and oil: done' : 'Honey: done at last';
    },
  };

  // ---------- Fluid close to a wall (2-D) ----------
  const nearWall = {
    caption: 'Fluid flowing over a wall, seen very close up. The dust on the wall never moves, because the fluid that touches it stands still.',
    animate: true,
    smooth: true,
    controls: [{ id: 'speed', label: 'Speed far away from the wall', min: 0, max: 100, step: 5, value: 60, unit: 'cm/s' }],
    draw(ctx, w, h, v, t, c, target) {
      drift += tock(t).dt * v.speed * 0.006;
      const wall = h * 0.86, top = h * 0.06, share = f => 1 - (1 - f) ** 2, rows = 11;
      const sky = ctx.createLinearGradient(0, top, 0, wall); sky.addColorStop(0, '#2f93a3'); sky.addColorStop(1, '#bfe0e6');
      ctx.globalAlpha = 0.35; ctx.fillStyle = sky; ctx.fillRect(0, top, w, wall - top); ctx.globalAlpha = 1;
      for (let i = 0; i <= rows; i++) {
        const f = i / rows, y = wall - 7 - f * (wall - top - 16), u = share(f);
        ctx.fillStyle = c.second;
        for (let k = 0; k < 14; k++) { const x = (((k + (i * 0.37) % 1) / 14 + drift * u) % 1) * w; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 2 * Math.PI); ctx.fill(); }
        const long = u * v.speed * 0.01 * w * 0.3; if (long > 3) arrow(ctx, w * 0.36, y, w * 0.36 + long, y, c.accent, 3);
      }
      ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i <= 40; i++) { const f = i / 40; ctx.lineTo(w * 0.36 + share(f) * v.speed * 0.01 * w * 0.3, wall - 7 - f * (wall - top - 16)); } ctx.stroke();
      ctx.fillStyle = rockColour; ctx.fillRect(0, wall, w, h - wall); ctx.fillStyle = c.ink; ctx.fillRect(0, wall, w, 3);
      for (let k = 0; k < 26; k++) { ctx.fillStyle = '#6b5a3a'; ctx.beginPath(); ctx.arc(((k * 0.618) % 1) * w, wall - 2, 2.5 + (k % 3), 0, 2 * Math.PI); ctx.fill(); }
      return `Far away: ${target.speed} cm/s. At the wall: always 0 cm/s.`;
    },
  };

  // ---------- Viscosity and temperature (2-D) ----------
  const fluids = [
    { name: 'thick oil', colour: '#8a5a1c', mu: T => Math.exp(-6.2 + 2530 / (T + 144)) }, { name: 'light oil', colour: oilColour, mu: T => Math.exp(-2.9 + 850 / (T + 143)) }, { name: 'water', colour: '#2f93a3', mu: T => 0.02414 * 10 ** (247.8 / (T + 133.15)) },
  ];
  const say = n => (n >= 100 ? Math.round(+n.toPrecision(2)).toLocaleString('en') : +n.toPrecision(2)) + ' cP';
  const heating = {
    caption: 'How thick three liquids are at different temperatures. Each line up the side is ten times thicker. The oils are typical examples. At high temperatures the water is kept liquid by pressure.',
    smooth: true,
    grab: [0.13, 0.96],
    controls: [{ id: 'T', label: 'Temperature', min: 20, max: 200, step: 5, value: 20, unit: '°C' }],
    draw(ctx, w, h, v, t, c, target) {
      const small = w < 500, left = w * 0.13, right = w * 0.96, base = h * 0.88, top = h * 0.06, X = T => left + ((T - 20) / 180) * (right - left), Y = m => base - ((Math.log10(m) + 1) / 5.4) * (base - top);
      ctx.font = ctx.font.replace('16px', small ? '12px' : '15px'); ctx.textBaseline = 'middle';
      for (let k = -1; k <= 4; k++) { ctx.fillStyle = c.line; ctx.fillRect(left, Y(10 ** k), right - left, 1); ctx.fillStyle = c.ink; ctx.textAlign = 'right'; ctx.fillText((10 ** k).toLocaleString('en'), left - 7, Y(10 ** k)); }
      ctx.textAlign = 'center'; for (let T = 20; T <= 200; T += 60) ctx.fillText(T + ' °C', Math.min(right - 18, X(T)), base + 15);
      ctx.fillStyle = c.ink; ctx.fillRect(left, base, right - left, 2); ctx.strokeStyle = c.ink; ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.moveTo(X(v.T), top); ctx.lineTo(X(v.T), base); ctx.stroke(); ctx.globalAlpha = 1;
      for (const f of fluids) {
        ctx.strokeStyle = f.colour; ctx.lineWidth = 5; ctx.beginPath(); for (let T = 20; T <= 200; T += 4) ctx.lineTo(X(T), Y(f.mu(T))); ctx.stroke();
        ctx.fillStyle = f.colour; ctx.beginPath(); ctx.arc(X(v.T), Y(f.mu(v.T)), 8, 0, 2 * Math.PI); ctx.fill(); ctx.strokeStyle = c.bg; ctx.lineWidth = 2; ctx.stroke();
        ctx.textAlign = 'left'; ctx.fillText(f.name, X(26), Y(f.mu(26)) - 17);
      }
      return `At ${target.T} °C: ` + fluids.map(f => `${f.name} ${say(f.mu(target.T))}`).join(', ');
    },
  };

  // ---------- The gap between two grains (2-D) ----------
  const between = {
    caption: 'Fluid passing between two grains of rock. The push is the same every time.',
    animate: true,
    smooth: true,
    controls: [{ id: 'gap', label: 'Width of the gap', min: 20, max: 100, step: 5, value: 60, unit: '%' }],
    draw(ctx, w, h, v, t, c, target) {
      const g = v.gap / 100, half = h * 0.21 * g, mid = h / 2, R = h * 0.95;
      flowed += tock2(t).dt * 0.55 * g * g;
      ctx.fillStyle = c.second; ctx.globalAlpha = 0.16; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
      const wide = x => half + R - Math.sqrt(Math.max(0, R * R - (x - w / 2) ** 2)); // half the gap at the place x
      ctx.fillStyle = c.second;
      for (let i = 0; i < 90; i++) {
        const q = ((i * 0.5698) % 1) * 1.88 - 0.94, x = (((i * 0.7549) % 1) + flowed * (1 - q * q)) % 1 * w, y = mid + q * Math.min(wide(x), h * 0.7);
        ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 2 * Math.PI); ctx.fill();
      }
      for (const side of [-1, 1]) { const cy = mid + side * (half + R); ctx.beginPath(); ctx.arc(w / 2, cy, R, 0, 2 * Math.PI); const g2 = ctx.createRadialGradient(w / 2, cy - side * R * 0.5, R * 0.1, w / 2, cy, R); g2.addColorStop(0, '#e6d6b4'); g2.addColorStop(1, '#b59d6c'); ctx.fillStyle = g2; ctx.fill(); ctx.strokeStyle = '#6b5a3a'; ctx.lineWidth = 2; ctx.stroke(); }
      for (let q = -0.9; q <= 0.91; q += 0.3) { const long = (1 - q * q) * g * g * w * 0.3; if (long > 3) arrow(ctx, w / 2 - w * 0.05, mid + q * half, w / 2 - w * 0.05 + long, mid + q * half, c.accent, 3); }
      return `Gap at ${target.gap}%: the fluid moves at ${Math.round((target.gap / 100) ** 2 * 100)}% of the speed it has in the widest gap`;
    },
  };

  addLesson({
    id: 'viscosity',
    group: 'Fluid mechanics',
    title: 'Viscosity',
    needs: ['derivative'],
    blocks: [
      { heading: 'The idea' },
      { text: 'Stir a cup of water with a spoon, and then try the same in a jar of honey. The honey pushes back much more. The spoon is the same and your hand is the same, so it must be something about the honey.' },
      { figure: race },
      { text: 'Think of a fluid as a pack of cards lying on a table. When you push the top card, it drags the next one along, that one drags the next, and so on. The cards rub against each other. In a fluid the layers do the same thing. In water they slide past each other easily. In honey they hold on to each other tightly. <strong>Viscosity</strong> is the word for how strongly the layers rub.' },

      { heading: 'Sticking to the wall' },
      { text: 'Before we build the equation, there is one fact that most people do not expect. The fluid that touches a wall does not slide along it. It sticks to it and stays completely still. The next layer moves a little, the one after that a bit more, and so on. You can see this on a fan: even when it runs at full speed, the dust on its blades does not blow away, because the air right at the blade is not moving over it. This is called the <strong>no-slip condition</strong>.' },
      { figure: nearWall },

      { heading: 'Equation' },
      { build: {
        figure: plates,
        steps: [
          { maths: tex`\text{top: } V \qquad \text{bottom: } 0`, why: 'The fluid sticks to both plates. At the top it moves with the plate, at the bottom it stands still, and in between the velocity grows evenly.', set: { speed: 1, area: 1, gap: 1, mu: 1 } },
          { maths: tex`F \propto V`, why: 'Pull the plate twice as fast. The layers rub twice as hard, so you need twice the force.', set: { speed: 2, area: 1, gap: 1, mu: 1 } },
          { maths: tex`F \propto A`, why: 'Use a plate twice as big. There is twice as much fluid to drag along.', set: { speed: 1, area: 2, gap: 1, mu: 1 } },
          { maths: tex`F \propto \frac{1}{d}`, why: 'Now halve the gap. The velocity must change from $V$ to 0 in half the distance, so the layers slide over each other twice as fast.', set: { speed: 1, area: 1, gap: 0.5, mu: 1 } },
          { maths: tex`F = \mu\,\frac{A\,V}{d}`, why: 'One number is left, and it belongs to the fluid. That is the viscosity, $\\mu$ (“mu”). A fluid twice as thick needs twice the force.', set: { speed: 1, area: 1, gap: 1, mu: 2 } },
          { maths: tex`\tau = \frac{F}{A} = \mu\,\frac{du}{dy}`, why: 'Divide by the area. $\\tau$ (“tau”) is the drag on each square metre, called shear stress. $du/dy$ is how quickly the velocity changes from one layer to the next.', set: { speed: 1, area: 1, gap: 1, mu: 1 } },
        ],
      } },
      { text: 'Let us say the last line in plain words: <strong>the rubbing depends on how thick the fluid is, and on how differently two neighbouring layers move</strong>. If all the layers move at the same speed, nothing rubs, and there is no friction at all. If one layer moves fast and the one next to it is almost still, they rub hard.' },

      { heading: 'Examples' },
      { text: 'Viscosity is measured in pascal seconds (Pa s). That unit is a bit too big for everyday fluids, so people use a smaller one called the centipoise, or cP. It is easy to remember, because water is almost exactly 1 cP. So when someone says an oil is 50 cP, you can think: fifty times thicker than water.' },
      { steps: [
        { maths: tex`\text{natural gas} \approx 0.02\ \text{cP}`, why: 'Gases are very thin.' },
        { maths: tex`\text{water} \approx 1\ \text{cP}`, why: 'At room temperature.' },
        { maths: tex`\text{crude oil} \approx 1\ \text{to}\ 1000\ \text{cP and more}`, why: 'Light oil runs like water. Heavy oil can be like syrup.' },
        { maths: tex`\text{honey} \approx 10\,000\ \text{cP}`, why: 'It depends a lot on the temperature.' },
      ] },
      { guess: {
        question: 'Guess first: what happens to the viscosity of oil when you heat it?',
        options: ['It gets thinner', 'It stays the same', 'It gets thicker'],
        right: 0,
        explain: 'Warm honey runs off a spoon easily, and oil does the same. This is why steam is pumped into reservoirs with very thick oil.',
      } },
      { figure: heating },
      { text: 'Water, gas and most oils follow this simple rule, and they are called Newtonian fluids. Some fluids are more playful. Ketchup refuses to come out of the bottle, but becomes thin once you shake it. We will stay with the simple ones here.' },

      { heading: 'In rock' },
      { text: 'Why do we care about this in a rock? The gaps between the grains are extremely narrow, so almost all of the fluid is close to a wall. The part that touches the wall sticks to it and holds back the rest. In other words, there is rubbing everywhere. That is why the viscosity $\\mu$ appears at the bottom of <a href="#darcy">Darcy’s law</a>: the thicker the fluid, the slower it comes out.' },
      { figure: between },

      { heading: 'Practice' },
      { check: [
        { question: 'Two plates of 0.5 m² are 1 mm apart, with oil of 0.1 Pa s between them. What force moves the top one at 0.2 m/s?', answer: '$F = \\mu A V/d = 0.1 \\times 0.5 \\times 0.2/0.001 = 10\\ \\text{N}$.' },
        { question: 'Why does the same fluid drag harder in a narrow gap than in a wide one?', answer: 'The velocity has to drop to zero at the walls over a shorter distance, so neighbouring layers move more differently.' },
        { question: 'A bucket of honey stands still. Is there any friction inside it?', answer: 'No. Viscosity only acts when layers move past each other.' },
      ] },
    ],
  });
}
