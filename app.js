// Site engine. Lessons register themselves with addLesson(); see README.md for the format.
const lessons = [];
const addLesson = lesson => lessons.push(lesson);

const $ = id => document.getElementById(id);
const el = (tag, className, html) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html != null) node.innerHTML = html;
  return node;
};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- Maths ----------
function maths(tex, displayMode = true) {
  const node = el(displayMode ? 'div' : 'span', 'maths');
  if (window.katex) katex.render(tex, node, { displayMode, throwOnError: false });
  else node.textContent = tex; // KaTeX did not load (offline): show the source
  return node;
}

// Turns $...$ inside lesson text into inline maths.
function prose(html, className) {
  const node = el('p', className);
  html.split(/\$([^$]+)\$/).forEach((part, i) => {
    if (i % 2) node.append(maths(part, false));
    else node.insertAdjacentHTML('beforeend', part);
  });
  return node;
}

// ---------- Moving pictures ----------
// spec: { caption, controls, start, animate, smooth, turn, draw }
// A control is a slider {id,label,min,max,step,value,unit} or a choice {id,label,value,options:[{value,label}]}.
// draw(ctx, w, h, values, seconds, colours, target) may return a line of text to show as a live readout.
// With turn: true (or {yaw, pitch}) the picture is 3-D: the reader can drag it, and draw gets the view as its
// eighth argument, to hand to space().
// With smooth: true, `values` glides to a new setting while `target` holds the setting itself.
let liveFigures = [];
let figureCount = 0;

function makeFigure(spec) {
  const fig = el('figure');
  const canvas = el('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', spec.caption);
  const controls = el('div', 'controls');
  const caption = el('figcaption');
  const readout = el('strong');
  const note = el('span');
  note.textContent = spec.caption + (spec.turn ? ' Drag the picture sideways to turn it.' : '');
  caption.append(readout, note);
  fig.append(canvas, controls, caption);

  const values = { ...spec.start }; // what the controls say
  let shown = { ...values };        // what is drawn
  const prefix = 'fig' + ++figureCount;
  let seconds = 0, last = 0, frame = 0, visible = false;
  let playing = !!spec.animate && !reducedMotion.matches;
  const view = spec.turn && { yaw: 0.5, pitch: 0.4, ...spec.turn };

  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w) return;
    const ratio = devicePixelRatio || 1;
    const pw = Math.round(w * ratio), ph = Math.round(h * ratio);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.font = '16px ' + getComputedStyle(document.body).fontFamily;
    readout.textContent = spec.draw(ctx, w, h, shown, seconds, colours(), values, view) || '';
  }
  function tick(now) {
    frame = 0;
    if (!visible) return;
    const dt = Math.min(Math.max(now - last, 0) / 1000, 0.1);
    last = now;
    if (playing) seconds += dt;
    const gliding = glide(dt);
    draw();
    if (playing || gliding) frame = requestAnimationFrame(tick);
  }
  function run() {
    if (visible && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }
  // Moves the drawn values part of the way to their settings; true while there is still some way to go.
  function glide(dt) {
    let gliding = false;
    for (const id in values) {
      const gap = values[id] - shown[id];
      if (Math.abs(gap) <= 0.002 * Math.max(1, Math.abs(values[id]))) shown[id] = values[id];
      else { shown[id] += gap * (1 - Math.exp(-6 * dt)); gliding = true; }
    }
    return gliding;
  }
  function changed() {
    if (spec.smooth && visible && !reducedMotion.matches) return run();
    shown = { ...values };
    draw();
  }
  if (view) {
    const turnBy = (sideways, up) => {
      view.yaw += sideways;
      view.pitch = Math.min(1.4, Math.max(0.05, view.pitch + up));
      if (!frame) draw();
    };
    let from = null;
    canvas.className = 'turn';
    canvas.tabIndex = 0;
    canvas.addEventListener('pointerdown', e => { from = e; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      if (!from) return;
      turnBy((e.clientX - from.clientX) * 0.01, (e.clientY - from.clientY) * 0.01);
      from = e;
    });
    for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { from = null; });
    canvas.addEventListener('keydown', e => {
      const step = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
      if (step) { e.preventDefault(); turnBy(...step); }
    });
  }
  fig.setValues = next => { Object.assign(values, next); changed(); };

  for (const c of spec.controls || []) {
    values[c.id] = shown[c.id] = c.value;
    if (c.options) {
      const group = el('div', 'choices');
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', c.label);
      for (const option of c.options) {
        const button = el('button', '', option.label);
        button.type = 'button';
        button.setAttribute('aria-pressed', option.value === c.value);
        button.addEventListener('click', () => {
          for (const b of group.children) b.setAttribute('aria-pressed', b === button);
          fig.setValues({ [c.id]: option.value });
        });
        group.append(button);
      }
      controls.append(group);
      continue;
    }
    const label = el('label');
    const out = el('output');
    const input = el('input');
    const show = () => { out.textContent = values[c.id] + (c.unit ? (c.unit === '°' ? '' : ' ') + c.unit : ''); };
    Object.assign(input, { type: 'range', id: prefix + '-' + c.id, min: c.min, max: c.max, step: c.step, value: c.value });
    input.addEventListener('input', () => { values[c.id] = +input.value; show(); changed(); });
    label.append(c.label, out, input);
    show();
    controls.append(label);
  }
  if (spec.animate) {
    const button = el('button');
    button.type = 'button';
    const show = () => { button.textContent = playing ? 'Pause' : 'Play'; };
    button.addEventListener('click', () => { playing = !playing; show(); run(); });
    show();
    controls.append(button);
  }

  const resize = new ResizeObserver(draw);
  resize.observe(canvas);
  const sight = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); });
  sight.observe(canvas);

  liveFigures.push({ fig, draw, stop() { playing = false; resize.disconnect(); sight.disconnect(); } });
  return fig;
}

