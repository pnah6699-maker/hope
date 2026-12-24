{
  const tex = String.raw;
  const times = (n, letter) => (n === 1 ? '' : n === 0.5 ? '½' : n) + letter;

  // ---------- Fluid between two plates, driven by the derivation (3-D) ----------
  const step = stopwatch();
  let slid = 0;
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

  addLesson({
    id: 'viscosity',
    group: 'Fluid mechanics',
    title: 'Viscosity',
    needs: ['proportion', 'slope'],
    blocks: [
      { heading: 'The idea' },
      { text: 'Stir a cup of water with a spoon, and then try the same in a jar of honey. The honey pushes back much more. The spoon is the same and your hand is the same, so it must be something about the honey.' },
      { figure: race },
      { text: 'Think of a fluid as a pack of cards lying on a table. When you push the top card, it drags the next one along, that one drags the next, and so on. The cards rub against each other. In a fluid the layers do the same thing. In water they slide past each other easily. In honey they hold on to each other tightly. <strong>Viscosity</strong> is the word for how strongly the layers rub.' },

      { heading: 'Sticking to the wall' },
      { text: 'Before we build the equation, there is one fact that most people do not expect. The fluid that touches a wall does not slide along it. It sticks to it and stays completely still. The next layer moves a little, the one after that a bit more, and so on. You can see this on a fan: even when it runs at full speed, the dust on its blades does not blow away, because the air right at the blade is not moving over it. This is called the <strong>no-slip condition</strong>.' },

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
      { text: 'Water, gas and most oils follow this simple rule, and they are called Newtonian fluids. Some fluids are more playful. Ketchup refuses to come out of the bottle, but becomes thin once you shake it. We will stay with the simple ones here.' },

      { heading: 'In rock' },
      { text: 'Why do we care about this in a rock? The gaps between the grains are extremely narrow, so almost all of the fluid is close to a wall. The part that touches the wall sticks to it and holds back the rest. In other words, there is rubbing everywhere. That is why the viscosity $\\mu$ appears at the bottom of <a href="#darcy">Darcy’s law</a>: the thicker the fluid, the slower it comes out.' },

      { heading: 'Practice' },
      { check: [
        { question: 'Two plates of 0.5 m² are 1 mm apart, with oil of 0.1 Pa s between them. What force moves the top one at 0.2 m/s?', answer: '$F = \\mu A V/d = 0.1 \\times 0.5 \\times 0.2/0.001 = 10\\ \\text{N}$.' },
        { question: 'Why does the same fluid drag harder in a narrow gap than in a wide one?', answer: 'The velocity has to drop to zero at the walls over a shorter distance, so neighbouring layers move more differently.' },
        { question: 'A bucket of honey stands still. Is there any friction inside it?', answer: 'No. Viscosity only acts when layers move past each other.' },
      ] },
    ],
  });
}