// Drawing helper for lessons: a straight arrow whose tip is at (x2, y2).
function arrow(ctx, x1, y1, x2, y2, colour, width) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (!length) return;
  const head = Math.min(width * 3, length), ux = (x2 - x1) / length, uy = (y2 - y1) / length;
  const bx = x2 - ux * head, by = y2 - uy * head, side = head * 0.55;
  ctx.strokeStyle = ctx.fillStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(bx - uy * side, by + ux * side);
  ctx.lineTo(bx + uy * side, by - ux * side);
  ctx.fill();
}

// Drawing helper for 3-D pictures: x to the right, y away from the reader, z up.
// Everything is collected first; render() paints it from back to front.
const rockColour = '#cdb98f', oilColour = '#3f9b60';
let ballShade = null;
function space(ctx, view, cx, cy, scale) {
  const cosY = Math.cos(view.yaw), sinY = Math.sin(view.yaw), cosP = Math.cos(view.pitch), sinP = Math.sin(view.pitch);
  const items = [], labels = [];
  const at = ([x, y, z]) => {
    const across = x * cosY - y * sinY, back = x * sinY + y * cosY;
    const deep = back * cosP - z * sinP, near = 1 / (1 + (deep * scale) / 2200);
    return { x: cx + across * scale * near, y: cy - (z * cosP + back * sinP) * scale * near, deep, near };
  };
  if (!ballShade) {
    ballShade = el('canvas');
    ballShade.width = ballShade.height = 64;
    const c = ballShade.getContext('2d'), g = c.createRadialGradient(24, 20, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,.65)');
    g.addColorStop(0.35, 'rgba(255,255,255,.05)');
    g.addColorStop(1, 'rgba(0,0,0,.5)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(32, 32, 32, 0, 2 * Math.PI);
    c.fill();
  }
  const trace = (points, close) => {
    points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    if (close) ctx.closePath();
  };
  const s = {
    at,
    ball(p, radius, colour, alpha = 1) {
      const q = at(p), r = radius * scale * q.near;
      items.push([q.deep, () => {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(q.x, q.y, r, 0, 2 * Math.PI);
        ctx.fill();
        ctx.drawImage(ballShade, q.x - r, q.y - r, 2 * r, 2 * r);
      }]);
    },
    // options: alpha, edge (line colour), width, shade (0 to 1, darker)
    face(points, fill, { alpha = 1, edge, width = 1.5, shade = 0 } = {}) {
      const q = points.map(at);
      items.push([q.reduce((sum, p) => sum + p.deep, 0) / q.length, () => {
        ctx.beginPath();
        trace(q, true);
        ctx.globalAlpha = alpha;
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (fill && shade) { ctx.fillStyle = `rgba(0,0,0,${shade})`; ctx.fill(); }
        ctx.globalAlpha = 1;
        if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.stroke(); }
      }]);
    },
    box([x0, y0, z0], [x1, y1, z1], fill, options = {}) {
      const side = (shade, ...points) => s.face(points, fill, { shade, ...options });
      side(0.3, [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]);
      side(0, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
      side(0.12, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
      side(0.12, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]);
      side(0.24, [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]);
      side(0.24, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]);
    },
    // An upright tube. Without a fill only its outline is drawn.
    tube(x, y, z0, z1, radius, fill, { alpha = 1, edge, width = 1.5 } = {}) {
      const ring = z => Array.from({ length: 25 }, (_, i) => at([x + radius * Math.cos((i * Math.PI) / 12.5), y + radius * Math.sin((i * Math.PI) / 12.5), z]));
      const low = ring(z0), high = ring(z1), middle = at([x, y, (z0 + z1) / 2]);
      const ends = list => [list.reduce((a, b) => (b.x < a.x ? b : a)), list.reduce((a, b) => (b.x > a.x ? b : a))];
      const [lowL, lowR] = ends(low), [highL, highR] = ends(high);
      items.push([middle.deep, () => {
        ctx.globalAlpha = alpha;
        if (fill) {
          ctx.fillStyle = fill;
          for (const part of [low, [lowL, lowR, highR, highL], high]) { ctx.beginPath(); trace(part, true); ctx.fill(); }
          ctx.fillStyle = 'rgba(255,255,255,.3)';
          ctx.beginPath(); trace(high, true); ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (edge) {
          ctx.strokeStyle = edge;
          ctx.lineWidth = width;
          ctx.beginPath();
          trace(high, true); trace(low, true); trace([lowL, highL]); trace([lowR, highR]);
          ctx.stroke();
        }
      }]);
    },
    line(a, b, colour, width = 2, dash = []) {
      const p = at(a), q = at(b);
      items.push([(p.deep + q.deep) / 2, () => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        ctx.beginPath(); trace([p, q]); ctx.stroke();
        ctx.setLineDash([]);
      }]);
    },
    arrow(a, b, colour, width = 4, front = false) {
      const p = at(a), q = at(b);
      items.push([front ? -1e9 : (p.deep + q.deep) / 2, () => arrow(ctx, p.x, p.y, q.x, q.y, colour, width)]);
    },
    text(words, p, colour, dx = 0, dy = 0, align = 'center') { labels.push([words, at(p), colour, dx, dy, align]); },
    render(halo) {
      items.sort((a, b) => b[0] - a[0]);
      for (const [, paint] of items) { ctx.globalAlpha = 1; paint(); }
      ctx.globalAlpha = 1;
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      for (const [words, q, colour, dx, dy, align] of labels) {
        ctx.textAlign = align;
        ctx.strokeStyle = halo;
        ctx.lineWidth = 5;
        ctx.strokeText(words, q.x + dx, q.y + dy);
        ctx.fillStyle = colour;
        ctx.fillText(words, q.x + dx, q.y + dy);
      }
    },
  };
  return s;
}

// Canvas cannot read CSS variables, so resolve the site colours for it.
function colours() {
  const probe = $('colour-probe') || document.body.appendChild(Object.assign(el('i'), { id: 'colour-probe', hidden: true }));
  const out = {};
  for (const name of ['bg', 'ink', 'soft', 'line', 'field', 'yel', 'accent', 'second']) {
    probe.style.color = `var(--${name})`;
    out[name] = getComputedStyle(probe).color;
  }
  return out;
}

// ---------- Lesson pages ----------
const blocks = {
  heading: b => el('h2', '', b.heading),
  text: b => prose(b.text),
  equation: b => {
    const node = el('div', 'equation');
    node.append(maths(b.equation));
    if (b.note) node.append(prose(b.note));
    return node;
  },
  steps: b => {
    const list = el('ol', 'steps');
    for (const s of b.steps) {
      const item = el('li');
      item.append(maths(s.maths), prose(s.why));
      list.append(item);
    }
    return list;
  },
  figure: b => makeFigure(b.figure),
  // A picture and a derivation that advance together, one press at a time.
  build: b => {
    const node = el('div', 'build');
    const { figure, steps } = b.build;
    const fig = makeFigure({ ...figure, start: steps[0].set });
    const bar = el('div', 'build-bar');
    const button = el('button');
    button.type = 'button';
    const count = el('span');
    const now = el('ol', 'steps now'); // the current step stays right under the picture
    now.setAttribute('aria-live', 'polite');
    const earlier = el('ol', 'steps');
    let at = -1;
    const next = () => {
      at = (at + 1) % steps.length;
      if (at) earlier.append(...now.children);
      else earlier.replaceChildren();
      const item = el('li');
      item.append(maths(steps[at].maths), prose(steps[at].why));
      now.replaceChildren(item);
      earlier.hidden = !at;
      if (steps[at].set) fig.setValues(steps[at].set);
      button.textContent = at === steps.length - 1 ? 'Start again' : 'Next step';
      count.textContent = `Step ${at + 1} of ${steps.length}`;
    };
    button.addEventListener('click', next);
    next();
    bar.append(button, count);
    node.append(fig, now, bar, earlier);
    return node;
  },
  // A question answered before the explanation is shown.
  guess: b => {
    const { question, options, right, explain } = b.guess;
    const node = el('div', 'guess');
    const choices = el('div', 'choices');
    const result = el('div');
    result.setAttribute('aria-live', 'polite');
    options.forEach((text, i) => {
      const button = el('button', '', text);
      button.type = 'button';
      button.setAttribute('aria-pressed', false);
      button.addEventListener('click', () => {
        for (const x of choices.children) x.setAttribute('aria-pressed', x === button);
        const verdict = i === right ? 'Yes, that is right.' : `Not quite. The answer is “${options[right]}”.`;
        result.replaceChildren(prose(`<strong>${verdict}</strong> ${explain}`));
      });
      choices.append(button);
    });
    node.append(prose(`<strong>${question}</strong>`), choices, result);
    return node;
  },
  check: b => {
    const node = el('div', 'check');
    for (const q of b.check) {
      const item = el('details');
      const question = el('summary');
      question.append(...prose(q.question).childNodes);
      item.append(question, prose(q.answer));
      node.append(item);
    }
    return node;
  },
};

function showLesson(lesson) {
  const page = $('lesson');
  page.append(el('h1', '', lesson.title));
  if (lesson.summary) page.append(prose(lesson.summary, 'lead'));
  for (const b of lesson.blocks) {
    const type = Object.keys(blocks).find(k => k in b);
    if (type) page.append(blocks[type](b));
    else console.error('Unknown block in lesson', lesson.id, b);
  }
  const i = lessons.indexOf(lesson);
  const pager = el('div', 'pager');
  const link = (target, words) => {
    const a = el('a');
    a.href = '#' + target.id;
    a.textContent = words + target.title;
    pager.append(a);
  };
  if (lessons[i - 1]) link(lessons[i - 1], 'Previous: ');
  if (lessons[i + 1]) link(lessons[i + 1], 'Next: ');
  page.append(pager);
}

function showList() {
  const box = $('lesson-list');
  if (!lessons.length) {
    box.append(el('div', 'empty', '<h3>No lessons yet</h3><p>The first lesson will appear here as soon as it is added.</p>'));
    return;
  }
  for (const name of new Set(lessons.map(l => l.group || ''))) {
    const group = el('div', 'group');
    if (name) group.append(el('h3', '', name));
    const rows = el('ul', 'rows');
    for (const l of lessons.filter(x => (x.group || '') === name)) {
      const item = el('li');
      const a = el('a');
      a.href = '#' + l.id;
      a.append(el('b', '', l.title), summary(l));
      item.append(a);
      rows.append(item);
    }
    group.append(rows);
    box.append(group);
  }
}
function summary(lesson) {
  const span = el('span');
  span.append(...prose(lesson.summary || '').childNodes);
  return span;
}

// ---------- Navigation ----------
function route() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (id === 'main') return; // the skip link, not a page
  const lesson = lessons.find(l => l.id === id);

  liveFigures = liveFigures.filter(f => {
    if (!$('lesson').contains(f.fig)) return true;
    f.stop();
    return false;
  });
  $('lesson').replaceChildren();
  $('home-page').hidden = !!lesson;
  $('lesson').hidden = !lesson;
  if (lesson) showLesson(lesson);

  document.title = lesson ? lesson.title : 'Where equations come from';
  const inLessons = lesson || id === 'lessons';
  document.querySelectorAll('nav a').forEach(a => {
    if ((a.hash === '#lessons') === !!inLessons) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (id === 'lessons') $('lessons').scrollIntoView();
  else scrollTo(0, 0);
}

// ---------- Home page picture: area under a curve built from strips ----------
const heroPicture = {
  caption: 'Add more strips and their total closes in on the true area under the curve.',
  controls: [{ id: 'strips', label: 'Number of strips', min: 2, max: 60, step: 1, value: 8 }],
  draw(ctx, w, h, v, t, c) {
    const f = x => 1.2 + 0.5 * x + 0.9 * Math.sin(x);
    const F = x => 1.2 * x + 0.25 * x ** 2 - 0.9 * Math.cos(x); // integral of f
    const end = 6, top = 4.4;
    const left = 24, right = w - 24, base = h - 22;
    const X = x => left + (x / end) * (right - left);
    const Y = y => base - (y / top) * (base - 14);
    const dx = end / v.strips;
    let total = 0;
    for (let i = 0; i < v.strips; i++) {
      const y = f(i * dx);
      total += y * dx;
      ctx.fillStyle = c.yel;
      ctx.fillRect(X(i * dx), Y(y), X(dx) - X(0), base - Y(y));
      ctx.strokeStyle = c.bg;
      ctx.lineWidth = v.strips > 30 ? 1 : 2;
      ctx.strokeRect(X(i * dx), Y(y), X(dx) - X(0), base - Y(y));
    }
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) ctx.lineTo(X((i / 120) * end), Y(f((i / 120) * end)));
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(left, base);
    ctx.lineTo(right, base);
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    return `Strips add up to ${total.toFixed(2)}. True area is ${(F(end) - F(0)).toFixed(2)}.`;
  },
};

function start() {
  $('hero-figure').append(makeFigure(heroPicture));
  showList();
  addEventListener('hashchange', route);
  const redraw = () => liveFigures.forEach(f => f.draw());
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redraw);
  new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  route();
}
